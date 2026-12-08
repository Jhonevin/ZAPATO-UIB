/* =========================================================
   ZAPATO UIB – Catálogo de productos (datos de prueba)
   Los 8 productos del documento del proyecto (punto 9).
   ⚠ Temporal: en el Paso 16 estos datos vendrán de MySQL
     a través de la API (Node + Express). El resto del código
     no cambia, solo de dónde salen los datos.
   ========================================================= */
"use strict";

const CATALOGO = [
  {
    id: 1,
    nombre: "UIB Runner Black",
    referencia: "UIB-H001",
    descripcion: "Tenis deportivos negros con detalles blancos, suela liviana y diseño para uso diario.",
    precio: 189900,
    precioOferta: 151920, // Oferta de prueba (-20 %)
    genero: "hombre",
    categoria: "deportivos",
    marca: "ZAPATO UIB",
    colores: ["negro"],
    tallas: [38, 39, 40, 41, 42, 43, 44],
    inventario: 24,
    estado: "activo",
    fechaPublicacion: "2026-11-20",
    nuevo: false,
    destacado: true,
    ventas: 58,
    imagen: "uib-runner-black",
  },
  {
    id: 2,
    nombre: "UIB Urban White",
    referencia: "UIB-H002",
    descripcion: "Tenis blancos de estilo urbano, ideales para combinar con prendas casuales.",
    precio: 169900,
    precioOferta: null,
    genero: "hombre",
    categoria: "casual",
    marca: "ZAPATO UIB",
    colores: ["blanco"],
    tallas: [38, 39, 40, 41, 42, 43, 44],
    inventario: 30,
    estado: "activo",
    fechaPublicacion: "2026-12-01",
    nuevo: true,
    destacado: false,
    ventas: 41,
    imagen: "uib-urban-white",
  },
  {
    id: 3,
    nombre: "UIB Executive Brown",
    referencia: "UIB-H003",
    descripcion: "Zapato formal de acabado marrón, diseñado para ocasiones especiales y ambientes profesionales.",
    precio: 249900,
    precioOferta: null,
    genero: "hombre",
    categoria: "formales",
    marca: "ZAPATO UIB",
    colores: ["marron"],
    tallas: [39, 40, 41, 42, 43, 44],
    inventario: 12,
    estado: "activo",
    fechaPublicacion: "2026-11-10",
    nuevo: false,
    destacado: true,
    ventas: 22,
    imagen: "uib-executive-brown",
  },
  {
    id: 4,
    nombre: "UIB Classic Boots",
    referencia: "UIB-H004",
    descripcion: "Botas casuales de color negro, con diseño moderno y suela resistente.",
    precio: 279900,
    precioOferta: null,
    genero: "hombre",
    categoria: "casual",
    marca: "ZAPATO UIB",
    colores: ["negro"],
    tallas: [39, 40, 41, 42, 43, 44],
    inventario: 4,
    estado: "activo",
    fechaPublicacion: "2026-12-03",
    nuevo: true,
    destacado: false,
    ventas: 15,
    imagen: "uib-classic-boots",
  },
  {
    id: 5,
    nombre: "UIB Bella White",
    referencia: "UIB-M001",
    descripcion: "Tenis femeninos blancos con detalles beige, ideales para un estilo casual y moderno.",
    precio: 179900,
    precioOferta: null,
    genero: "mujer",
    categoria: "casual",
    marca: "ZAPATO UIB",
    colores: ["blanco", "beige"],
    tallas: [35, 36, 37, 38, 39, 40],
    inventario: 26,
    estado: "activo",
    fechaPublicacion: "2026-11-25",
    nuevo: false,
    destacado: true,
    ventas: 63,
    imagen: "uib-bella-white",
  },
  {
    id: 6,
    nombre: "UIB Elegance Black",
    referencia: "UIB-M002",
    descripcion: "Tacones negros de diseño elegante para eventos y ocasiones especiales.",
    precio: 219900,
    precioOferta: null,
    genero: "mujer",
    categoria: "formales",
    marca: "ZAPATO UIB",
    colores: ["negro"],
    tallas: [35, 36, 37, 38, 39, 40],
    inventario: 10,
    estado: "activo",
    fechaPublicacion: "2026-12-04",
    nuevo: true,
    destacado: true,
    ventas: 19,
    imagen: "uib-elegance-black",
  },
  {
    id: 7,
    nombre: "UIB Summer Sandals",
    referencia: "UIB-M003",
    descripcion: "Sandalias beige con diseño ligero, cómodas para uso diario.",
    precio: 119900,
    precioOferta: 101900, // Oferta de prueba (-15 %)
    genero: "mujer",
    categoria: "casual",
    marca: "ZAPATO UIB",
    colores: ["beige"],
    tallas: [35, 36, 37, 38, 39, 40],
    inventario: 18,
    estado: "activo",
    fechaPublicacion: "2026-11-05",
    nuevo: false,
    destacado: false,
    ventas: 47,
    imagen: "uib-summer-sandals",
  },
  {
    id: 8,
    nombre: "UIB Sport Pink",
    referencia: "UIB-M004",
    descripcion: "Tenis deportivos con detalles rosados, diseño moderno y suela acolchada.",
    precio: 194900,
    precioOferta: null,
    genero: "mujer",
    categoria: "deportivos",
    marca: "ZAPATO UIB",
    colores: ["blanco", "rosado"],
    tallas: [35, 36, 37, 38, 39, 40],
    inventario: 20,
    estado: "activo",
    fechaPublicacion: "2026-12-05",
    nuevo: true,
    destacado: false,
    ventas: 34,
    imagen: "uib-sport-pink",
  },
];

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
          src="${raiz}assets/productos/${producto.imagen}.webp"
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
