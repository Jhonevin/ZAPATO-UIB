/* =========================================================
   ZAPATO UIB – Rutas de la API (todas empiezan por /api)
   Cada módulo tiene su archivo. Próximos: usuarios (Paso 14),
   carrito (Paso 17), pedidos (Paso 18)...
   ========================================================= */
"use strict";

const { Router } = require("express");

const router = Router();

router.get("/", (req, res) => {
  res.json({
    api: "ZAPATO UIB",
    version: "1.1.0",
    rutas: [
      "GET  /api/salud",
      "GET  /api/productos?genero=&categoria=&talla=&color=&oferta=&nuevo=&q=&orden=&pagina=&limite=",
      "GET  /api/productos/:id",
      "GET  /api/categorias",
      "POST /api/contacto",
    ],
  });
});

router.use("/salud", require("./salud.routes"));
router.use("/productos", require("./productos.routes"));
router.use("/categorias", require("./categorias.routes"));
router.use("/contacto", require("./contacto.routes"));

module.exports = router;
