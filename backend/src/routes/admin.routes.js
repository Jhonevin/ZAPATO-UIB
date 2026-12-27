/* =========================================================
   ZAPATO UIB – Rutas de administración (/api/admin/*)
   TODAS pasan primero por:
     requiereSesion → sin sesión: 401
     requiereAdmin  → con sesión pero rol cliente: 403
   Los módulos del Paso 20 (productos, pedidos, usuarios...)
   se agregan en este mismo archivo y quedan protegidos solos.
   ========================================================= */
"use strict";

const { Router } = require("express");
const { requiereSesion, requiereAdmin } = require("../middlewares/autenticacion");
const { obtenerResumen } = require("../controllers/admin.controller");

const router = Router();

router.use(requiereSesion, requiereAdmin);

router.get("/resumen", obtenerResumen);

module.exports = router;
