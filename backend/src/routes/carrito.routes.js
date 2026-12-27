/* =========================================================
   ZAPATO UIB – Rutas del carrito (/api/carrito/*)
   Todas requieren sesión: sin sesión → 401.
   ========================================================= */
"use strict";

const { Router } = require("express");
const { requiereSesion } = require("../middlewares/autenticacion");
const validar = require("../middlewares/validar");
const { reglasAgregar, reglasLinea, reglasCambiar, reglasFusionar } = require("../validators/carrito.validator");
const c = require("../controllers/carrito.controller");

const router = Router();
router.use(requiereSesion);

router.get("/", c.verCarrito);
router.post("/", reglasAgregar, validar, c.agregar);
router.post("/fusionar", reglasFusionar, validar, c.fusionar);
router.patch("/:id", reglasCambiar, validar, c.cambiar);
router.delete("/:id", reglasLinea, validar, c.eliminar);
router.delete("/", c.vaciar);

module.exports = router;
