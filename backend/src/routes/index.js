/* =========================================================
   ZAPATO UIB – Rutas de la API (todas empiezan por /api)
   Cada módulo tiene su archivo: salud, contacto y, desde el
   Paso 13, productos, usuarios, carrito, pedidos...
   ========================================================= */
"use strict";

const { Router } = require("express");

const router = Router();

router.get("/", (req, res) => {
  res.json({
    api: "ZAPATO UIB",
    version: "1.0.0",
    rutas: ["GET /api/salud", "POST /api/contacto"],
  });
});

router.use("/salud", require("./salud.routes"));
router.use("/contacto", require("./contacto.routes"));

module.exports = router;
