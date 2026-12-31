/* =========================================================
   ZAPATO UIB – Componentes compartidos: encabezado y pie de página
   Se escriben UNA sola vez aquí y se insertan en todas las páginas.

   Cada página solo necesita:
     <body data-raiz="" data-pagina="inicio">      (index.html)
     <body data-raiz="../" data-pagina="hombres">  (páginas dentro de pages/)
     <div id="encabezado"></div>  ...  <div id="pie"></div>
   y cargar este archivo ANTES de Bootstrap y de main.js.
   ========================================================= */
"use strict";

(function () {
  const cuerpo = document.body;
  const raiz = cuerpo.dataset.raiz || ""; // "" en index.html · "../" en pages/
  let pagina = cuerpo.dataset.pagina || "";

  // En "en construcción", la sección activa del menú viene en la URL (?seccion=mujeres)
  if (pagina === "en-construccion") {
    pagina = new URLSearchParams(location.search).get("seccion") || "";
  }

  /* ---------- Páginas que YA existen ----------
     Cuando crees una página nueva en pages/, agrega aquí su nombre.
     Los enlaces a páginas que no están en la lista se envían
     automáticamente a "en-construccion.html" (así nada da error 404). */
  const PAGINAS_LISTAS = new Set([
    "hombres",
    "mujeres",
    "deportivos",
    "casual",
    "formales",
    "ofertas",
    "novedades",
    "buscar",
    "producto",
    "carrito",
    "checkout",
    "confirmacion",
    "contacto",
    "login",
    "registro",
    "perfil",
  ]);

  const ruta = (archivo) => `${raiz}pages/${archivo}.html`;

  /* ---------- Menú principal (un solo lugar para editarlo) ---------- */
  const MENU = [
    { clave: "inicio", texto: "Inicio", href: `${raiz}index.html` },
    { clave: "hombres", texto: "Hombres", href: ruta("hombres") },
    { clave: "mujeres", texto: "Mujeres", href: ruta("mujeres") },
    { clave: "deportivos", texto: "Deportivos", href: ruta("deportivos") },
    { clave: "casual", texto: "Casual", href: ruta("casual") },
    { clave: "formales", texto: "Formales", href: ruta("formales") },
    { clave: "ofertas", texto: "Ofertas", href: ruta("ofertas") },
    { clave: "novedades", texto: "Novedades", href: ruta("novedades") },
    { clave: "contacto", texto: "Contacto", href: ruta("contacto") },
  ];

  const itemsMenu = MENU.map((item) => {
    const activo = item.clave === pagina ? ' aria-current="page"' : "";
    return `<li><a href="${item.href}"${activo}>${item.texto}</a></li>`;
  }).join("\n              ");

  /* ---------- Encabezado ---------- */
  const encabezadoHTML = `
    <a class="skip-link" href="#contenido">Saltar al contenido principal</a>

    <header class="site-header">
      <div class="header-fila">
        <button
          class="btn-menu d-lg-none"
          type="button"
          data-bs-toggle="offcanvas"
          data-bs-target="#menuPrincipal"
          aria-controls="menuPrincipal"
          aria-label="Abrir menú"
        >
          <i class="bi bi-list" aria-hidden="true"></i>
        </button>

        <a href="${raiz}index.html" class="logo" aria-label="ZAPATO UIB, ir al inicio">
          ZAPATO <span class="logo-acento">UIB</span>
        </a>

        <form class="buscador d-none d-lg-flex" role="search" action="${ruta("buscar")}" method="get">
          <label for="buscar" class="visually-hidden">Buscar productos</label>
          <input type="search" id="buscar" name="q" placeholder="Nombre, referencia o marca" autocomplete="off" />
          <button type="submit"><i class="bi bi-search" aria-hidden="true"></i> Buscar</button>
        </form>

        <div class="acciones-usuario">
          <button
            class="accion-icono d-lg-none"
            type="button"
            data-bs-toggle="offcanvas"
            data-bs-target="#menuPrincipal"
            aria-controls="menuPrincipal"
            aria-label="Buscar productos"
          >
            <i class="bi bi-search" aria-hidden="true"></i>
          </button>

          <!-- Sin sesión (visitante) -->
          <div class="sesion-bloque" data-sesion="invitado">
            <a href="${ruta("login")}" class="accion-icono">
              <i class="bi bi-person" aria-hidden="true"></i>
              <span class="texto-escritorio">Iniciar sesión</span>
            </a>
            <a href="${ruta("registro")}" class="d-none d-lg-inline">Registrarse</a>
          </div>

          <!-- Con sesión: menú desplegable "Hola, Nombre" (lo muestra js/componentes.js) -->
          <div class="dropdown sesion-bloque" data-sesion="usuario" hidden>
            <button class="accion-icono boton-usuario" type="button" data-bs-toggle="dropdown" aria-expanded="false">
              <i class="bi bi-person-check" aria-hidden="true"></i>
              <span class="texto-escritorio">Hola, <span data-nombre-usuario></span></span>
              <i class="bi bi-chevron-down flecha-usuario d-none d-lg-inline" aria-hidden="true"></i>
            </button>
            <ul class="dropdown-menu dropdown-menu-end menu-usuario">
              <li><span class="dropdown-item-text correo-usuario" data-correo-usuario></span></li>
              <li><a class="dropdown-item" href="${ruta("perfil")}"><i class="bi bi-person" aria-hidden="true"></i> Mi cuenta</a></li>
              <li data-solo-admin hidden>
                <a class="dropdown-item enlace-admin" href="${raiz}admin/index.html"><i class="bi bi-speedometer2" aria-hidden="true"></i> Panel de administración</a>
              </li>
              <li><hr class="dropdown-divider" /></li>
              <li>
                <button class="dropdown-item cerrar-sesion" type="button" data-cerrar-sesion>
                  <i class="bi bi-box-arrow-right" aria-hidden="true"></i> Cerrar sesión
                </button>
              </li>
            </ul>
          </div>

          <a href="${ruta("carrito")}" class="accion-icono carrito">
            <i class="bi bi-cart3" aria-hidden="true"></i>
            <span id="contador-carrito" class="contador-carrito">0</span>
            <span class="visually-hidden"> productos en el carrito</span>
          </a>
        </div>
      </div>

      <div
        class="offcanvas-lg offcanvas-start menu-principal"
        id="menuPrincipal"
        tabindex="-1"
        aria-labelledby="menuPrincipalTitulo"
        data-bs-theme="dark"
      >
        <div class="offcanvas-header">
          <p class="offcanvas-title logo" id="menuPrincipalTitulo">
            ZAPATO <span class="logo-acento">UIB</span>
          </p>
          <button
            type="button"
            class="btn-close"
            data-bs-dismiss="offcanvas"
            data-bs-target="#menuPrincipal"
            aria-label="Cerrar menú"
          ></button>
        </div>

        <div class="offcanvas-body">
          <form class="buscador buscador-movil d-lg-none" role="search" action="${ruta("buscar")}" method="get">
            <label for="buscar-movil" class="visually-hidden">Buscar productos</label>
            <input type="search" id="buscar-movil" name="q" placeholder="Buscar productos" autocomplete="off" />
            <button type="submit" aria-label="Buscar">
              <i class="bi bi-search" aria-hidden="true"></i>
            </button>
          </form>

          <nav aria-label="Menú principal">
            <ul class="menu-lista">
              ${itemsMenu}
            </ul>
          </nav>

          <div class="menu-sesion d-lg-none" data-sesion="invitado">
            <a href="${ruta("login")}">Iniciar sesión</a>
            <a href="${ruta("registro")}">Registrarse</a>
          </div>
          <div class="menu-sesion d-lg-none" data-sesion="usuario" hidden>
            <a href="${ruta("perfil")}">Mi cuenta</a>
            <a href="${raiz}admin/index.html" data-solo-admin hidden>Panel de administración</a>
            <button type="button" data-cerrar-sesion>Cerrar sesión</button>
          </div>
        </div>
      </div>
    </header>`;

  /* ---------- Pie de página ---------- */
  const pieHTML = `
    <footer class="site-footer">
      <div class="footer-marca">
        <a href="${raiz}index.html" class="logo">ZAPATO <span class="logo-acento">UIB</span></a>
        <p>Tienda virtual de calzado para hombres y mujeres: estilo, comodidad y calidad en cada paso.</p>
      </div>

      <nav aria-label="Enlaces del sitio">
        <h2>Navegación</h2>
        <ul>
          <li><a href="${raiz}index.html">Inicio</a></li>
          <li><a href="${ruta("novedades")}">Novedades</a></li>
          <li><a href="${ruta("ofertas")}">Ofertas</a></li>
          <li><a href="${ruta("contacto")}">Contacto</a></li>
        </ul>
      </nav>

      <nav aria-label="Categorías de calzado">
        <h2>Categorías</h2>
        <ul>
          <li><a href="${ruta("hombres")}">Hombres</a></li>
          <li><a href="${ruta("mujeres")}">Mujeres</a></li>
          <li><a href="${ruta("deportivos")}">Deportivos</a></li>
          <li><a href="${ruta("formales")}">Formales</a></li>
        </ul>
      </nav>

      <section class="footer-contacto">
        <h2>Contacto</h2>
        <!-- Datos de ejemplo: reemplazar por los datos reales de la tienda -->
        <address>
          <p>Correo: <a href="mailto:contacto@example.com">contacto@example.com</a></p>
          <p>Teléfono: <a href="tel:+570000000000">+57 000 000 0000</a></p>
          <p>Medellín, Colombia</p>
        </address>
        <ul class="redes-sociales">
          <li><a href="#" aria-label="Instagram de ZAPATO UIB">Instagram</a></li>
          <li><a href="#" aria-label="Facebook de ZAPATO UIB">Facebook</a></li>
          <li><a href="#" aria-label="TikTok de ZAPATO UIB">TikTok</a></li>
          <li><a href="#" aria-label="WhatsApp de ZAPATO UIB">WhatsApp</a></li>
        </ul>
      </section>

      <section class="footer-boletin">
        <h2>Recibe novedades y promociones</h2>
        <form class="form-boletin" action="#" method="post">
          <label for="correo-boletin">Correo electrónico</label>
          <input type="email" id="correo-boletin" name="correo" placeholder="nombre@correo.com" autocomplete="email" required />
          <button type="submit">Suscribirme</button>
        </form>
      </section>

      <nav class="footer-legal" aria-label="Información legal">
        <ul>
          <li><a href="${ruta("privacidad")}">Política de privacidad</a></li>
          <li><a href="${ruta("terminos")}">Términos y condiciones</a></li>
          <li><a href="${ruta("devoluciones")}">Cambios y devoluciones</a></li>
          <li><a href="${ruta("envios")}">Información de envíos</a></li>
          <li><a href="${ruta("preguntas-frecuentes")}">Preguntas frecuentes</a></li>
        </ul>
      </nav>

      <p class="copyright">
        &copy; <span id="anio-actual">2026</span> ZAPATO UIB. Todos los derechos reservados.
      </p>
    </footer>`;

  /* ---------- Insertar ----------
     Se REEMPLAZA el <div> vacío (outerHTML) para que el <header> quede
     directamente dentro de <body>: así "position: sticky" funciona. */
  function insertar(id, html) {
    const marcador = document.getElementById(id);
    if (marcador) {
      marcador.outerHTML = html;
    } else {
      console.warn(`ZAPATO UIB: falta <div id="${id}"></div> en esta página`);
    }
  }

  // El panel administrativo (Paso 19) tiene su propio diseño: no lleva el header ni el footer de la tienda
  if (!cuerpo.hasAttribute("data-sin-plantilla")) {
    insertar("encabezado", encabezadoHTML);
    insertar("pie", pieHTML);
  }

  /* ---------- Enlaces a páginas que aún no existen ----------
     Revisa TODOS los enlaces y formularios de la página (también los del
     contenido) y envía los que apuntan a pages/*.html sin crear
     a en-construccion.html?seccion=nombre */
  function redirigirSiNoExiste(direccion) {
    const url = new URL(direccion, location.href);
    const coincidencia = url.pathname.match(/\/pages\/([\w-]+)\.html$/);
    if (!coincidencia) return null; // No es una página de pages/

    const nombre = coincidencia[1];
    if (PAGINAS_LISTAS.has(nombre) || nombre === "en-construccion") return null;

    url.pathname = url.pathname.replace(/[\w-]+\.html$/, "en-construccion.html");
    url.search = `?seccion=${encodeURIComponent(nombre)}`;
    url.hash = "";
    return url.href;
  }

  // También la usa js/tienda.js cuando crea tarjetas de productos nuevas
  function revisarEnlaces(contenedor = document) {
    contenedor.querySelectorAll("a[href]").forEach((enlace) => {
      const nueva = redirigirSiNoExiste(enlace.getAttribute("href"));
      if (nueva) enlace.href = nueva;
    });

    contenedor.querySelectorAll("form[action]").forEach((formulario) => {
      const nueva = redirigirSiNoExiste(formulario.getAttribute("action"));
      if (nueva) formulario.action = nueva.split("?")[0];
    });
  }

  window.revisarEnlaces = revisarEnlaces;
  revisarEnlaces();

  // Ruta segura para ir a una página desde JavaScript (ej.: "Comprar ahora" → carrito)
  window.resolverRuta = (direccion) => redirigirSiNoExiste(direccion) || new URL(direccion, location.href).href;

  /* ---------- Contador del carrito en el header ----------
     Visitante: cuenta el carrito guardado en el navegador (localStorage).
     Con sesión (Paso 17): muestra las unidades que devuelve la API. */
  const CLAVE_CARRITO = "uib-carrito";
  let unidadesServidor = null; // null = modo navegador

  function leerCarritoLocal() {
    try {
      const items = JSON.parse(localStorage.getItem(CLAVE_CARRITO));
      return Array.isArray(items) ? items : [];
    } catch {
      return []; // Dato dañado o almacenamiento bloqueado
    }
  }

  function actualizarContadorCarrito(unidades) {
    if (typeof unidades === "number") unidadesServidor = unidades;
    const total =
      unidadesServidor !== null
        ? unidadesServidor
        : leerCarritoLocal().reduce((suma, item) => suma + (Number(item.cantidad) || 0), 0);
    const contador = document.getElementById("contador-carrito");
    if (contador) contador.textContent = total;
  }

  window.actualizarContadorCarrito = actualizarContadorCarrito;
  actualizarContadorCarrito();

  // Si el carrito del navegador cambia en otra pestaña, se actualiza aquí también
  window.addEventListener("storage", (evento) => {
    if (evento.key === CLAVE_CARRITO && unidadesServidor === null) actualizarContadorCarrito();
  });

  /* ---------- Conexión con la API (backend Node + Express) ----------
     En tu PC (Live Server): el MISMO nombre de host de la página
     (localhost, 127.0.0.1 o la IP del wifi) con el puerto 3000.
     Publicada (Paso 25): Netlify reenvía /api/* a la API en Render, así
     tienda y API quedan en la misma dirección y la cookie de sesión
     funciona en todos los navegadores (incluido Safari del iPhone).
     No hay que cambiar nada al publicar: se detecta solo. */
  const ES_LOCAL =
    location.protocol === "file:" ||
    /^(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(location.hostname);
  const API_URL = ES_LOCAL ? `http://${location.hostname || "localhost"}:3000/api` : "/api";
  const API_RAIZ = API_URL.replace(/\/api$/, ""); // "" cuando está publicada

  /* ---------- Fotos de productos (Pasos 21 y 25) ----------
     Las páginas guardan el "nombre" de la foto sin carpeta ni extensión:
       "uib-runner-black"          → assets/productos/uib-runner-black.webp
       "subidas/9/ab12…"           → assets/productos/subidas/9/ab12….webp (panel, tu PC)
       "api/imagenes/ab12…"        → la API: /api/imagenes/ab12….webp   (panel, publicada)
     miniatura: versión de 400 px (solo existe en las fotos subidas). */
  function srcImagen(nombre, { miniatura = false } = {}) {
    const n = String(nombre || "");
    if (n.startsWith("api/imagenes/")) return `${API_RAIZ}/${n}${miniatura ? "-400" : ""}.webp`;
    const conMini = miniatura && n.startsWith("subidas/");
    return `${raiz}assets/productos/${n}${conMini ? "-400" : ""}.webp`;
  }
  window.srcImagenUIB = srcImagen;

  /* ---------- Despertar el servidor (Paso 26) ----------
     Publicada, la API vive en Render gratis: se duerme tras 15 minutos sin
     visitas y tarda cerca de 1 minuto en despertar. Mientras tanto Netlify
     responde 502/503/504 (o una página que no es JSON).
     - Lecturas (GET): se reintentan solas hasta 90 s con el aviso
       "Despertando el servidor…".
     - Cambios (POST, PUT…): NO se repiten solos (podría duplicarse un
       pedido); se responde un mensaje claro para intentar de nuevo.
     En tu PC (Live Server) no aplica: el servidor nunca se duerme. */
  const DESPERTANDO = new Set([502, 503, 504]);
  const ESPERA_MAXIMA_MS = 90_000;
  const dormir = (ms) => new Promise((listo) => setTimeout(listo, ms));

  function avisoDespertar(mostrar) {
    let aviso = document.getElementById("aviso-despertar");
    if (!mostrar) {
      if (aviso) aviso.hidden = true;
      return;
    }
    if (!aviso) {
      aviso = document.createElement("div");
      aviso.id = "aviso-despertar";
      aviso.className = "aviso-despertar";
      aviso.setAttribute("role", "status");
      aviso.innerHTML =
        '<span class="aviso-despertar-giro" aria-hidden="true"></span>' +
        "<span><strong>Despertando el servidor…</strong> La primera visita puede tardar hasta 1 minuto.</span>";
      document.body.append(aviso);
    }
    aviso.hidden = false;
  }

  // Llama a la API y devuelve { ok, estado, datos }.
  // credentials: "include" → envía y recibe la cookie de sesión.
  // Si el servidor está apagado, lanza un error (quien llama lo maneja).
  async function api(rutaApi, { metodo = "GET", datos } = {}) {
    const esLectura = metodo === "GET";
    const reintentar = !ES_LOCAL && esLectura;
    const limite = Date.now() + ESPERA_MAXIMA_MS;
    let espera = 2000;

    for (;;) {
      let respuesta;
      try {
        respuesta = await fetch(`${API_URL}${rutaApi}`, {
          method: metodo,
          credentials: "include",
          // X-Solicitud-UIB (Paso 23): prueba de que la petición viene de nuestra
          // tienda. La API rechaza los cambios que no lo traen (protección CSRF).
          // Accept JSON (Paso 26): así Render no responde su página de "cargando".
          headers: datos
            ? { "Content-Type": "application/json", "X-Solicitud-UIB": "1", Accept: "application/json" }
            : { "X-Solicitud-UIB": "1", Accept: "application/json" },
          body: datos ? JSON.stringify(datos) : undefined,
        });
      } catch (error) {
        // Sin conexión con el servidor (o dormido sin respuesta)
        if (!reintentar || Date.now() > limite) {
          avisoDespertar(false);
          throw error;
        }
        avisoDespertar(true);
        await dormir(espera);
        espera = Math.min(espera * 1.5, 8000);
        continue;
      }

      const esJson = (respuesta.headers.get("content-type") || "").includes("application/json");
      const dormido = !ES_LOCAL && (DESPERTANDO.has(respuesta.status) || !esJson);
      if (dormido && reintentar && Date.now() < limite) {
        avisoDespertar(true);
        await dormir(espera);
        espera = Math.min(espera * 1.5, 8000);
        continue;
      }
      avisoDespertar(false);

      if (dormido && !esLectura) {
        return {
          ok: false,
          estado: 503,
          datos: { ok: false, mensaje: "El servidor se estaba despertando. Espera unos segundos e intenta de nuevo." },
        };
      }

      let cuerpo = null;
      try {
        cuerpo = await respuesta.json();
      } catch {
        cuerpo = null; // Respuesta sin JSON
      }
      return { ok: respuesta.ok, estado: respuesta.status, datos: cuerpo };
    }
  }

  window.apiUIB = api;
  api.base = API_URL; // Para subir archivos con progreso (panel, Paso 21)

  /* ---------- Sesión del usuario en el header ----------
     Pregunta a la API quién tiene la sesión y cambia el header:
     visitante → "Iniciar sesión / Registrarse"
     con sesión → "Hola, Nombre" + menú con "Cerrar sesión" */
  function pintarSesion(usuario) {
    document.querySelectorAll("[data-sesion]").forEach((bloque) => {
      const tipo = usuario ? "usuario" : "invitado";
      bloque.hidden = bloque.dataset.sesion !== tipo;
    });
    // Opciones solo para administradores (la API también lo verifica)
    const esAdmin = usuario?.rol === "admin";
    document.querySelectorAll("[data-solo-admin]").forEach((el) => (el.hidden = !esAdmin));
    if (!usuario) return;

    // textContent: el nombre nunca se interpreta como HTML
    const primerNombre = usuario.nombre.split(" ")[0];
    document.querySelectorAll("[data-nombre-usuario]").forEach((el) => (el.textContent = primerNombre));
    document.querySelectorAll("[data-correo-usuario]").forEach((el) => (el.textContent = usuario.correo));
  }

  async function consultarSesion() {
    try {
      const { ok, datos } = await api("/auth/yo");
      return ok && datos?.usuario ? datos.usuario : null;
    } catch {
      return null; // API apagada: la página funciona como visitante
    }
  }

  // Otras páginas (login, registro, checkout...) pueden esperar esta promesa:
  //   const usuario = await window.sesionUIB;
  window.sesionUIB = consultarSesion().then((usuario) => {
    pintarSesion(usuario);
    document.dispatchEvent(new CustomEvent("sesion:lista", { detail: { usuario } }));
    return usuario;
  });

  /* ---------- Carrito del servidor (Paso 17) ----------
     Con sesión, el carrito vive en MySQL. Si el visitante había agregado
     productos ANTES de iniciar sesión, se unen a su carrito del servidor
     y se borran del navegador. js/carrito.js espera esta promesa:
       const { usuario, items } = await window.carritoUIB;
     items = null significa que la API no respondió. */
  async function prepararCarrito(usuario) {
    if (!usuario) return { usuario: null, items: [] };
    try {
      const locales = leerCarritoLocal()
        .filter((i) => i && Number.isInteger(i.id) && Number.isInteger(i.talla))
        .slice(0, 30)
        .map((i) => ({ productoId: i.id, talla: i.talla, color: String(i.color || ""), cantidad: Math.min(Math.max(Number(i.cantidad) || 1, 1), 10) }));

      let r;
      if (locales.length > 0) {
        r = await api("/carrito/fusionar", { metodo: "POST", datos: { items: locales } });
        if (r.ok) {
          try {
            localStorage.removeItem(CLAVE_CARRITO);
          } catch {
            // Sin almacenamiento: no hay nada que borrar
          }
        }
      }
      if (!r || !r.ok) r = await api("/carrito");
      if (!r.ok || !r.datos?.datos) return { usuario, items: null };

      actualizarContadorCarrito(r.datos.datos.unidades);
      return { usuario, items: r.datos.datos.items };
    } catch {
      return { usuario, items: null }; // API apagada
    }
  }

  window.carritoUIB = window.sesionUIB.then(prepararCarrito);

  /* ---------- Aviso general de una sola vez ----------
     Otra página deja un mensaje antes de redirigir (ej.: "No tienes permiso")
     y aquí se muestra arriba del contenido durante unos segundos. */
  const CLAVE_AVISO = "uib-aviso";
  try {
    const aviso = sessionStorage.getItem(CLAVE_AVISO);
    if (aviso) {
      sessionStorage.removeItem(CLAVE_AVISO);
      const caja = document.createElement("div");
      caja.className = "aviso-global";
      caja.setAttribute("role", "alert");
      caja.textContent = aviso; // textContent: nunca se interpreta como HTML
      document.getElementById("contenido")?.prepend(caja);
      setTimeout(() => caja.remove(), 7000);
    }
  } catch {
    // Navegador sin sessionStorage: no se muestra el aviso
  }

  window.dejarAvisoUIB = (texto) => {
    try {
      sessionStorage.setItem(CLAVE_AVISO, texto);
    } catch {
      // Sin sessionStorage
    }
  };

  // Cerrar sesión (menú del header en PC y menú lateral en celular)
  document.addEventListener("click", async (evento) => {
    const boton = evento.target.closest("[data-cerrar-sesion]");
    if (!boton) return;

    boton.disabled = true;
    try {
      await api("/auth/logout", { metodo: "POST" });
    } catch {
      // Aunque el servidor no responda, se recarga la página
    }
    location.href = `${raiz}index.html`;
  });
})();
