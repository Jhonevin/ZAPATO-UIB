/* =========================================================
   ZAPATO UIB – Modelo del carrito (tabla carrito_items)
   Cada usuario tiene su carrito en MySQL: lo ve igual en el
   celular y en el PC. El stock de cada talla se revisa SIEMPRE
   aquí, en el servidor (el navegador no decide nada).
   ========================================================= */
"use strict";

const { pool } = require("../config/db");
const { CANTIDAD_MAXIMA_LINEA } = require("../config/tienda");

// Carrito del usuario con precios y stock ACTUALES (solo productos activos)
async function listar(usuarioId, conexion = pool) {
  const [filas] = await conexion.query(
    `SELECT ci.id, ci.producto_id, ci.talla, ci.color, ci.cantidad,
            p.nombre, p.referencia, p.precio, p.precio_oferta,
            COALESCE(t.stock, 0) AS stock_talla
     FROM carrito_items ci
     JOIN productos p ON p.id = ci.producto_id AND p.activo = 1
     LEFT JOIN producto_tallas t ON t.producto_id = ci.producto_id AND t.talla = ci.talla
     WHERE ci.usuario_id = ?
     ORDER BY ci.id`,
    [usuarioId],
  );
  return filas;
}

// Stock de una talla y si el color existe para ese producto activo
async function disponibilidad(productoId, talla, color) {
  const [[fila]] = await pool.query(
    `SELECT p.id,
            (SELECT t.stock FROM producto_tallas t WHERE t.producto_id = p.id AND t.talla = ?) AS stock,
            EXISTS (SELECT 1 FROM producto_colores c WHERE c.producto_id = p.id AND c.color = ?) AS color_valido
     FROM productos p WHERE p.id = ? AND p.activo = 1`,
    [talla, color, productoId],
  );
  if (!fila) return { existe: false };
  return { existe: true, stock: fila.stock === null ? null : Number(fila.stock), colorValido: Boolean(fila.color_valido) };
}

async function cantidadEnLinea(usuarioId, productoId, talla, color) {
  const [[fila]] = await pool.query(
    "SELECT id, cantidad FROM carrito_items WHERE usuario_id = ? AND producto_id = ? AND talla = ? AND color = ?",
    [usuarioId, productoId, talla, color],
  );
  return fila || null;
}

/**
 * Agrega unidades sin pasar del stock de la talla ni del tope por línea.
 * Devuelve cuántas se agregaron de verdad (0 si ya no hay más disponibles).
 */
async function agregar(usuarioId, { productoId, talla, color, cantidad }) {
  const d = await disponibilidad(productoId, talla, color);
  if (!d.existe) return { error: 404, mensaje: "El producto no existe o ya no está disponible." };
  if (d.stock === null) return { error: 400, mensaje: `El producto no tiene la talla ${talla}.` };
  if (!d.colorValido) return { error: 400, mensaje: "Ese color no está disponible para este producto." };
  if (d.stock <= 0) return { error: 409, mensaje: `La talla ${talla} está agotada.` };

  const linea = await cantidadEnLinea(usuarioId, productoId, talla, color);
  const actual = linea ? linea.cantidad : 0;
  const nueva = Math.min(actual + cantidad, d.stock, CANTIDAD_MAXIMA_LINEA);
  const agregadas = nueva - actual;

  if (agregadas <= 0) return { agregadas: 0, stock: d.stock };

  await pool.query(
    `INSERT INTO carrito_items (usuario_id, producto_id, talla, color, cantidad)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE cantidad = ?`,
    [usuarioId, productoId, talla, color, nueva, nueva],
  );
  return { agregadas, stock: d.stock };
}

async function buscarLinea(usuarioId, lineaId) {
  const [[fila]] = await pool.query("SELECT * FROM carrito_items WHERE id = ? AND usuario_id = ?", [lineaId, usuarioId]);
  return fila || null;
}

// Cambia la cantidad de una línea (entre 1 y el stock de su talla)
async function cambiarCantidad(usuarioId, lineaId, cantidad) {
  const linea = await buscarLinea(usuarioId, lineaId);
  if (!linea) return { error: 404, mensaje: "Esa línea ya no está en tu carrito." };

  const d = await disponibilidad(linea.producto_id, linea.talla, linea.color);
  const stock = d.stock ?? 0;
  if (stock <= 0) return { error: 409, mensaje: `La talla ${linea.talla} se agotó. Cámbiala o elimina el producto.` };

  const nueva = Math.max(1, Math.min(cantidad, stock, CANTIDAD_MAXIMA_LINEA));
  await pool.query("UPDATE carrito_items SET cantidad = ? WHERE id = ?", [nueva, lineaId]);
  return { cantidad: nueva, limitado: nueva < cantidad };
}

// Cambia la talla; si ya existe esa talla (mismo producto y color) se unen
async function cambiarTalla(usuarioId, lineaId, talla) {
  const linea = await buscarLinea(usuarioId, lineaId);
  if (!linea) return { error: 404, mensaje: "Esa línea ya no está en tu carrito." };
  if (linea.talla === talla) return {};

  const d = await disponibilidad(linea.producto_id, talla, linea.color);
  if (d.stock === null) return { error: 400, mensaje: `El producto no tiene la talla ${talla}.` };
  if (d.stock <= 0) return { error: 409, mensaje: `La talla ${talla} está agotada.` };

  const otra = await cantidadEnLinea(usuarioId, linea.producto_id, talla, linea.color);
  if (otra) {
    const unidas = Math.min(otra.cantidad + linea.cantidad, d.stock, CANTIDAD_MAXIMA_LINEA);
    await pool.query("UPDATE carrito_items SET cantidad = ? WHERE id = ?", [unidas, otra.id]);
    await pool.query("DELETE FROM carrito_items WHERE id = ?", [lineaId]);
  } else {
    const cantidad = Math.min(linea.cantidad, d.stock);
    await pool.query("UPDATE carrito_items SET talla = ?, cantidad = ? WHERE id = ?", [talla, cantidad, lineaId]);
  }
  return {};
}

async function eliminar(usuarioId, lineaId) {
  const [r] = await pool.query("DELETE FROM carrito_items WHERE id = ? AND usuario_id = ?", [lineaId, usuarioId]);
  return r.affectedRows > 0;
}

async function vaciar(usuarioId, conexion = pool) {
  await conexion.query("DELETE FROM carrito_items WHERE usuario_id = ?", [usuarioId]);
}

module.exports = { listar, agregar, cambiarCantidad, cambiarTalla, eliminar, vaciar };
