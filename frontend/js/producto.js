/* =========================================================
   ZAPATO UIB – Página de detalle de producto
   Una sola página para todos: pages/producto.html?id=1 ... ?id=8
   Lee el id de la URL y pide el producto a la API (GET /api/productos/:id),
   con el stock real de cada talla guardado en MySQL.
   Depende de: catalogo.js, carrito.js, componentes.js y Bootstrap (modal)
   ========================================================= */
"use strict";

const CANTIDAD_MAXIMA_POR_COMPRA = 10;

const PAGINA_GENERO = { hombre: "hombres", mujer: "mujeres" };

document.addEventListener("DOMContentLoaded", async () => {
  if (typeof pedirProducto === "undefined" || typeof Carrito === "undefined") {
    console.error("ZAPATO UIB: faltan js/catalogo.js o js/carrito.js antes de js/producto.js");
    return;
  }

  const id = Number(new URLSearchParams(location.search).get("id"));
  const detalle = document.getElementById("detalle-producto");
  if (!Number.isInteger(id) || id < 1) {
    mostrarNoEncontrado();
    return;
  }

  // Mientras llega la respuesta de la API no se muestra el detalle vacío
  detalle.setAttribute("aria-busy", "true");
  detalle.style.visibility = "hidden";

  let producto;
  try {
    producto = await pedirProducto(id);
  } catch {
    detalle.style.visibility = "";
    detalle.removeAttribute("aria-busy");
    mostrarErrorCarga(detalle, () => location.reload());
    document.getElementById("seccion-relacionados").hidden = true;
    return;
  }
  detalle.style.visibility = "";
  detalle.removeAttribute("aria-busy");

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

/* ---------- Galería de fotos (Paso 21) ----------
   Si el producto tiene más de una foto, debajo de la principal aparecen
   miniaturas; al elegir una, cambian la foto principal y la ampliada. */
function pintarMiniaturas(producto, raiz) {
  const fotos = producto.imagenes || [];
  document.getElementById("miniaturas-producto")?.remove();
  if (fotos.length < 2) return;

  const ruta = (nombre) => `${raiz}assets/productos/${nombre}.webp`;
  // Las fotos subidas tienen miniatura de 400 px; las originales se usan tal cual
  const miniatura = (nombre) => ruta(nombre.startsWith("subidas/") ? `${nombre}-400` : nombre);

  const lista = document.createElement("div");
  lista.id = "miniaturas-producto";
  lista.className = "miniaturas-producto";
  lista.setAttribute("role", "group");
  lista.setAttribute("aria-label", "Fotos del producto");
  lista.innerHTML = fotos
    .map(
      (nombre, i) => `<button type="button" class="miniatura${i === 0 ? " activa" : ""}" data-foto="${i}"
        aria-label="Ver foto ${i + 1} de ${fotos.length}" aria-pressed="${i === 0}">
        <img src="${miniatura(nombre)}" alt="" width="80" height="80" loading="lazy" /></button>`,
    )
    .join("");
  document.getElementById("marco-imagen").after(lista);

  lista.addEventListener("click", (evento) => {
    const boton = evento.target.closest("[data-foto]");
    if (!boton) return;
    const i = Number(boton.dataset.foto);
    const alt = `${producto.nombre}, foto ${i + 1} de ${fotos.length}`;
    ["imagen-principal", "imagen-ampliada"].forEach((id) => {
      const img = document.getElementById(id);
      img.src = ruta(fotos[i]);
      img.alt = alt;
    });
    lista.querySelectorAll("[data-foto]").forEach((b) => {
      b.classList.toggle("activa", b === boton);
      b.setAttribute("aria-pressed", b === boton);
    });
  });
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
  pintarMiniaturas(producto, raiz);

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

  // Tallas (botones de opción). Una talla con stock 0 se ve tachada y no se puede elegir
  $("opciones-talla").innerHTML = producto.tallas
    .map((talla) => {
      const agotada = producto.stockPorTalla[talla] === 0;
      return `
      <label class="opcion-talla${agotada ? " agotada" : ""}" ${agotada ? 'title="Talla agotada"' : ""}>
        <input type="radio" name="talla" value="${talla}" ${agotada ? "disabled" : ""} />
        <span>${talla}</span>${agotada ? '<span class="visually-hidden"> (agotada)</span>' : ""}
      </label>`;
    })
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
  // Máximo según la talla elegida (stock real de MySQL) y el tope por compra
  let maximo = Math.max(1, Math.min(producto.inventario, CANTIDAD_MAXIMA_POR_COMPRA));
  campoCantidad.max = maximo;

  const stockDeTalla = (talla) => producto.stockPorTalla[talla] ?? producto.inventario;
  // Unidades de esa talla que ya están en el carrito (cualquier color)
  const enCarritoTalla = (talla) =>
    Carrito.leer()
      .filter((i) => i.id === producto.id && i.talla === talla)
      .reduce((suma, i) => suma + i.cantidad, 0);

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
      const talla = Number(evento.target.value);
      document.getElementById("talla-elegida").textContent = talla;
      errorTalla.textContent = "";
      grupoTallas.removeAttribute("aria-invalid");
      maximo = Math.max(1, Math.min(stockDeTalla(talla), CANTIDAD_MAXIMA_POR_COMPRA));
      campoCantidad.max = maximo;
      fijarCantidad(campoCantidad.value);
    }
    if (evento.target.name === "color") {
      document.getElementById("color-elegido").textContent = NOMBRES.color[evento.target.value] || evento.target.value;
    }
  });

  // Carrito con sesión (MySQL) o del navegador: se prepara una vez
  const carritoPreparado = Carrito.iniciar().catch(() => null);

  // Agregar al carrito / Comprar ahora
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    aviso.textContent = "";
    aviso.className = "aviso-carrito";

    const datos = new FormData(formulario);
    const talla = Number(datos.get("talla"));
    const color = datos.get("color");

    if (!talla) {
      errorTalla.textContent = "Elige una talla.";
      grupoTallas.setAttribute("aria-invalid", "true");
      grupoTallas.querySelector("input:not(:disabled)")?.focus();
      return;
    }

    await carritoPreparado;

    // No más unidades de las que hay en esa talla (contando las del carrito)
    const disponiblesTalla = stockDeTalla(talla) - enCarritoTalla(talla);
    if (disponiblesTalla <= 0) {
      aviso.textContent = `Ya tienes en el carrito todas las unidades disponibles de la talla ${talla} (${stockDeTalla(talla)}).`;
      aviso.classList.add("error");
      return;
    }

    // Mientras responde el servidor los botones quedan bloqueados (evita doble clic)
    const botones = formulario.querySelectorAll("button[type=submit]");
    botones.forEach((b) => (b.disabled = true));
    let resultado;
    try {
      resultado = await Carrito.agregar({
        id: producto.id,
        talla,
        color,
        cantidad: Math.min(Number(campoCantidad.value) || 1, disponiblesTalla),
        inventario: producto.inventario,
      });
    } catch {
      resultado = { agregadas: 0, guardado: true, error: "No pudimos conectar con el servidor. Intenta de nuevo." };
    } finally {
      botones.forEach((b) => (b.disabled = false));
    }

    if (resultado.error) {
      aviso.textContent = resultado.error;
      aviso.classList.add("error");
      return;
    }

    if (!resultado.guardado) {
      aviso.textContent = "No se pudo guardar el carrito en este navegador. Revisa que no estés en modo privado.";
      aviso.classList.add("error");
      return;
    }

    if (resultado.agregadas === 0) {
      aviso.textContent = resultado.mensaje || `Ya tienes en el carrito todas las unidades disponibles (${producto.inventario}).`;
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
async function pintarRelacionados(producto) {
  const contenedor = document.getElementById("relacionados");
  const raiz = document.body.dataset.raiz || "";

  try {
    await cargarCatalogo();
  } catch {
    document.getElementById("seccion-relacionados").hidden = true;
    return;
  }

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
