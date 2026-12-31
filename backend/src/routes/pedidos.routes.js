/* =========================================================
   ZAPATO UIB – Rutas de pedidos (/api/pedidos/*) · requieren sesión
   ========================================================= */
"use strict";

const { Router } = require("express");
const { requiereSesion } = require("../middlewares/autenticacion");
const validar = require("../middlewares/validar");
const { reglasCrear, reglasNumero } = require("../validators/pedidos.validator");
const c = require("../controllers/pedidos.controller");

const { limitePedidos } = require("../middlewares/limites");

const router = Router();
router.use(requiereSesion);

router.post("/", limitePedidos, reglasCrear, validar, c.crearPedido);
router.get("/", c.misPedidos);
router.get("/:numero", reglasNumero, validar, c.verPedido);

module.exports = router;
