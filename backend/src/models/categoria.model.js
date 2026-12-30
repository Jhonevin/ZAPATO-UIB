/* =========================================================
   ZAPATO UIB – Modelo de categorías
   ========================================================= */
"use strict";

const { pool } = require("../config/db");

// Cada categoría ACTIVA con cuántos productos activos tiene (en el orden del panel)
async function listar() {
  const [filas] = await pool.query(`
    SELECT c.id, c.nombre, c.slug, COUNT(p.id) AS total
    FROM categorias c
    LEFT JOIN productos p ON p.categoria_id = c.id AND p.activo = 1
    WHERE c.activo = 1
    GROUP BY c.id, c.nombre, c.slug
    ORDER BY c.orden, c.id`);
  return filas.map((f) => ({ ...f, total: Number(f.total) }));
}

module.exports = { listar };
