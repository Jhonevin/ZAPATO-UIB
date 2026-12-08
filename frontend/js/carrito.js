/* =========================================================
   ZAPATO UIB – Carrito de compras (guardado en el navegador)
   Cada línea del carrito: { id, talla, color, cantidad }
   El mismo zapato en otra talla o color es una línea distinta.
   ⚠ Base para el Paso 10 (página del carrito y checkout).
     En el Paso 17 el carrito se guardará en el servidor.
   ========================================================= */
"use strict";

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
    try {
      localStorage.setItem(CLAVE, JSON.stringify(items));
      return true;
    } catch {
      return false; // Navegación privada o almacenamiento lleno
    }
  }

  /**
   * Agrega unidades sin pasar del inventario del producto
   * (sumando todas sus tallas y colores ya guardados).
   * Devuelve cuántas se agregaron y cuántas hay en esa línea.
   */
  function agregar({ id, talla, color, cantidad, inventario }) {
    const items = leer();
    const existente = items.find((i) => i.id === id && i.talla === talla && i.color === color);
    const enCarrito = existente ? existente.cantidad : 0;
    const enOtrasLineas = unidadesDe(id) - enCarrito;
    const nuevaCantidad = Math.max(enCarrito, Math.min(enCarrito + cantidad, inventario - enOtrasLineas));
    const agregadas = nuevaCantidad - enCarrito;

    if (agregadas > 0) {
      if (existente) {
        existente.cantidad = nuevaCantidad;
      } else {
        items.push({ id, talla, color, cantidad: nuevaCantidad });
      }
    }

    const guardado = agregadas > 0 ? guardar(items) : true;
    if (typeof window.actualizarContadorCarrito === "function") window.actualizarContadorCarrito();

    return { agregadas, enCarrito: nuevaCantidad, guardado };
  }

  // Unidades de un producto que ya están en el carrito (todas sus tallas y colores)
  function unidadesDe(id) {
    return leer()
      .filter((i) => i.id === id)
      .reduce((suma, i) => suma + i.cantidad, 0);
  }

  return { leer, agregar, unidadesDe };
})();
