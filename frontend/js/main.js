/* =========================================================
   ZAPATO UIB – JavaScript de la tienda (todas las páginas)
   Depende de: Bootstrap 5.3.9 y js/componentes.js (se cargan antes)
   Cada función revisa si su parte existe en la página; si no, no hace nada.
   1. Carrusel: botón pausar/reanudar + pausa con mouse/teclado (inicio)
   2. Botón de favoritos (corazón) guardado en el navegador
   3. Año actual en el pie de página
   (Los filtros del catálogo están en js/tienda.js)
   4. Validación del formulario de contacto (contacto)
   5. Nombre de la sección en "en construcción"
   ========================================================= */
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  iniciarCarrusel();
  iniciarFavoritos();
  mostrarAnioActual();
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
    icono.className = pausadoPorUsuario ? "bi bi-play-fill" : "bi bi-pause-fill";
    botonPausa.setAttribute(
      "aria-label",
      pausadoPorUsuario ? "Reanudar el carrusel" : "Pausar el carrusel",
    );
    // Detenido: el lector de pantalla anuncia el cambio de diapositiva
    zonaDiapositivas.setAttribute("aria-live", pausadoPorUsuario ? "polite" : "off");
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
  boton.querySelector("i").className = esFavorito ? "bi bi-heart-fill" : "bi bi-heart";
}

function iniciarFavoritos() {
  const favoritos = new Set(leerFavoritos());

  // Pinta los corazones según lo guardado (también los de tarjetas creadas después)
  function pintarTodos() {
    document.querySelectorAll(".btn-favorito").forEach((boton) => {
      marcarBoton(boton, favoritos.has(boton.dataset.productoId));
    });
  }

  // Un solo "escuchador" para toda la página (delegación de eventos):
  // funciona aunque las tarjetas se creen o cambien al filtrar
  document.addEventListener("click", (evento) => {
    const boton = evento.target.closest(".btn-favorito");
    if (!boton) return;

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

  // js/tienda.js avisa cada vez que dibuja tarjetas
  document.addEventListener("productos:pintados", pintarTodos);
  pintarTodos();
}

/* ---------- 3. Año actual en el footer ---------- */
function mostrarAnioActual() {
  const anio = document.getElementById("anio-actual");
  if (anio) anio.textContent = new Date().getFullYear();
}

/* ---------- 4. Formulario de contacto ---------- */
// Valida en el navegador y, desde el Paso 16, envía el mensaje a la API (POST /api/contacto),
// que lo guarda en la tabla mensajes_contacto de MySQL.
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
      error.textContent = valido ? "" : MENSAJES_ERROR[campo.name] || "Revisa este campo.";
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

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    aviso.textContent = "";
    aviso.classList.remove("exito", "error");

    let primeroInvalido = null;
    campos.forEach((campo) => {
      if (!validarCampo(campo) && !primeroInvalido) primeroInvalido = campo;
    });

    if (primeroInvalido) {
      primeroInvalido.focus();
      return;
    }

    const boton = formulario.querySelector('button[type="submit"]');
    const textoBoton = boton.textContent;
    boton.disabled = true;
    boton.textContent = "Enviando…";

    try {
      const datos = Object.fromEntries(new FormData(formulario));
      const { ok, datos: respuesta } = await window.apiUIB("/contacto", { metodo: "POST", datos });

      if (ok) {
        aviso.textContent = "¡Gracias! Recibimos tu mensaje y te responderemos pronto.";
        aviso.classList.add("exito");
        formulario.reset();
        campos.forEach((campo) => campo.removeAttribute("aria-invalid"));
      } else {
        // Errores por campo que devuelve el servidor (400)
        (respuesta?.errores || []).forEach(({ campo, mensaje }) => {
          const input = formulario.elements[campo];
          const error = document.getElementById(`error-${campo}`);
          if (input && error) {
            input.setAttribute("aria-invalid", "true");
            error.textContent = mensaje;
          }
        });
        aviso.textContent = respuesta?.mensaje || "No se pudo enviar el mensaje. Revisa los datos.";
        aviso.classList.add("error");
      }
    } catch {
      aviso.textContent = "No pudimos conectar con el servidor. Intenta de nuevo en unos minutos.";
      aviso.classList.add("error");
    } finally {
      boton.disabled = false;
      boton.textContent = textoBoton;
    }
  });
}

/* ---------- 5. Página "en construcción" ---------- */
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
