/* =========================================================
   ZAPATO UIB – Modelo del panel de administración
   Cifras generales de la tienda en UNA sola consulta.
   ========================================================= */
"use strict";

const { pool } = require("../config/db");

async function resumen() {
  const [[fila]] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM productos WHERE activo = 1)                                   AS productos_activos,
      (SELECT COUNT(*) FROM productos p WHERE p.activo = 1 AND NOT EXISTS
         (SELECT 1 FROM producto_tallas t WHERE t.producto_id = p.id AND t.stock > 0))    AS productos_agotados,
      (SELECT COUNT(*) FROM productos p WHERE p.activo = 1 AND
         (SELECT COALESCE(SUM(t.stock), 0) FROM producto_tallas t WHERE t.producto_id = p.id) BETWEEN 1 AND 5)
                                                                                          AS productos_stock_bajo,
      (SELECT COUNT(*) FROM usuarios WHERE rol = 'cliente')                               AS clientes,
      (SELECT COUNT(*) FROM usuarios WHERE rol = 'admin')                                 AS administradores,
      (SELECT COUNT(*) FROM pedidos)                                                      AS pedidos,
      (SELECT COUNT(*) FROM pedidos WHERE estado = 'pendiente')                           AS pedidos_pendientes,
      (SELECT COALESCE(SUM(total), 0) FROM pedidos WHERE estado <> 'cancelado')          AS ventas_total,
      (SELECT COUNT(*) FROM mensajes_contacto)                                            AS mensajes,
      (SELECT COUNT(*) FROM mensajes_contacto WHERE leido = 0)                            AS mensajes_sin_leer`);

  // MySQL devuelve algunos totales como texto: todo a número
  return Object.fromEntries(Object.entries(fila).map(([clave, valor]) => [clave, Number(valor)]));
}

module.exports = { resumen };
