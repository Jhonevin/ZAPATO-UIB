/* =========================================================
   ZAPATO UIB – Página de detalle de producto
   Una sola página para todos: pages/producto.html?id=1 ... ?id=8
   Lee el id de la URL y arma la página con los datos de js/catalogo.js
   (en el Paso 16 los datos vendrán de la API).
   Depende de: catalogo.js, carrito.js, componentes.js y Bootstrap (modal)
   ========================================================= */
"use strict";

const CANTIDAD_MAXIMA_POR_COMPRA = 10;

const PAGINA_GENERO = { hombre: "hombres", mujer: "mujeres" };

document.addEventListener("DOMContentLoaded", () => {
  if (typeof CATALOGO === "undefined" || typeof Carrito === "undefined") {
    console.error("ZAPATO UIB: faltan js/catalogo.js o js/carrito.js antes de js/producto.js");
    return;
  }

  const id = Number(new URLSearchParams(location.search).get("id"));
  const producto = CATALOGO.find((p) => p.id === id && p.estado === "activo");

  if (!producto) {
    mostrarNoEncontrado();
    return;
  }

  pintarProducto(producto);
  iniciarCompra(producto);
  iniciarZoom();
  pintarRelacionados(producto);
});

/* ---------- Producto no encontrado ---------- */
function mostrarNoEncontrado() {
  document.getElementById("detalle-producto").hidden = true;
  document.getElementById("seccion-relacionados").hidden = true;
  document.getElementById("producto-no-encontrado").hidden = false;
  document.getElementById("miga-producto").textContent = "Producto no encontrado";
  document.title = "Producto no encontrado | ZAPATO UIB";
}

/* ---------- Datos del producto ---------- */
function pintarProducto(producto) {
  const raiz = document.body.dataset.raiz || "";
  const nombreCategoria = NOMBRES.categoria[producto.categoria] || producto.categoria;
  const nombreGenero = NOMBRES.genero[producto.genero] || producto.genero;
  const descuento = porcentajeDescuento(producto);
  const $ = (id) => document.getElementById(id);

  // Título de la pestaña y descripción para Google
  document.title = `${producto.nombre} | ZAPATO UIB`;
  document.querySelector('meta[name="description"]')?.setAttribute("content", producto.descripcion);

  // Migas de pan: Inicio › Hombres › UIB Runner Black
  const enlaceGenero = $("miga-genero");
  enlaceGenero.textContent = nombreGenero === "Hombre" ? "Hombres" : "Mujeres";
  enlaceGenero.href = `${PAGINA_GENERO[producto.genero]}.html`;
  enlaceGenero.parentElement.hidden = false;
  $("miga-producto").textContent = producto.nombre;

  // Imagen principal y ampliada
  const rutaImagen = `${raiz}assets/productos/${producto.imagen}.webp`;
  const textoAlt = `${producto.nombre}, vista lateral`;
  $("imagen-principal").src = rutaImagen;
  $("imagen-principal").alt = textoAlt;
  $("imagen-ampliada").src = rutaImagen;
  $("imagen-ampliada").alt = textoAlt;
  $("titulo-modal-imagen").textContent = producto.nombre;

  // Etiqueta: descuento o nuevo
  const etiqueta = $("etiqueta-producto");
  if (descuento > 0) {
    etiqueta.textContent = `-${descuento}%`;
    etiqueta.className = "etiqueta-descuento";
    etiqueta.hidden = false;
  } else if (producto.nuevo) {
    etiqueta.textContent = "Nuevo";
    etiqueta.className = "etiqueta-nuevo";
    etiqueta.hidden = false;
  }

  // Favorito (lo maneja js/main.js)
  const favorito = $("favorito-producto");
  favorito.dataset.productoId = producto.id;
  favorito.setAttribute("aria-label", `Guardar ${producto.nombre} en favoritos`);

  // Textos
  $("producto-meta").textContent = `${nombreCategoria} · ${nombreGenero} · Ref. ${producto.referencia}`;
  $("producto-titulo").textContent = producto.nombre;
  $("producto-descripcion").textContent = producto.descripcion;

  // Precios
  $("precio-actual").textContent = formatearPrecio(precioFinal(producto));
  if (descuento > 0) {
    $("precio-anterior").textContent = formatearPrecio(producto.precio);
    $("precio-anterior").hidden = false;
    $("precio-ahorro").textContent = `Ahorras ${formatearPrecio(producto.precio - producto.precioOferta)}`;
    $("precio-ahorro").hidden = false;
  }

  // Tallas (botones de opción)
  $("opciones-talla").innerHTML = producto.tallas
    .map(
      (talla) => `
      <label class="opcion-talla">
        <input type="radio" name="talla" value="${talla}" />
        <span>${talla}</span>
      </label>`,
    )
    .join("");

  // Colores (si hay uno solo, queda elegido)
  $("opciones-color").innerHTML = producto.colores
    .map(
      (color, i) => `
      <label class="opcion-color" title="${escaparHTML(NOMBRES.color[color] || color)}">
        <input type="radio" name="color" value="${escaparHTML(color)}" ${i === 0 ? "checked" : ""} />
        <span class="muestra-color" style="background:${COLORES_HEX[color] || "#ccc"}"></span>
        <span class="visually-hidden">${escaparHTML(NOMBRES.color[color] || color)}</span>
      </label>`,
    )
    .join("");
  $("color-elegido").textContent = NOMBRES.color[producto.colores[0]] || producto.colores[0];

  // Disponibilidad
  const disponibilidad = $("disponibilidad");
  if (producto.inventario <= 0) {
    disponibilidad.innerHTML = '<i class="bi bi-x-circle" aria-hidden="true"></i> Agotado';
    disponibilidad.className = "disponibilidad agotado";
  } else if (producto.inventario <= 5) {
    disponibilidad.innerHTML = `<i class="bi bi-exclamation-circle" aria-hidden="true"></i> ¡Últimas ${producto.inventario} unidades!`;
    disponibilidad.className = "disponibilidad pocas";
  } else {
    disponibilidad.innerHTML = `<i class="bi bi-check-circle" aria-hidden="true"></i> Disponible · ${producto.inventario} unidades`;
    disponibilidad.className = "disponibilidad";
  }

  // Avisa a main.js para pintar el corazón según los favoritos guardados
  document.dispatchEvent(new CustomEvent("productos:pintados"));
}

/* ---------- Talla, color, cantidad y botones de compra ---------- */
function iniciarCompra(producto) {
  const formulario = document.getElementById("form-compra");
  const campoCantidad = document.getElementById("cantidad");
  const errorTalla = document.getElementById("error-talla");
  const aviso = document.getElementById("aviso-carrito");
  const grupoTallas = document.getElementById("opciones-talla");
  const maximo = Math.max(1, Math.min(producto.inventario, CANTIDAD_MAXIMA_POR_COMPRA));

  campoCantidad.max = maximo;

  // Producto agotado: no se puede comprar
  if (producto.inventario <= 0) {
    formulario.querySelectorAll("button, input").forEach((el) => (el.disabled = true));
    return;
  }

  // Botones − y +
  function fijarCantidad(valor) {
    const numero = Math.round(Number(valor)) || 1;
    campoCantidad.value = Math.min(Math.max(numero, 1), maximo);
  }
  document.getElementById("restar").addEventListener("click", () => fijarCantidad(Number(campoCantidad.value) - 1));
  document.getElementById("sumar").addEventListener("click", () => fijarCantidad(Number(campoCantidad.value) + 1));
  campoCantidad.addEventListener("change", () => fijarCantidad(campoCantidad.value));

  // Al elegir talla o color se actualiza el texto y se borra el error
  formulario.addEventListener("change", (evento) => {
    if (evento.target.name === "talla") {
      document.getElementById("talla-elegida").textContent = evento.target.value;
      errorTalla.textContent = "";
      grupoTallas.removeAttribute("aria-invalid");
    }
    if (evento.target.name === "color") {
      document.getElementById("color-elegido").textContent = NOMBRES.color[evento.target.value] || evento.target.value;
    }
  });

  // Agregar al carrito / Comprar ahora
  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    aviso.textContent = "";
    aviso.className = "aviso-carrito";

    const datos = new FormData(formulario);
    const talla = Number(datos.get("talla"));
    const color = datos.get("color");

    if (!talla) {
      errorTalla.textContent = "Elige una talla.";
      grupoTallas.setAttribute("aria-invalid", "true");
      grupoTallas.querySelector("input").focus();
      return;
    }

    const resultado = Carrito.agregar({
      id: producto.id,
      talla,
      color,
      cantidad: Number(campoCantidad.value) || 1,
      inventario: producto.inventario,
    });

    if (!resultado.guardado) {
      aviso.textContent = "No se pudo guardar el carrito en este navegador. Revisa que no estés en modo privado.";
      aviso.classList.add("error");
      return;
    }

    if (resultado.agregadas === 0) {
      aviso.textContent = `Ya tienes en el carrito todas las unidades disponibles (${producto.inventario}).`;
      aviso.classList.add("error");
      return;
    }

    // "Comprar ahora" → directo al carrito
    if (evento.submitter && evento.submitter.id === "comprar-ahora") {
      location.href = window.resolverRuta ? window.resolverRuta("carrito.html") : "carrito.html";
      return;
    }

    const unidades = resultado.agregadas === 1 ? "1 unidad" : `${resultado.agregadas} unidades`;
    aviso.innerHTML = `<i class="bi bi-check-circle" aria-hidden="true"></i> Agregado al carrito: ${unidades} · talla ${talla}.
      <a href="carrito.html">Ver carrito</a>`;
    aviso.classList.add("exito");
    fijarCantidad(1);
  });
}

/* ---------- Zoom de la imagen (solo con mouse) ---------- */
function iniciarZoom() {
  const marco = document.getElementById("marco-imagen");
  const imagen = document.getElementById("imagen-principal");
  const conMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!marco || !conMouse) return;

  marco.addEventListener("mouseenter", () => marco.classList.add("con-zoom"));
  marco.addEventListener("mouseleave", () => {
    marco.classList.remove("con-zoom");
    imagen.style.transformOrigin = "center";
  });
  marco.addEventListener("mousemove", (evento) => {
    const caja = marco.getBoundingClientRect();
    const x = ((evento.clientX - caja.left) / caja.width) * 100;
    const y = ((evento.clientY - caja.top) / caja.height) * 100;
    imagen.style.transformOrigin = `${x}% ${y}%`;
  });
}

/* ---------- Productos relacionados ---------- */
// Primero la misma categoría, luego el mismo género; nunca el producto actual
function pintarRelacionados(producto) {
  const contenedor = document.getElementById("relacionados");
  const raiz = document.body.dataset.raiz || "";

  const puntaje = (p) => (p.categoria === producto.categoria ? 2 : 0) + (p.genero === producto.genero ? 1 : 0);
  const relacionados = CATALOGO.filter((p) => p.estado === "activo" && p.id !== producto.id && puntaje(p) > 0)
    .sort((a, b) => puntaje(b) - puntaje(a) || b.ventas - a.ventas)
    .slice(0, 4);

  if (relacionados.length === 0) {
    document.getElementById("seccion-relacionados").hidden = true;
    return;
  }

  contenedor.innerHTML = relacionados.map((p) => tarjetaProductoHTML(p, raiz)).join("");
  if (typeof window.revisarEnlaces === "function") window.revisarEnlaces(contenedor);
  document.dispatchEvent(new CustomEvent("productos:pintados"));
}
