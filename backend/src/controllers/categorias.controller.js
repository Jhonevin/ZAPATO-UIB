/* =========================================================
   ZAPATO UIB – Controlador de categorías
   ========================================================= */
"use strict";

const CategoriaModelo = require("../models/categoria.model");

// GET /api/categorias
async function listarCategorias(req, res) {
  res.json({ ok: true, datos: await CategoriaModelo.listar() });
}

module.exports = { listarCategorias };
