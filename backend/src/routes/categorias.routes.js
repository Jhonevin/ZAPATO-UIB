"use strict";

const { Router } = require("express");
const { listarCategorias } = require("../controllers/categorias.controller");

const router = Router();

// GET /api/categorias
router.get("/", listarCategorias);

module.exports = router;
