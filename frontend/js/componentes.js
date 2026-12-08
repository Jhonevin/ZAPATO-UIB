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

          <a href="${ruta("login")}" class="accion-icono">
            <i class="bi bi-person" aria-hidden="true"></i>
            <span class="texto-escritorio">Iniciar sesión</span>
          </a>
          <a href="${ruta("registro")}" class="d-none d-lg-inline">Registrarse</a>
          <!-- Se mostrará cuando el usuario inicie sesión (Paso 14) -->
          <a href="${ruta("perfil")}" hidden>Mi cuenta</a>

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

          <div class="menu-sesion d-lg-none">
            <a href="${ruta("login")}">Iniciar sesión</a>
            <a href="${ruta("registro")}">Registrarse</a>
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

  insertar("encabezado", encabezadoHTML);
  insertar("pie", pieHTML);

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
     Lee el carrito guardado en el navegador (js/carrito.js lo escribe)
     y muestra el total de unidades en TODAS las páginas. */
  const CLAVE_CARRITO = "uib-carrito";

  function actualizarContadorCarrito() {
    let unidades = 0;
    try {
      const items = JSON.parse(localStorage.getItem(CLAVE_CARRITO));
      if (Array.isArray(items)) {
        unidades = items.reduce((suma, item) => suma + (Number(item.cantidad) || 0), 0);
      }
    } catch {
      unidades = 0; // Dato dañado o almacenamiento bloqueado
    }
    const contador = document.getElementById("contador-carrito");
    if (contador) contador.textContent = unidades;
  }

  window.actualizarContadorCarrito = actualizarContadorCarrito;
  actualizarContadorCarrito();

  // Si el carrito cambia en otra pestaña, se actualiza aquí también
  window.addEventListener("storage", (evento) => {
    if (evento.key === CLAVE_CARRITO) actualizarContadorCarrito();
  });
})();
