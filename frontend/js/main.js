/* =========================================================
   ZAPATO UIB – JavaScript de la página de inicio
   Depende de: Bootstrap 5.3.9 (bootstrap.bundle.min.js)
   1. Carrusel: botón pausar/reanudar + pausa con mouse/teclado
   2. Botón de favoritos (corazón) guardado en el navegador
   3. Año actual en el pie de página
   ========================================================= */
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  iniciarCarrusel();
  iniciarFavoritos();
  mostrarAnioActual();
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
