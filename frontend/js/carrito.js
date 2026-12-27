/* =========================================================
   ZAPATO UIB – Carrito de compras (guardado en el navegador)
   Cada línea del carrito: { id, talla, color, cantidad }
   El mismo zapato en otra talla o color es una línea distinta.
   - Objeto Carrito: leer, agregar, cambiar cantidad/talla, eliminar,
     vaciar y calcular totales (lo usan producto.js y checkout.js)
   - Página pages/carrito.html: se dibuja con iniciarPaginaCarrito()
   Los precios e inventario vienen de la API (MySQL): calcularTotales usa
   CATALOGO, que se llena con cargarCatalogo() (js/catalogo.js).
   Desde el Paso 17: con sesión el carrito se guarda en MySQL (API /api/carrito);
   sin sesión sigue en el navegador y se une al iniciar sesión.
   ========================================================= */
"use strict";

/* ---------- Reglas de envío ----------
   ⚠ Deben ser iguales a backend/src/config/tienda.js (el servidor calcula el total real) */
const ENVIOS = {
  estandar: {
    nombre: "Estándar",
    dias: "3 a 5 días hábiles",
    precio: 12000,
    gratisDesde: 300000,
  },
  express: {
    nombre: "Express",
    dias: "1 a 2 días hábiles",
    precio: 25000,
    gratisDesde: null,
  },
};

const CANTIDAD_MAXIMA_LINEA = 10;

const Carrito = (() => {
  const CLAVE = "uib-carrito";

  /* Dos formas de guardar el carrito:
     - "local": visitante sin sesión → localStorage del navegador
     - "servidor": con sesión → MySQL (tabla carrito_items) a través de la API
     En modo servidor se guarda aquí una copia (cache) de lo que devolvió la API. */
  let modo = "local";
  let cache = [];

  function leerLocal() {
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE));
      return Array.isArray(datos) ? datos : [];
    } catch {
      return [];
    }
  }

  function leer() {
    if (modo !== "servidor") return leerLocal();
    return cache.map((i) => ({
      id: i.id,
      talla: i.talla,
      color: i.color,
      cantidad: i.cantidad,
      lineaId: i.lineaId,
      stockTalla: i.stockTalla,
    }));
  }

  function guardar(items) {
    let guardado = true;
    try {
      localStorage.setItem(CLAVE, JSON.stringify(items));
    } catch {
      guardado = false; // Navegación privada o almacenamiento lleno
    }
    if (typeof window.actualizarContadorCarrito === "function")
      window.actualizarContadorCarrito();
    return guardado;
  }

  /**
   * Decide el modo según la sesión. Lo llaman producto.js, carrito.js y checkout.js
   * antes de usar el carrito. Devuelve el usuario (o null si es visitante).
   * js/componentes.js ya unió el carrito del navegador con el del servidor.
   */
  async function iniciar() {
    const estado = (await window.carritoUIB) || {};
    if (!estado.usuario) {
      modo = "local";
      return null;
    }
    modo = "servidor";
    if (!estado.items) throw new Error("No se pudo cargar el carrito del servidor.");
    cache = estado.items;
    return estado.usuario;
  }

  // Llama a la API y guarda el carrito actualizado que viene en la respuesta
  async function servidor(ruta, opciones) {
    const r = await window.apiUIB(ruta, opciones);
    const carrito = r.datos?.datos;
    if (r.ok && carrito?.items) {
      cache = carrito.items;
      if (typeof window.actualizarContadorCarrito === "function")
        window.actualizarContadorCarrito(carrito.unidades);
    }
    return { ok: r.ok, mensaje: r.datos?.mensaje, agregadas: r.datos?.agregadas };
  }

  async function recargar() {
    if (modo === "servidor") await servidor("/carrito");
  }

  // Unidades de un producto que ya están en el carrito (todas sus tallas y colores)
  function unidadesDe(id, items = leer()) {
    return items
      .filter((i) => i.id === id)
      .reduce((suma, i) => suma + i.cantidad, 0);
  }

  /**
   * Agrega unidades sin pasar del inventario.
   * Con sesión decide el SERVIDOR (stock real de la talla en MySQL).
   */
  async function agregar({ id, talla, color, cantidad, inventario }) {
    if (modo === "servidor") {
      const r = await servidor("/carrito", {
        metodo: "POST",
        datos: { productoId: id, talla, color, cantidad },
      });
      if (!r.ok) return { agregadas: 0, guardado: true, error: r.mensaje || "No se pudo agregar al carrito." };
      return { agregadas: r.agregadas || 0, guardado: true, mensaje: r.mensaje };
    }

    const items = leerLocal();
    const existente = items.find(
      (i) => i.id === id && i.talla === talla && i.color === color,
    );
    const enCarrito = existente ? existente.cantidad : 0;
    const enOtrasLineas = unidadesDe(id, items) - enCarrito;
    const nuevaCantidad = Math.max(
      enCarrito,
      Math.min(enCarrito + cantidad, inventario - enOtrasLineas, CANTIDAD_MAXIMA_LINEA),
    );
    const agregadas = nuevaCantidad - enCarrito;

    if (agregadas > 0) {
      if (existente) {
        existente.cantidad = nuevaCantidad;
      } else {
        items.push({ id, talla, color, cantidad: nuevaCantidad });
      }
      return { agregadas, enCarrito: nuevaCantidad, guardado: guardar(items) };
    }
    return { agregadas: 0, enCarrito: nuevaCantidad, guardado: true };
  }

  // Máximo de unidades permitido para una línea (stock de la talla o inventario, y tope por compra)
  function maximoLinea(indice, items, inventario) {
    const linea = items[indice];
    if (linea.stockTalla !== undefined) {
      return Math.max(1, Math.min(linea.stockTalla, CANTIDAD_MAXIMA_LINEA));
    }
    const enOtrasLineas = unidadesDe(linea.id, items) - linea.cantidad;
    return Math.max(
      1,
      Math.min(inventario - enOtrasLineas, CANTIDAD_MAXIMA_LINEA),
    );
  }

  async function cambiarCantidad(indice, cantidad, inventario) {
    const nueva = Math.min(Math.max(Math.round(cantidad) || 1, 1), CANTIDAD_MAXIMA_LINEA);
    if (modo === "servidor") {
      const linea = cache[indice];
      if (!linea) return {};
      return servidor(`/carrito/${linea.lineaId}`, { metodo: "PATCH", datos: { cantidad: nueva } });
    }
    const items = leerLocal();
    if (!items[indice]) return {};
    items[indice].cantidad = Math.min(nueva, maximoLinea(indice, items, inventario));
    guardar(items);
    return { ok: true };
  }

  // Si ya existe una línea con la talla nueva (mismo producto y color), se unen
  async function cambiarTalla(indice, talla) {
    if (modo === "servidor") {
      const linea = cache[indice];
      if (!linea) return {};
      return servidor(`/carrito/${linea.lineaId}`, { metodo: "PATCH", datos: { talla } });
    }
    const items = leerLocal();
    const linea = items[indice];
    if (!linea || linea.talla === talla) return {};
    const otra = items.findIndex(
      (i, n) =>
        n !== indice &&
        i.id === linea.id &&
        i.color === linea.color &&
        i.talla === talla,
    );
    if (otra >= 0) {
      items[otra].cantidad = Math.min(
        items[otra].cantidad + linea.cantidad,
        CANTIDAD_MAXIMA_LINEA,
      );
      items.splice(indice, 1);
    } else {
      linea.talla = talla;
    }
    guardar(items);
    return { ok: true };
  }

  async function eliminar(indice) {
    if (modo === "servidor") {
      const linea = cache[indice];
      return linea ? servidor(`/carrito/${linea.lineaId}`, { metodo: "DELETE" }) : {};
    }
    const items = leerLocal();
    items.splice(indice, 1);
    guardar(items);
    return { ok: true };
  }

  async function vaciar() {
    if (modo === "servidor") return servidor("/carrito", { metodo: "DELETE" });
    guardar([]);
    return { ok: true };
  }

  // Después de crear el pedido el servidor ya vació el carrito: solo se limpia la copia
  function olvidar() {
    cache = [];
    if (typeof window.actualizarContadorCarrito === "function")
      window.actualizarContadorCarrito(modo === "servidor" ? 0 : undefined);
  }

  /**
   * Calcula todo lo que se muestra en el resumen.
   * Usa los precios ACTUALES del catálogo (nunca los guardados en el navegador).
   * ⚠ Es solo para mostrar: el total real del pedido lo calcula el servidor.
   */
  function calcularTotales(tipoEnvio = "estandar", items = leer()) {
    const lineas = items
      .map((item, indice) => {
        const producto = CATALOGO.find(
          (p) => p.id === item.id && p.estado === "activo",
        );
        if (!producto) return null; // Producto que ya no existe: se ignora
        const unitario = precioFinal(producto);
        return {
          indice,
          item,
          producto,
          unitario,
          subtotal: unitario * item.cantidad,
          descuento: (producto.precio - unitario) * item.cantidad,
        };
      })
      .filter(Boolean);

    const unidades = lineas.reduce((s, l) => s + l.item.cantidad, 0);
    const subtotalNormal = lineas.reduce(
      (s, l) => s + l.producto.precio * l.item.cantidad,
      0,
    );
    const descuentos = lineas.reduce((s, l) => s + l.descuento, 0);
    const subtotal = subtotalNormal - descuentos;

    const regla = ENVIOS[tipoEnvio] || ENVIOS.estandar;
    const envioGratis =
      regla.gratisDesde !== null && subtotal >= regla.gratisDesde;
    const envio = unidades === 0 || envioGratis ? 0 : regla.precio;

    return {
      lineas,
      unidades,
      subtotalNormal,
      descuentos,
      subtotal,
      envio,
      envioGratis,
      total: subtotal + envio,
    };
  }

  return {
    iniciar,
    recargar,
    leer,
    agregar,
    unidadesDe,
    cambiarCantidad,
    cambiarTalla,
    eliminar,
    vaciar,
    olvidar,
    calcularTotales,
    maximoLinea,
    get conSesion() {
      return modo === "servidor";
    },
  };
})();

/* =========================================================
   Página del carrito (pages/carrito.html)
   ========================================================= */
document.addEventListener("DOMContentLoaded", iniciarPaginaCarrito);

async function iniciarPaginaCarrito() {
  const lista = document.getElementById("lista-carrito");
  if (!lista) return; // No estamos en carrito.html

  // Carrito del servidor (con sesión) o del navegador, y precios actuales de la API
  try {
    await Carrito.iniciar();
    if (Carrito.leer().length > 0) await cargarCatalogo();
  } catch {
    document.getElementById("carrito-vacio").hidden = true;
    document.getElementById("carrito-contenido").hidden = false;
    mostrarErrorCarga(document.getElementById("carrito-contenido"), () => location.reload());
    return;
  }

  const raiz = document.body.dataset.raiz || "";
  const estado = document.getElementById("estado-carrito");
  const vacio = document.getElementById("carrito-vacio");
  const contenido = document.getElementById("carrito-contenido");

  function pintar(mensaje = "") {
    const t = Carrito.calcularTotales("estandar");
    const hayProductos = t.lineas.length > 0;

    vacio.hidden = hayProductos;
    contenido.hidden = !hayProductos;
    document.getElementById("titulo-carrito").textContent = hayProductos
      ? `Tu carrito (${t.unidades} ${t.unidades === 1 ? "producto" : "productos"})`
      : "Tu carrito";
    if (mensaje) estado.textContent = mensaje;
    if (!hayProductos) return;

    const items = Carrito.leer();
    lista.innerHTML = t.lineas
      .map(({ indice, item, producto, unitario, subtotal }) => {
        const nombre = escaparHTML(producto.nombre);
        const color = escaparHTML(NOMBRES.color[item.color] || item.color);
        const maximo = Carrito.maximoLinea(indice, items, producto.inventario);
        const tallas = producto.tallas
          .map(
            (talla) =>
              `<option value="${talla}" ${talla === item.talla ? "selected" : ""}>${talla}</option>`,
          )
          .join("");
        const anterior =
          unitario < producto.precio
            ? ` <del class="precio-anterior">${formatearPrecio(producto.precio)}</del>`
            : "";

        return `
        <li class="linea-carrito" data-indice="${indice}" data-inventario="${producto.inventario}">
          <a href="producto.html?id=${producto.id}" class="linea-imagen" tabindex="-1" aria-hidden="true">
            <img src="${raiz}assets/productos/${producto.imagen}.webp" alt="" width="800" height="800" loading="lazy" />
          </a>
          <div class="linea-datos">
            <h2 class="linea-nombre"><a href="producto.html?id=${producto.id}">${nombre}</a></h2>
            <p class="linea-detalle">
              <label>Talla
                <select class="cambiar-talla" id="talla-linea-${indice}" name="talla-linea-${indice}" aria-label="Talla de ${nombre}">${tallas}</select>
              </label>
              <span>· ${color}</span>
              <span>· ${formatearPrecio(unitario)} c/u${anterior}</span>
            </p>
            <div class="linea-acciones">
              <div class="selector-cantidad">
                <button type="button" class="restar" aria-label="Quitar una unidad de ${nombre}" ${item.cantidad <= 1 ? "disabled" : ""}>
                  <i class="bi bi-dash" aria-hidden="true"></i>
                </button>
                <span class="cantidad-linea" aria-label="Cantidad">${item.cantidad}</span>
                <button type="button" class="sumar" aria-label="Agregar una unidad de ${nombre}" ${item.cantidad >= maximo ? "disabled" : ""}>
                  <i class="bi bi-plus" aria-hidden="true"></i>
                </button>
              </div>
              <button type="button" class="btn-eliminar" aria-label="Eliminar ${nombre} del carrito">
                <i class="bi bi-trash3" aria-hidden="true"></i> Eliminar
              </button>
            </div>
          </div>
          <p class="linea-subtotal">${formatearPrecio(subtotal)}</p>
        </li>`;
      })
      .join("");

    pintarResumen(t);
  }

  function pintarResumen(t) {
    document.getElementById("res-unidades").textContent = t.unidades;
    document.getElementById("res-subtotal").textContent = formatearPrecio(
      t.subtotalNormal,
    );
    document.getElementById("res-descuentos").textContent =
      `−${formatearPrecio(t.descuentos)}`;
    document.getElementById("fila-descuentos").hidden = t.descuentos === 0;
    document.getElementById("res-envio").textContent =
      t.envio === 0 ? "Gratis" : formatearPrecio(t.envio);
    document
      .getElementById("res-envio")
      .classList.toggle("gratis", t.envio === 0);
    document.getElementById("res-total").textContent = formatearPrecio(t.total);

    const falta = ENVIOS.estandar.gratisDesde - t.subtotal;
    document.getElementById("aviso-envio").textContent =
      falta > 0
        ? `Te faltan ${formatearPrecio(falta)} para el envío gratis.`
        : "¡Tienes envío gratis!";
  }

  // Ejecuta un cambio (en el navegador o en el servidor) y redibuja.
  // Mientras responde el servidor, la lista no acepta más clics.
  async function cambiar(accion, mensajeExito) {
    lista.setAttribute("aria-busy", "true");
    lista.classList.add("ocupado");
    try {
      const r = (await accion()) || {};
      pintar(r.ok === false ? r.mensaje || "No se pudo hacer el cambio." : r.mensaje || mensajeExito);
    } catch {
      pintar("No pudimos conectar con el servidor. Intenta de nuevo.");
    } finally {
      lista.removeAttribute("aria-busy");
      lista.classList.remove("ocupado");
    }
  }

  // Un solo escuchador para todas las líneas (delegación de eventos)
  lista.addEventListener("click", (evento) => {
    const linea = evento.target.closest(".linea-carrito");
    if (!linea || lista.classList.contains("ocupado")) return;
    const indice = Number(linea.dataset.indice);
    const inventario = Number(linea.dataset.inventario);
    const cantidad = Number(linea.querySelector(".cantidad-linea").textContent);

    if (evento.target.closest(".sumar")) {
      cambiar(() => Carrito.cambiarCantidad(indice, cantidad + 1, inventario), "Cantidad actualizada.");
    } else if (evento.target.closest(".restar")) {
      cambiar(() => Carrito.cambiarCantidad(indice, cantidad - 1, inventario), "Cantidad actualizada.");
    } else if (evento.target.closest(".btn-eliminar")) {
      const nombre = linea.querySelector(".linea-nombre").textContent.trim();
      cambiar(() => Carrito.eliminar(indice), `${nombre} se eliminó del carrito.`);
    }
  });

  lista.addEventListener("change", (evento) => {
    if (!evento.target.matches(".cambiar-talla")) return;
    const indice = Number(
      evento.target.closest(".linea-carrito").dataset.indice,
    );
    const talla = Number(evento.target.value);
    cambiar(() => Carrito.cambiarTalla(indice, talla), `Talla cambiada a ${talla}.`);
  });

  // Vaciar: se confirma en una ventana (modal de Bootstrap)
  document.getElementById("confirmar-vaciar").addEventListener("click", () => {
    const modal = document.getElementById("modalVaciar");
    if (typeof bootstrap !== "undefined")
      bootstrap.Modal.getOrCreateInstance(modal).hide();
    cambiar(() => Carrito.vaciar(), "Se vació el carrito.");
  });

  // Si el carrito cambia en otra pestaña, se redibuja
  window.addEventListener("storage", (evento) => {
    if (evento.key === "uib-carrito") pintar();
  });

  pintar();
}
