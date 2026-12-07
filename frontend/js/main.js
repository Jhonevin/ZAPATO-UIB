/* =========================================================
   ZAPATO UIB – JavaScript de la tienda (todas las páginas)
   Depende de: Bootstrap 5.3.9 y js/componentes.js (se cargan antes)
   Cada función revisa si su parte existe en la página; si no, no hace nada.
   1. Carrusel: botón pausar/reanudar + pausa con mouse/teclado (inicio)
   2. Botón de favoritos (corazón) guardado en el navegador
   3. Año actual en el pie de página
   4. Filtros de productos por tipo (hombres)
   5. Validación del formulario de contacto (contacto)
   6. Nombre de la sección en "en construcción"
   ========================================================= */
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  iniciarCarrusel();
  iniciarFavoritos();
  mostrarAnioActual();
  iniciarFiltros();
  iniciarFormularioContacto();
  mostrarSeccionEnConstruccion();
});

/* ---------- 1. Carrusel del banner ---------- */
function iniciarCarrusel() {
  const elemento = document.getElementById("carruselHero");
  const botonPausa = document.getElementById("btnPausaHero");

  // Si la página no tiene carrusel o Bootstrap no cargó, no hace nada
  if (!elemento || !botonPausa || typeof bootstrap === "undefined") return;

  // Crea el carrusel: lee data-bs-ride, data-bs-interval y data-bs-pause del HTML
  const carrusel = bootstrap.Carousel.getOrCreateInstance(elemento);
  const zonaDiapositivas = elemento.querySelector(".carousel-inner");
  const icono = botonPausa.querySelector("i");

  let pausadoPorUsuario = false;

  function actualizarBoton() {
    icono.className = pausadoPorUsuario
      ? "bi bi-play-fill"
      : "bi bi-pause-fill";
    botonPausa.setAttribute(
      "aria-label",
      pausadoPorUsuario ? "Reanudar el carrusel" : "Pausar el carrusel",
    );
    // Detenido: el lector de pantalla anuncia el cambio de diapositiva
    zonaDiapositivas.setAttribute(
      "aria-live",
      pausadoPorUsuario ? "polite" : "off",
    );
  }

  // Botón ⏸ / ▶
  botonPausa.addEventListener("click", () => {
    pausadoPorUsuario = !pausadoPorUsuario;
    if (pausadoPorUsuario) {
      carrusel.pause();
    } else {
      carrusel.cycle();
    }
    actualizarBoton();
  });

  // Pausa temporal mientras el mouse o el foco del teclado están en el banner
  const pausarTemporal = () => carrusel.pause();
  const reanudarTemporal = () => {
    if (!pausadoPorUsuario) carrusel.cycle();
  };

  elemento.addEventListener("mouseenter", pausarTemporal);
  elemento.addEventListener("mouseleave", reanudarTemporal);
  elemento.addEventListener("focusin", pausarTemporal);
  elemento.addEventListener("focusout", (evento) => {
    // Solo reanuda si el foco salió del carrusel
    if (!elemento.contains(evento.relatedTarget)) reanudarTemporal();
  });

  // Si el usuario pidió "reducir movimiento" en su sistema, arranca detenido
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    pausadoPorUsuario = true;
    carrusel.pause();
  }

  actualizarBoton();
}

/* ---------- 2. Favoritos ---------- */
// Por ahora se guardan en el navegador (localStorage).
// En el Paso 14 se guardarán en la cuenta del usuario (base de datos).
const CLAVE_FAVORITOS = "uib-favoritos";

function leerFavoritos() {
  try {
    const guardados = JSON.parse(localStorage.getItem(CLAVE_FAVORITOS));
    return Array.isArray(guardados) ? guardados : [];
  } catch {
    return []; // Dato dañado o almacenamiento bloqueado
  }
}

function guardarFavoritos(lista) {
  try {
    localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(lista));
  } catch {
    // Navegación privada o almacenamiento lleno: el corazón funciona igual en pantalla
  }
}

function marcarBoton(boton, esFavorito) {
  boton.setAttribute("aria-pressed", String(esFavorito));
  boton.querySelector("i").className = esFavorito
    ? "bi bi-heart-fill"
    : "bi bi-heart";
}

function iniciarFavoritos() {
  const botones = document.querySelectorAll(".btn-favorito");
  if (botones.length === 0) return;

  const favoritos = new Set(leerFavoritos());

  // Al cargar la página: pinta los que ya eran favoritos
  botones.forEach((boton) => {
    marcarBoton(boton, favoritos.has(boton.dataset.productoId));

    boton.addEventListener("click", () => {
      const id = boton.dataset.productoId;
      const esFavorito = !favoritos.has(id);

      if (esFavorito) {
        favoritos.add(id);
      } else {
        favoritos.delete(id);
      }

      guardarFavoritos([...favoritos]);
      marcarBoton(boton, esFavorito);
    });
  });
}

/* ---------- 3. Año actual en el footer ---------- */
function mostrarAnioActual() {
  const anio = document.getElementById("anio-actual");
  if (anio) anio.textContent = new Date().getFullYear();
}

/* ---------- 4. Filtros de productos ---------- */
function iniciarFiltros() {
  const botones = document.querySelectorAll(".filtros [data-filtro]");
  const productos = document.querySelectorAll(
    "#listado-productos .tarjeta-producto",
  );
  const resultado = document.getElementById("resultado-filtro");
  const sinResultados = document.getElementById("sin-resultados");
  if (botones.length === 0 || productos.length === 0) return;

  function aplicarFiltro(filtro) {
    let visibles = 0;

    productos.forEach((producto) => {
      const coincide =
        filtro === "todos" || producto.dataset.categoria === filtro;
      producto.hidden = !coincide;
      if (coincide) visibles++;
    });

    botones.forEach((boton) => {
      boton.setAttribute(
        "aria-pressed",
        String(boton.dataset.filtro === filtro),
      );
    });

    if (resultado) {
      resultado.textContent = `${visibles} ${visibles === 1 ? "producto" : "productos"}`;
    }
    if (sinResultados) sinResultados.hidden = visibles > 0;
  }

  botones.forEach((boton) => {
    boton.addEventListener("click", () => aplicarFiltro(boton.dataset.filtro));
  });
}

/* ---------- 5. Formulario de contacto ---------- */
// Valida en el navegador. El envío real se hará cuando exista el backend (Node + Express).
const MENSAJES_ERROR = {
  nombre: "Escribe tu nombre (mínimo 3 letras).",
  correo: "Escribe un correo válido, por ejemplo nombre@correo.com.",
  asunto: "Selecciona un asunto.",
  mensaje: "Escribe tu mensaje (mínimo 10 caracteres).",
};

function iniciarFormularioContacto() {
  const formulario = document.getElementById("form-contacto");
  if (!formulario) return;

  const aviso = document.getElementById("mensaje-contacto");
  const campos = formulario.querySelectorAll("input, select, textarea");

  // Muestra u oculta el error de un campo; devuelve true si es válido
  function validarCampo(campo) {
    const error = document.getElementById(`error-${campo.name}`);
    const valido = campo.checkValidity();
    campo.setAttribute("aria-invalid", String(!valido));
    if (error) {
      campo.setAttribute("aria-describedby", error.id);
      error.textContent = valido
        ? ""
        : MENSAJES_ERROR[campo.name] || "Revisa este campo.";
    }
    return valido;
  }

  // Al salir de un campo, o al corregirlo, se revisa de nuevo
  campos.forEach((campo) => {
    campo.addEventListener("blur", () => validarCampo(campo));
    campo.addEventListener("input", () => {
      if (campo.getAttribute("aria-invalid") === "true") validarCampo(campo);
    });
  });

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    aviso.textContent = "";
    aviso.classList.remove("exito");

    let primeroInvalido = null;
    campos.forEach((campo) => {
      if (!validarCampo(campo) && !primeroInvalido) primeroInvalido = campo;
    });

    if (primeroInvalido) {
      primeroInvalido.focus();
      return;
    }

    aviso.textContent =
      "¡Gracias! Tu mensaje está listo. El envío se activará cuando conectemos el servidor.";
    aviso.classList.add("exito");
    formulario.reset();
    campos.forEach((campo) => campo.removeAttribute("aria-invalid"));
  });
}

/* ---------- 6. Página "en construcción" ---------- */
function mostrarSeccionEnConstruccion() {
  const destino = document.getElementById("nombre-seccion");
  if (!destino) return;

  const seccion = new URLSearchParams(location.search).get("seccion");
  if (!seccion) return; // Se queda el texto "esta sección"

  // "preguntas-frecuentes" → "Preguntas frecuentes"
  const texto = seccion.replace(/-/g, " ");
  const nombre = texto.charAt(0).toUpperCase() + texto.slice(1);

  destino.textContent = nombre; // textContent: nunca se interpreta como HTML
  document.title = `${nombre} – Muy pronto | ZAPATO UIB`;
}
