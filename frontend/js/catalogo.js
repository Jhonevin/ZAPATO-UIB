/* =========================================================
   ZAPATO UIB – Catálogo de productos (datos desde MySQL)
   Desde el Paso 16 los productos vienen de la API (Node + Express),
   que los lee de la base de datos zapato_uib.
   - pedirProductos(filtros) → lista (GET /api/productos)
   - pedirProducto(id)       → detalle con stock por talla (GET /api/productos/:id)
   - cargarCatalogo()        → todos los productos activos (se piden UNA sola vez)
   Usa window.apiUIB (js/componentes.js).
   ========================================================= */
"use strict";

// Productos activos ya cargados (lo llena cargarCatalogo)
let CATALOGO = [];

// La API devuelve "assets/productos/uib-runner-black.webp";
// las plantillas usan la ruta sin "assets/productos/" ni extensión: "uib-runner-black".
// Paso 21: las fotos subidas desde el panel quedan en una subcarpeta:
//   "assets/productos/subidas/9/ab12….webp" → "subidas/9/ab12…"
// Paso 25: publicada, las fotos subidas las entrega la API:
//   "api/imagenes/ab12….webp" → "api/imagenes/ab12…"
// La dirección final la arma window.srcImagenUIB (js/componentes.js).
function nombreImagen(url) {
  return String(url || "")
    .replace(/^assets\/productos\//, "")
    .replace(/\.[a-z0-9]+$/i, "");
}

// Producto de la API → el formato que ya usan las páginas
function desdeApi(p) {
  return {
    id: p.id,
    nombre: p.nombre,
    referencia: p.referencia,
    descripcion: p.descripcion || "",
    precio: p.precio,
    precioOferta: p.precioOferta,
    genero: p.genero,
    categoria: p.categoria,
    marca: "ZAPATO UIB",
    // En la lista llegan como textos; en el detalle, como objetos con stock / nombre / hex
    colores: (p.colores || []).map((c) => (typeof c === "string" ? c : c.clave)),
    tallas: (p.tallas || []).map((t) => (typeof t === "number" ? t : t.talla)),
    stockPorTalla: Object.fromEntries((p.tallas || []).filter((t) => typeof t === "object").map((t) => [t.talla, t.stock])),
    inventario: p.inventario,
    estado: "activo", // La API solo entrega productos activos
    fechaPublicacion: p.fechaPublicacion,
    nuevo: p.nuevo,
    destacado: p.destacado,
    ventas: p.ventas,
    imagen: nombreImagen(p.imagen || p.imagenes?.[0]?.url),
    // Galería del detalle (Paso 21): todas las fotos en orden (la primera es la principal)
    imagenes: (p.imagenes || []).map((i) => nombreImagen(i.url)),
  };
}

// Lista de productos con filtros de la API. Pide todas las páginas (24 por vez).
async function pedirProductos(filtros = {}) {
  const productos = [];
  let pagina = 1;
  let paginas = 1;

  do {
    const parametros = new URLSearchParams({ limite: 24, pagina });
    Object.entries(filtros).forEach(([clave, valor]) => {
      if (valor !== undefined && valor !== null && valor !== "" && valor !== false) parametros.set(clave, valor === true ? "1" : valor);
    });

    const { ok, datos } = await window.apiUIB(`/productos?${parametros}`);
    if (!ok || !datos?.ok) throw new Error(datos?.mensaje || "No se pudieron cargar los productos.");

    productos.push(...datos.datos.map(desdeApi));
    paginas = datos.paginacion.paginas;
    pagina++;
  } while (pagina <= paginas);

  return productos;
}

// Detalle de un producto. null si no existe o está oculto (404).
async function pedirProducto(id) {
  const { ok, estado, datos } = await window.apiUIB(`/productos/${encodeURIComponent(id)}`);
  if (estado === 404 || estado === 400) return null;
  if (!ok || !datos?.ok) throw new Error(datos?.mensaje || "No se pudo cargar el producto.");
  return desdeApi(datos.datos);
}

// Todos los productos activos, pedidos una sola vez por página
let promesaCatalogo = null;
function cargarCatalogo() {
  if (!promesaCatalogo) {
    promesaCatalogo = pedirProductos().then((lista) => {
      CATALOGO = lista;
      return lista;
    });
    // Si falla, se permite reintentar
    promesaCatalogo.catch(() => (promesaCatalogo = null));
  }
  return promesaCatalogo;
}

/* ---------- Aviso cuando el servidor no responde ----------
   Reemplaza el contenido del contenedor por un mensaje con botón "Reintentar" */
function mostrarErrorCarga(contenedor, reintentar) {
  if (!contenedor) return;
  contenedor.innerHTML = `
    <div class="error-carga" role="alert">
      <i class="bi bi-wifi-off" aria-hidden="true"></i>
      <p><strong>No pudimos cargar los productos.</strong><br />Revisa tu conexión o inténtalo de nuevo en unos segundos.</p>
      <button type="button" class="btn-reintentar">Reintentar</button>
    </div>`;
  contenedor.querySelector(".btn-reintentar").addEventListener("click", reintentar, { once: true });
}

/* ---------- Textos para mostrar (los datos usan claves sin tildes) ---------- */
const NOMBRES = {
  genero: { hombre: "Hombre", mujer: "Mujer" },
  categoria: { deportivos: "Deportivos", casual: "Casual", formales: "Formales" },
  color: { negro: "Negro", blanco: "Blanco", marron: "Marrón", beige: "Beige", rosado: "Rosado" },
};

// Muestra de color para el filtro
const COLORES_HEX = {
  negro: "#0d0d0d",
  blanco: "#ffffff",
  marron: "#6b3e26",
  beige: "#d9c3a5",
  rosado: "#e8a5b5",
};

/* ---------- Utilidades del catálogo ---------- */
// 151920 → "$151.920"
function formatearPrecio(valor) {
  return "$" + Math.round(valor).toLocaleString("es-CO");
}

// Precio que paga el cliente (oferta si existe)
function precioFinal(producto) {
  return producto.precioOferta ?? producto.precio;
}

function porcentajeDescuento(producto) {
  if (!producto.precioOferta) return 0;
  return Math.round((1 - producto.precioOferta / producto.precio) * 100);
}

// "Marrón" → "marron": para buscar sin importar tildes ni mayúsculas
function normalizar(texto) {
  return String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

// Evita que un texto se interprete como HTML
function escaparHTML(texto) {
  return String(texto).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// HTML de una tarjeta de producto (igual en inicio y en el catálogo)
function tarjetaProductoHTML(producto, raiz = "") {
  const p = {
    id: producto.id,
    nombre: escaparHTML(producto.nombre),
    referencia: escaparHTML(producto.referencia),
    categoria: escaparHTML(NOMBRES.categoria[producto.categoria] || producto.categoria),
  };
  const descuento = porcentajeDescuento(producto);

  let etiqueta = "";
  if (descuento > 0) {
    etiqueta = `<span class="etiqueta-descuento">-${descuento}%</span>`;
  } else if (producto.nuevo) {
    etiqueta = `<span class="etiqueta-nuevo">Nuevo</span>`;
  }

  const precioAnterior = descuento > 0 ? `<del class="precio-anterior">${formatearPrecio(producto.precio)}</del>` : "";
  const pocasUnidades =
    producto.inventario > 0 && producto.inventario <= 5
      ? `<p class="producto-stock">¡Últimas ${producto.inventario} unidades!</p>`
      : "";

  return `
    <article class="tarjeta-producto">
      <div class="producto-imagen">
        <img
          src="${window.srcImagenUIB(producto.imagen)}"
          alt="${p.nombre}, ${p.categoria.toLowerCase()}, vista lateral"
          width="800"
          height="800"
          loading="lazy"
          decoding="async"
        />
        ${etiqueta}
        <button type="button" class="btn-favorito" data-producto-id="${p.id}" aria-pressed="false" aria-label="Guardar ${p.nombre} en favoritos">
          <i class="bi bi-heart" aria-hidden="true"></i>
        </button>
      </div>
      <div class="producto-info">
        <p class="producto-categoria">${p.categoria} · ${p.referencia}</p>
        <h3 class="producto-nombre">
          <a href="${raiz}pages/producto.html?id=${p.id}">${p.nombre}</a>
        </h3>
        ${pocasUnidades}
        <p class="producto-precio">
          <span class="precio-actual">${formatearPrecio(precioFinal(producto))}</span>
          ${precioAnterior}
        </p>
        <!-- Primero hay que elegir talla y color: el botón lleva al detalle -->
        <a class="btn-agregar" href="${raiz}pages/producto.html?id=${p.id}">Ver producto</a>
      </div>
    </article>`;
}
