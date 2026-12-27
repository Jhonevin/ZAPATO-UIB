/* =========================================================
   ZAPATO UIB – Panel de administración (Paso 15)
   Página: admin/index.html
   1. Revisa la sesión: sin sesión → login · cliente → inicio
   2. Pide el resumen a la API (GET /api/admin/resumen)
   ⚠ Esta revisión es solo para la experiencia del usuario.
     La seguridad real está en la API: requiereSesion + requiereAdmin.
   ========================================================= */
"use strict";

document.addEventListener("DOMContentLoaded", async () => {
  const panel = document.getElementById("panel-admin");
  if (!panel) return;

  const usuario = await window.sesionUIB;
  const raiz = document.body.dataset.raiz || "";

  // 1. Sin sesión → al login (y luego vuelve aquí)
  if (!usuario) {
    location.replace(`${raiz}pages/login.html`);
    return;
  }

  // 1b. Con sesión pero sin permiso → al inicio con aviso
  if (usuario.rol !== "admin") {
    window.dejarAvisoUIB("No tienes permiso para entrar al panel de administración.");
    location.replace(`${raiz}index.html`);
    return;
  }

  panel.hidden = false;
  document.getElementById("actualizar-resumen").addEventListener("click", cargarResumen);
  cargarResumen();
});

const formatoPesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

function escribir(id, cifra, detalle) {
  document.getElementById(id).textContent = cifra;
  document.getElementById(`${id}-detalle`).textContent = detalle;
}

async function cargarResumen() {
  const alerta = document.getElementById("alerta-admin");
  const boton = document.getElementById("actualizar-resumen");
  alerta.hidden = true;
  boton.disabled = true;

  try {
    const { ok, estado, datos } = await window.apiUIB("/admin/resumen");

    if (!ok) {
      // 401: la sesión venció · 403: le quitaron el rol mientras navegaba
      if (estado === 401 || estado === 403) {
        window.dejarAvisoUIB(datos?.mensaje || "Tu sesión cambió. Vuelve a iniciar sesión.");
        location.replace(`${document.body.dataset.raiz || ""}index.html`);
        return;
      }
      throw new Error(datos?.mensaje);
    }

    const { productos, pedidos, usuarios, mensajes } = datos.datos;
    escribir("cifra-productos", productos.activos, `${productos.agotados} agotados · ${productos.stockBajo} con stock bajo (≤ 5)`);
    escribir("cifra-pedidos", pedidos.total, `${pedidos.pendientes} pendientes`);
    escribir("cifra-ventas", formatoPesos.format(pedidos.ventas), "Sin contar pedidos cancelados");
    escribir("cifra-clientes", usuarios.clientes, `${usuarios.administradores} administrador(es)`);
    escribir("cifra-mensajes", mensajes.total, `${mensajes.sinLeer} sin leer`);
  } catch {
    alerta.textContent = "No se pudo cargar el resumen. Revisa que el servidor esté encendido.";
    alerta.hidden = false;
  } finally {
    boton.disabled = false;
  }
}
