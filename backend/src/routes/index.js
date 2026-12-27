/* =========================================================
   ZAPATO UIB – Rutas de la API (todas empiezan por /api)
   Cada módulo tiene su archivo. Próximos: carrito (Paso 17), pedidos (Paso 18)...
   ========================================================= */
"use strict";

const { Router } = require("express");

const router = Router();

router.get("/", (req, res) => {
  res.json({
    api: "ZAPATO UIB",
    version: "1.3.0",
    rutas: [
      "GET  /api/salud",
      "GET  /api/productos?genero=&categoria=&talla=&color=&oferta=&nuevo=&q=&orden=&pagina=&limite=",
      "GET  /api/productos/:id",
      "GET  /api/categorias",
      "POST /api/contacto",
      "POST /api/auth/registro",
      "POST /api/auth/login",
      "POST /api/auth/logout",
      "GET  /api/auth/yo",
      "GET  /api/admin/resumen   (solo administradores)",
    ],
  });
});

router.use("/salud", require("./salud.routes"));
router.use("/productos", require("./productos.routes"));
router.use("/categorias", require("./categorias.routes"));
router.use("/contacto", require("./contacto.routes"));
router.use("/auth", require("./auth.routes"));
router.use("/admin", require("./admin.routes"));

module.exports = router;
