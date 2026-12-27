/* =========================================================
   ZAPATO UIB – Catálogo, filtros, búsqueda y paginación
   Depende de: js/catalogo.js (pide los datos a la API) y js/componentes.js
   Desde el Paso 16:
   - La API (MySQL) entrega los productos de cada página ya filtrados por
     género, categoría, oferta, novedad y búsqueda.
   - Los filtros del panel (talla, color, precio...) se aplican al instante
     en el navegador sobre esos productos, sin esperar al servidor.
   - Inicio: llena las secciones con data-lista="destacados|nuevos|ofertas|vendidos"
   - Páginas de catálogo: <section class="catalogo" data-genero / data-categoria /
     data-oferta / data-nuevo / data-busqueda> con filtros, orden y paginación
   ========================================================= */
"use strict";

const PRODUCTOS_POR_PAGINA = 6;

document.addEventListener("DOMContentLoaded", () => {
  if (typeof pedirProductos === "undefined") {
    console.error("ZAPATO UIB: falta cargar js/catalogo.js antes de js/tienda.js");
    return;
  }
  llenarListasInicio();
  iniciarCatalogo();
});

const raizSitio = () => document.body.dataset.raiz || "";

const AVISO_CARGANDO = '<p class="cargando-productos" role="status">Cargando productos…</p>';

// Inserta tarjetas y avisa a main.js (favoritos) y a componentes.js (enlaces)
function pintarTarjetas(contenedor, productos) {
  contenedor.innerHTML = productos.map((p) => tarjetaProductoHTML(p, raizSitio())).join("");
  if (typeof window.revisarEnlaces === "function") window.revisarEnlaces(contenedor);
  document.dispatchEvent(new CustomEvent("productos:pintados"));
}

/* ---------- 1. Secciones de la página de inicio ---------- */
async function llenarListasInicio() {
  const listas = {
    destacados: (lista) => lista.filter((p) => p.destacado),
    nuevos: (lista) => lista.filter((p) => p.nuevo),
    ofertas: (lista) => lista.filter((p) => p.precioOferta),
    vendidos: (lista) => [...lista].sort((a, b) => b.ventas - a.ventas),
  };

  const contenedores = [...document.querySelectorAll("[data-lista]")].filter((c) => listas[c.dataset.lista]);
  if (contenedores.length === 0) return;

  contenedores.forEach((c) => (c.innerHTML = AVISO_CARGANDO));

  let productos;
  try {
    productos = await cargarCatalogo(); // Una sola petición para todas las secciones
  } catch {
    contenedores.forEach((c) => mostrarErrorCarga(c, llenarListasInicio));
    return;
  }

  contenedores.forEach((contenedor) => {
    const limite = Number(contenedor.dataset.limite) || 4;
    pintarTarjetas(contenedor, listas[contenedor.dataset.lista](productos).slice(0, limite));
  });
}

/* ---------- 2. Página de catálogo ---------- */
async function iniciarCatalogo() {
  const seccion = document.querySelector(".catalogo");
  if (!seccion) return;

  const formulario = document.getElementById("form-filtros");
  const contenedorGrupos = document.getElementById("grupos-filtros");
  const listado = document.getElementById("listado-productos");
  const resultado = document.getElementById("resultado-catalogo");
  const sinResultados = document.getElementById("sin-resultados");
  const paginacion = document.getElementById("paginacion");
  const selectorOrden = document.getElementById("ordenar");
  const contador = document.getElementById("contador-filtros");

  // Filtro fijo de la página (ej.: hombres.html → solo género "hombre")
  const fijo = {
    genero: seccion.dataset.genero || "",
    categoria: seccion.dataset.categoria || "",
    oferta: seccion.dataset.oferta === "true",
    nuevo: seccion.dataset.nuevo === "true",
  };

  // Búsqueda: viene en la URL (?q=...) desde el buscador del header
  const busqueda = seccion.hasAttribute("data-busqueda")
    ? (new URLSearchParams(location.search).get("q") || "").trim()
    : "";
  mostrarBusqueda(busqueda);

  // Productos base de esta página: la API los filtra en MySQL
  listado.innerHTML = AVISO_CARGANDO;
  resultado.textContent = "Cargando…";
  let base;
  try {
    base = await pedirProductos({ ...fijo, q: busqueda.slice(0, 60) });
  } catch {
    resultado.textContent = "";
    mostrarErrorCarga(listado, () => location.reload());
    return;
  }

  crearGruposDeFiltros(contenedorGrupos, base, fijo);

  let paginaActual = 1;

  function leerFiltros() {
    const datos = new FormData(formulario);
    const minimo = Number(datos.get("precio-min")) || 0;
    const maximo = Number(datos.get("precio-max")) || Infinity;
    return {
      genero: datos.getAll("genero"),
      categoria: datos.getAll("categoria"),
      marca: datos.getAll("marca"),
      talla: datos.getAll("talla").map(Number),
      color: datos.getAll("color"),
      minimo: Math.min(minimo, maximo),
      maximo: Math.max(minimo, maximo),
    };
  }

  function aplicar() {
    const f = leerFiltros();

    // Dentro de un grupo basta UNA opción (O); entre grupos deben cumplirse todos (Y)
    const filtrados = base.filter((p) => {
      const precio = precioFinal(p);
      return (
        (f.genero.length === 0 || f.genero.includes(p.genero)) &&
        (f.categoria.length === 0 || f.categoria.includes(p.categoria)) &&
        (f.marca.length === 0 || f.marca.includes(p.marca)) &&
        (f.talla.length === 0 || f.talla.some((t) => p.tallas.includes(t))) &&
        (f.color.length === 0 || f.color.some((c) => p.colores.includes(c))) &&
        precio >= f.minimo &&
        precio <= f.maximo
      );
    });

    ordenar(filtrados, selectorOrden.value);

    // Paginación
    const total = filtrados.length;
    const paginas = Math.max(1, Math.ceil(total / PRODUCTOS_POR_PAGINA));
    paginaActual = Math.min(paginaActual, paginas);
    const inicio = (paginaActual - 1) * PRODUCTOS_POR_PAGINA;
    const visibles = filtrados.slice(inicio, inicio + PRODUCTOS_POR_PAGINA);

    pintarTarjetas(listado, visibles);

    resultado.textContent =
      total === 0
        ? "0 productos"
        : `Mostrando ${inicio + 1}–${inicio + visibles.length} de ${total} ${total === 1 ? "producto" : "productos"}`;
    sinResultados.hidden = total > 0;

    // Cantidad de filtros activos (se ve en el botón "Filtros" del celular)
    const activos =
      f.genero.length + f.categoria.length + f.marca.length + f.talla.length + f.color.length +
      (f.minimo > 0 || f.maximo < Infinity ? 1 : 0);
    if (contador) {
      contador.textContent = activos;
      contador.hidden = activos === 0;
    }

    dibujarPaginacion(paginacion, paginas, paginaActual);
  }

  // Cualquier cambio en filtros u orden vuelve a la página 1
  formulario.addEventListener("change", () => {
    paginaActual = 1;
    aplicar();
  });
  formulario.addEventListener("input", (evento) => {
    if (evento.target.type === "number") {
      paginaActual = 1;
      aplicar();
    }
  });
  formulario.addEventListener("submit", (evento) => evento.preventDefault());
  formulario.addEventListener("reset", () => {
    paginaActual = 1;
    setTimeout(aplicar); // Espera a que el navegador limpie el formulario
  });
  selectorOrden.addEventListener("change", () => {
    paginaActual = 1;
    aplicar();
  });

  // Botón "Limpiar filtros" del mensaje sin resultados
  document.getElementById("limpiar-sin-resultados")?.addEventListener("click", () => formulario.reset());

  paginacion.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button[data-pagina]");
    if (!boton || boton.disabled) return;
    paginaActual = Number(boton.dataset.pagina);
    aplicar();
    seccion.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  aplicar();
}

/* ---------- Búsqueda ----------
   La hace la API (nombre, referencia, marca, categoría, género y color,
   sin importar tildes ni mayúsculas). Aquí solo se muestra el texto buscado. */
function mostrarBusqueda(texto) {
  const destino = document.getElementById("texto-busqueda");
  if (destino) destino.textContent = texto ? `“${texto}”` : "todos los productos";

  // Deja escrito el texto en los buscadores del header
  if (texto) {
    document.querySelectorAll('input[name="q"]').forEach((campo) => (campo.value = texto));
    document.title = `Buscar: ${texto} | ZAPATO UIB`;
  }
}

/* ---------- Orden ---------- */
function ordenar(lista, criterio) {
  const reglas = {
    recientes: (a, b) => b.fechaPublicacion.localeCompare(a.fechaPublicacion),
    "precio-asc": (a, b) => precioFinal(a) - precioFinal(b),
    "precio-desc": (a, b) => precioFinal(b) - precioFinal(a),
    vendidos: (a, b) => b.ventas - a.ventas,
  };
  lista.sort(reglas[criterio] || reglas.recientes);
}

/* ---------- Grupos de filtros (se crean según los productos de la página) ---------- */
function crearGruposDeFiltros(contenedor, productos, fijo) {
  const unicos = (lista) => [...new Set(lista)];

  const grupos = [];

  if (!fijo.genero) {
    grupos.push(grupoCasillas("genero", "Género", unicos(productos.map((p) => p.genero)), (v) => NOMBRES.genero[v]));
  }
  if (!fijo.categoria) {
    grupos.push(grupoCasillas("categoria", "Categoría", unicos(productos.map((p) => p.categoria)), (v) => NOMBRES.categoria[v]));
  }
  grupos.push(grupoCasillas("marca", "Marca", unicos(productos.map((p) => p.marca)), (v) => v));

  const tallas = unicos(productos.flatMap((p) => p.tallas)).sort((a, b) => a - b);
  grupos.push(grupoCasillas("talla", "Talla", tallas, (v) => v, "tallas"));

  const colores = unicos(productos.flatMap((p) => p.colores));
  grupos.push(grupoCasillas("color", "Color", colores, (v) => NOMBRES.color[v] || v, "colores"));

  contenedor.innerHTML = grupos.join("");
}

function grupoCasillas(nombre, titulo, valores, texto, estilo = "") {
  if (valores.length === 0) return "";
  const opciones = valores
    .map((valor) => {
      const muestra =
        estilo === "colores" ? `<span class="muestra-color" style="background:${COLORES_HEX[valor] || "#ccc"}"></span>` : "";
      return `
        <li>
          <label class="opcion-filtro">
            <input type="checkbox" name="${nombre}" value="${escaparHTML(valor)}" />
            ${muestra}<span>${escaparHTML(texto(valor))}</span>
          </label>
        </li>`;
    })
    .join("");

  return `
    <fieldset class="grupo-filtro">
      <legend>${titulo}</legend>
      <ul class="opciones-filtro ${estilo}">${opciones}</ul>
    </fieldset>`;
}

/* ---------- Paginación ---------- */
function dibujarPaginacion(nav, paginas, actual) {
  if (paginas <= 1) {
    nav.innerHTML = "";
    return;
  }
  let html = `<button type="button" data-pagina="${actual - 1}" ${actual === 1 ? "disabled" : ""} aria-label="Página anterior">
      <i class="bi bi-chevron-left" aria-hidden="true"></i></button>`;
  for (let n = 1; n <= paginas; n++) {
    html += `<button type="button" data-pagina="${n}" ${n === actual ? 'aria-current="page"' : ""} aria-label="Página ${n}">${n}</button>`;
  }
  html += `<button type="button" data-pagina="${actual + 1}" ${actual === paginas ? "disabled" : ""} aria-label="Página siguiente">
      <i class="bi bi-chevron-right" aria-hidden="true"></i></button>`;
  nav.innerHTML = html;
}
