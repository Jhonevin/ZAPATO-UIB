/* =========================================================
   ZAPATO UIB – Panel: Categorías
   La clave (slug) se crea una sola vez a partir del nombre y no
   cambia, porque la usan las direcciones y filtros de la tienda.
   ========================================================= */
"use strict";

const { pool } = require("../../config/db");
const { crearSlug } = require("./productos.model");

async function listar() {
  const [filas] = await pool.query(`
    SELECT c.id, c.nombre, c.slug, c.orden, c.activo,
           COUNT(p.id) AS productos, COALESCE(SUM(p.activo), 0) AS activos
    FROM categorias c LEFT JOIN productos p ON p.categoria_id = c.id
    GROUP BY c.id ORDER BY c.orden, c.id`);
  return filas.map((f) => ({ ...f, activo: Boolean(f.activo), productos: Number(f.productos), activos: Number(f.activos) }));
}

async function crear({ nombre, orden }) {
  const slug = crearSlug(nombre).slice(0, 40);
  try {
    const [r] = await pool.query("INSERT INTO categorias (nombre, slug, orden) VALUES (?, ?, ?)", [nombre, slug, orden]);
    return { id: r.insertId, slug };
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return null; // Ya existe esa categoría
    throw error;
  }
}

async function editar(id, { nombre, orden }) {
  const [r] = await pool.query("UPDATE categorias SET nombre = ?, orden = ? WHERE id = ?", [nombre, orden, id]);
  return r.affectedRows === 1;
}

async function cambiarEstado(id, activo) {
  const [r] = await pool.query("UPDATE categorias SET activo = ? WHERE id = ?", [activo, id]);
  if (r.affectedRows === 0) return null;
  const [[c]] = await pool.query("SELECT nombre FROM categorias WHERE id = ?", [id]);
  return c;
}

module.exports = { listar, crear, editar, cambiarEstado };
