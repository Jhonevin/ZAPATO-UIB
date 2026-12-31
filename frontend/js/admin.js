/* =========================================================
   ZAPATO UIB – Núcleo del panel administrativo (Pasos 19 y 20)
   Página: admin/index.html
   1. Revisa la sesión: sin sesión → login · cliente → inicio
   2. Menú lateral (en celular se abre con ☰) y rutas por "#":
        #dashboard · #productos · #categorias · #pedidos · #clientes · #auditoria
   3. Utilidades que usan todos los módulos (window.Admin)
   ⚠ Esta revisión es solo para la experiencia del usuario.
     La seguridad real está en la API: requiereSesion + requiereAdmin.
   ========================================================= */
"use strict";

window.Admin = (() => {
  const modulos = {};
  const contenido = () => document.getElementById("admin-contenido");
  const raiz = () => document.body.dataset.raiz || "";

  /* ---------- Formatos ---------- */
  const formatoPesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
  const pesos = (valor) => formatoPesos.format(Number(valor) || 0);

  // Todo texto que viene de la base de datos pasa por aquí antes de ir a innerHTML
  function esc(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  const ETIQUETAS_ESTADO = {
    pendiente: "Pendiente",
    pagado: "Pagado",
    enviado: "Enviado",
    entregado: "Entregado",
    cancelado: "Cancelado",
  };
  const PAGOS = { demo: "Demostración", transferencia: "Transferencia", contraentrega: "Contra entrega" };

  function insignia(estado) {
    return `<span class="insignia insignia-${esc(estado)}">${esc(ETIQUETAS_ESTADO[estado] || estado)}</span>`;
  }

  /* ---------- API ----------
     Igual que apiUIB, pero si la sesión venció (401) o ya no es admin (403)
     saca al usuario del panel con un aviso. */
  async function api(ruta, opciones) {
    let r;
    try {
      r = await window.apiUIB(ruta, opciones);
    } catch {
      throw new Error("No pudimos conectar con el servidor. Revisa que el backend esté encendido.");
    }
    if (r.estado === 401 || r.estado === 403) {
      window.dejarAvisoUIB(r.datos?.mensaje || "Tu sesión cambió. Vuelve a iniciar sesión.");
      location.replace(`${raiz()}${r.estado === 401 ? "pages/login.html" : "index.html"}`);
      throw new Error("Sin permiso");
    }
    return r;
  }

  /* ---------- Avisos breves ---------- */
  // popover: los avisos van en la "capa superior", encima de la ventana abierta
  function subirAvisos() {
    const zona = document.getElementById("admin-avisos");
    if (!zona.showPopover || !zona.children.length) return;
    try {
      if (zona.matches(":popover-open")) zona.hidePopover();
      zona.showPopover();
    } catch {
      // Navegador sin popover: el aviso se ve igual, detrás de la ventana
    }
  }

  function aviso(texto, tipo = "exito") {
    const caja = document.createElement("div");
    caja.className = `admin-aviso ${tipo}`;
    caja.setAttribute("role", tipo === "error" ? "alert" : "status");
    caja.innerHTML = `<i class="bi ${tipo === "error" ? "bi-exclamation-octagon" : "bi-check-circle"}" aria-hidden="true"></i>`;
    caja.append(document.createTextNode(texto));
    const zona = document.getElementById("admin-avisos");
    zona.append(caja);
    subirAvisos();
    setTimeout(() => {
      caja.remove();
      if (!zona.children.length && zona.hidePopover && zona.matches(":popover-open")) zona.hidePopover();
    }, 4500);
  }

  /* ---------- Ventana (dialog) ---------- */
  const dialogo = () => document.getElementById("admin-dialogo");

  function abrirDialogo(titulo, html, { ancho = "normal" } = {}) {
    document.getElementById("dialogo-titulo").textContent = titulo;
    const cuerpo = document.getElementById("dialogo-cuerpo");
    cuerpo.innerHTML = html;
    dialogo().dataset.ancho = ancho;
    if (!dialogo().open) {
      dialogo().showModal();
      subirAvisos(); // Si había un aviso visible, que siga encima de la ventana
    }
    return cuerpo;
  }

  function cerrarDialogo() {
    if (dialogo().open) dialogo().close();
  }

  // Confirmación con botones propios (reemplaza window.confirm)
  function confirmar(titulo, mensaje, { boton = "Confirmar", peligro = false } = {}) {
    return new Promise((resolver) => {
      const cuerpo = abrirDialogo(
        titulo,
        `<p class="admin-confirmar-texto">${esc(mensaje)}</p>
         <div class="admin-form-acciones">
           <button type="button" class="btn-admin secundario" data-respuesta="no">Cancelar</button>
           <button type="button" class="btn-admin ${peligro ? "peligro" : "primario"}" data-respuesta="si">${esc(boton)}</button>
         </div>`,
        { ancho: "estrecho" },
      );
      const terminar = (valor) => {
        dialogo().removeEventListener("close", alCerrar);
        cerrarDialogo();
        resolver(valor);
      };
      const alCerrar = () => resolver(false);
      dialogo().addEventListener("close", alCerrar, { once: true });
      cuerpo.querySelectorAll("[data-respuesta]").forEach((b) =>
        b.addEventListener("click", () => terminar(b.dataset.respuesta === "si")),
      );
      cuerpo.querySelector('[data-respuesta="si"]').focus();
    });
  }

  /* ---------- Formularios ----------
     Pinta los errores que devuelve la API (400 / 409) debajo de cada campo */
  function limpiarErrores(formulario) {
    formulario.querySelectorAll(".campo-error").forEach((e) => (e.textContent = ""));
    formulario.querySelectorAll("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
  }

  function mostrarErrores(formulario, errores = []) {
    let primero = null;
    errores.forEach(({ campo, mensaje }) => {
      const nombre = String(campo).split(/[.[]/)[0]; // "tallas[0].stock" → "tallas"
      const error = formulario.querySelector(`[data-error="${nombre}"]`);
      const input = formulario.elements[nombre];
      if (error && !error.textContent) error.textContent = mensaje;
      if (input?.setAttribute) input.setAttribute("aria-invalid", "true");
      primero ??= input?.focus ? input : null;
    });
    primero?.focus();
  }

  /* ---------- Piezas comunes ---------- */
  function cargando(texto = "Cargando…") {
    return `<div class="admin-cargando" role="status"><span class="girador" aria-hidden="true"></span> ${esc(texto)}</div>`;
  }

  function errorCarga(contenedor, mensaje, reintentar) {
    contenedor.innerHTML = `
      <div class="admin-vacio error">
        <i class="bi bi-wifi-off" aria-hidden="true"></i>
        <p>${esc(mensaje)}</p>
        <button type="button" class="btn-admin secundario"><i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Reintentar</button>
      </div>`;
    contenedor.querySelector("button").addEventListener("click", reintentar);
  }

  function vacio(texto, icono = "bi-inbox") {
    return `<div class="admin-vacio"><i class="bi ${icono}" aria-hidden="true"></i><p>${esc(texto)}</p></div>`;
  }

  // Botones Anterior / Siguiente debajo de cada tabla
  function paginacion({ pagina, paginas, total }, alCambiar) {
    const nav = document.createElement("nav");
    nav.className = "admin-paginacion";
    nav.setAttribute("aria-label", "Paginación");
    nav.innerHTML = `
      <span>${total} resultado${total === 1 ? "" : "s"} · página ${pagina} de ${paginas}</span>
      <div>
        <button type="button" class="btn-admin secundario pequeno" data-ir="${pagina - 1}" ${pagina <= 1 ? "disabled" : ""}>
          <i class="bi bi-chevron-left" aria-hidden="true"></i> Anterior</button>
        <button type="button" class="btn-admin secundario pequeno" data-ir="${pagina + 1}" ${pagina >= paginas ? "disabled" : ""}>
          Siguiente <i class="bi bi-chevron-right" aria-hidden="true"></i></button>
      </div>`;
    nav.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ir]");
      if (b && !b.disabled) alCambiar(Number(b.dataset.ir));
    });
    return nav;
  }

  // Espera a que el usuario deje de escribir (búsquedas)
  function demorar(funcion, ms = 350) {
    let temporizador;
    return (...args) => {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => funcion(...args), ms);
    };
  }

  // Recado entre módulos (ej.: el dashboard pide abrir un pedido al llegar a #pedidos)
  function recado(clave, valor) {
    try {
      if (valor === undefined) {
        const guardado = sessionStorage.getItem(`admin-${clave}`);
        sessionStorage.removeItem(`admin-${clave}`);
        return guardado;
      }
      sessionStorage.setItem(`admin-${clave}`, valor);
    } catch {
      return null; // Sin sessionStorage: solo se pierde el atajo
    }
    return null;
  }

  // Paso 25: las fotos guardadas en MySQL ("api/imagenes/…") las entrega la API
  const imagen = (url) => {
    if (!url) return `${raiz()}assets/logo/favicon.svg`;
    if (String(url).startsWith("api/")) return `${window.apiUIB.base.replace(/\/api$/, "")}/${esc(url)}`;
    return `${raiz()}${esc(url)}`;
  };

  /* ---------- Contador de pedidos pendientes en el menú ---------- */
  async function actualizarPendientes() {
    try {
      const r = await api("/admin/resumen");
      const n = r.datos?.datos?.pedidos?.pendientes || 0;
      const contador = document.getElementById("contador-pendientes");
      contador.textContent = n;
      contador.hidden = n === 0;
      contador.setAttribute("aria-label", `${n} pedidos pendientes`);
    } catch {
      // No es grave: el contador queda oculto
    }
  }

  /* ---------- Rutas ---------- */
  function registrar(clave, modulo) {
    modulos[clave] = modulo;
  }

  function moduloActual() {
    const clave = location.hash.replace("#", "").split("/")[0];
    return modulos[clave] ? clave : "dashboard";
  }

  function mostrar() {
    const clave = moduloActual();
    const modulo = modulos[clave];
    if (!modulo) return;

    document.querySelectorAll(".admin-nav a[data-modulo]").forEach((a) => {
      const activo = a.dataset.modulo === clave;
      a.classList.toggle("activo", activo);
      if (activo) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.getElementById("titulo-modulo").textContent = modulo.titulo;
    document.getElementById("miga-actual").textContent = modulo.titulo;
    document.title = `${modulo.titulo} | Panel ZAPATO UIB`;
    document.getElementById("acciones-modulo").innerHTML = "";
    cerrarMenu();
    cerrarDialogo();

    const zona = contenido();
    zona.innerHTML = cargando();
    zona.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    modulo.iniciar(zona, document.getElementById("acciones-modulo"));
  }

  /* ---------- Menú lateral en celular ---------- */
  function abrirMenu() {
    document.body.classList.add("menu-abierto");
    document.querySelector(".admin-velo").hidden = false;
    document.getElementById("abrir-menu").setAttribute("aria-expanded", "true");
  }

  function cerrarMenu() {
    document.body.classList.remove("menu-abierto");
    document.querySelector(".admin-velo").hidden = true;
    document.getElementById("abrir-menu")?.setAttribute("aria-expanded", "false");
  }

  /* ---------- Arranque ---------- */
  document.addEventListener("DOMContentLoaded", async () => {
    const usuario = await window.sesionUIB;

    // Sin sesión → al login · con sesión pero sin permiso → al inicio con aviso
    if (!usuario) {
      window.dejarAvisoUIB("Inicia sesión con una cuenta de administrador.");
      location.replace(`${raiz()}pages/login.html`);
      return;
    }
    if (usuario.rol !== "admin") {
      window.dejarAvisoUIB("No tienes permiso para entrar al panel de administración.");
      location.replace(`${raiz()}index.html`);
      return;
    }

    document.querySelectorAll("[data-nombre-usuario]").forEach((el) => (el.textContent = usuario.nombre));
    document.querySelector("[data-inicial-usuario]").textContent = usuario.nombre.trim()[0]?.toUpperCase() || "A";
    document.getElementById("admin-verificando").remove();
    document.getElementById("admin-marco").hidden = false;

    document.getElementById("abrir-menu").addEventListener("click", abrirMenu);
    document.querySelectorAll("[data-cerrar-menu]").forEach((b) => b.addEventListener("click", cerrarMenu));
    document.addEventListener("keydown", (e) => e.key === "Escape" && cerrarMenu());
    window.addEventListener("hashchange", mostrar);

    mostrar();
    actualizarPendientes();
  });

  return {
    registrar,
    api,
    esc,
    pesos,
    insignia,
    ETIQUETAS_ESTADO,
    PAGOS,
    aviso,
    abrirDialogo,
    cerrarDialogo,
    confirmar,
    limpiarErrores,
    mostrarErrores,
    cargando,
    errorCarga,
    vacio,
    paginacion,
    demorar,
    imagen,
    recado,
    actualizarPendientes,
    recargar: mostrar,
  };
})();
