/* =========================================================
   ZAPATO UIB – Carrito de compras (guardado en el navegador)
   Cada línea del carrito: { id, talla, color, cantidad }
   El mismo zapato en otra talla o color es una línea distinta.
   - Objeto Carrito: leer, agregar, cambiar cantidad/talla, eliminar,
     vaciar y calcular totales (lo usan producto.js y checkout.js)
   - Página pages/carrito.html: se dibuja con iniciarPaginaCarrito()
   Los precios e inventario vienen de la API (MySQL): calcularTotales usa
   CATALOGO, que se llena con cargarCatalogo() (js/catalogo.js).
   ⚠ En el Paso 17 el carrito se guardará en el servidor (MySQL).
   ========================================================= */
"use strict";

/* ---------- Reglas de envío (valores de prueba: cambiarlos aquí) ---------- */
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

  function leer() {
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE));
      return Array.isArray(datos) ? datos : [];
    } catch {
      return [];
    }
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

  // Unidades de un producto que ya están en el carrito (todas sus tallas y colores)
  function unidadesDe(id, items = leer()) {
    return items
      .filter((i) => i.id === id)
      .reduce((suma, i) => suma + i.cantidad, 0);
  }

  /**
   * Agrega unidades sin pasar del inventario del producto
   * (sumando todas sus tallas y colores ya guardados).
   */
  function agregar({ id, talla, color, cantidad, inventario }) {
    const items = leer();
    const existente = items.find(
      (i) => i.id === id && i.talla === talla && i.color === color,
    );
    const enCarrito = existente ? existente.cantidad : 0;
    const enOtrasLineas = unidadesDe(id, items) - enCarrito;
    const nuevaCantidad = Math.max(
      enCarrito,
      Math.min(enCarrito + cantidad, inventario - enOtrasLineas),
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

  // Máximo de unidades permitido para una línea (inventario y tope por compra)
  function maximoLinea(indice, items, inventario) {
    const linea = items[indice];
    const enOtrasLineas = unidadesDe(linea.id, items) - linea.cantidad;
    return Math.max(
      1,
      Math.min(inventario - enOtrasLineas, CANTIDAD_MAXIMA_LINEA),
    );
  }

  function cambiarCantidad(indice, cantidad, inventario) {
    const items = leer();
    if (!items[indice]) return;
    const maximo = maximoLinea(indice, items, inventario);
    items[indice].cantidad = Math.min(
      Math.max(Math.round(cantidad) || 1, 1),
      maximo,
    );
    guardar(items);
  }

  // Si ya existe una línea con la talla nueva (mismo producto y color), se unen
  function cambiarTalla(indice, talla) {
    const items = leer();
    const linea = items[indice];
    if (!linea || linea.talla === talla) return;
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
  }

  function eliminar(indice) {
    const items = leer();
    items.splice(indice, 1);
    guardar(items);
  }

  function vaciar() {
    guardar([]);
  }

  /**
   * Calcula todo lo que se muestra en el resumen.
   * Usa los precios ACTUALES del catálogo (nunca los guardados en el navegador).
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
    leer,
    agregar,
    unidadesDe,
    cambiarCantidad,
    cambiarTalla,
    eliminar,
    vaciar,
    calcularTotales,
    maximoLinea,
  };
})();

/* =========================================================
   Página del carrito (pages/carrito.html)
   ========================================================= */
document.addEventListener("DOMContentLoaded", iniciarPaginaCarrito);

async function iniciarPaginaCarrito() {
  const lista = document.getElementById("lista-carrito");
  if (!lista) return; // No estamos en carrito.html

  // Precios e inventario actuales desde la API (solo si hay algo en el carrito)
  if (Carrito.leer().length > 0) {
    try {
      await cargarCatalogo();
    } catch {
      document.getElementById("carrito-vacio").hidden = true;
      document.getElementById("carrito-contenido").hidden = false;
      mostrarErrorCarga(document.getElementById("carrito-contenido"), () => location.reload());
      return;
    }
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

  // Un solo escuchador para todas las líneas (delegación de eventos)
  lista.addEventListener("click", (evento) => {
    const linea = evento.target.closest(".linea-carrito");
    if (!linea) return;
    const indice = Number(linea.dataset.indice);
    const inventario = Number(linea.dataset.inventario);
    const cantidad = Number(linea.querySelector(".cantidad-linea").textContent);

    if (evento.target.closest(".sumar")) {
      Carrito.cambiarCantidad(indice, cantidad + 1, inventario);
      pintar("Cantidad actualizada.");
    } else if (evento.target.closest(".restar")) {
      Carrito.cambiarCantidad(indice, cantidad - 1, inventario);
      pintar("Cantidad actualizada.");
    } else if (evento.target.closest(".btn-eliminar")) {
      const nombre = linea.querySelector(".linea-nombre").textContent.trim();
      Carrito.eliminar(indice);
      pintar(`${nombre} se eliminó del carrito.`);
    }
  });

  lista.addEventListener("change", (evento) => {
    if (!evento.target.matches(".cambiar-talla")) return;
    const indice = Number(
      evento.target.closest(".linea-carrito").dataset.indice,
    );
    Carrito.cambiarTalla(indice, Number(evento.target.value));
    pintar(`Talla cambiada a ${evento.target.value}.`);
  });

  // Vaciar: se confirma en una ventana (modal de Bootstrap)
  document.getElementById("confirmar-vaciar").addEventListener("click", () => {
    Carrito.vaciar();
    const modal = document.getElementById("modalVaciar");
    if (typeof bootstrap !== "undefined")
      bootstrap.Modal.getOrCreateInstance(modal).hide();
    pintar("Se vació el carrito.");
  });

  // Si el carrito cambia en otra pestaña, se redibuja
  window.addEventListener("storage", (evento) => {
    if (evento.key === "uib-carrito") pintar();
  });

  pintar();
}
