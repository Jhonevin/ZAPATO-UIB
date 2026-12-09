"use strict";

const { Router } = require("express");
const { reglasListado, reglasId } = require("../validators/productos.validator");
const validar = require("../middlewares/validar");
const { listarProductos, obtenerProducto } = require("../controllers/productos.controller");

const router = Router();

// GET /api/productos?genero=mujer&oferta=1&orden=precio-asc&pagina=1&limite=6
router.get("/", reglasListado, validar, listarProductos);

// GET /api/productos/7
router.get("/:id", reglasId, validar, obtenerProducto);

module.exports = router;
