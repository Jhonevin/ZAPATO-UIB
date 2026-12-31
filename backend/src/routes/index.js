/* =========================================================
   ZAPATO UIB – Rutas de la API (todas empiezan por /api)
   Cada módulo tiene su archivo. Próximos: publicar (Paso 26).
   ========================================================= */
"use strict";

const { Router } = require("express");

const router = Router();

router.get("/", (req, res) => {
  res.json({
    api: "ZAPATO UIB",
    version: "1.9.0",
    rutas: [
      "GET  /api/salud",
      "GET  /api/productos?genero=&categoria=&talla=&color=&oferta=&nuevo=&q=&orden=&pagina=&limite=",
      "GET  /api/productos/:id",
      "GET  /api/categorias",
      "GET  /api/imagenes/:archivo.webp   (fotos guardadas en MySQL)",
      "POST /api/contacto",
      "POST /api/auth/registro",
      "POST /api/auth/login",
      "POST /api/auth/logout",
      "GET  /api/auth/yo",
      "PATCH /api/auth/contrasena   (con sesión)",
      "GET  /api/carrito · POST /api/carrito · PATCH|DELETE /api/carrito/:id   (con sesión)",
      "POST /api/pedidos · GET /api/pedidos · GET /api/pedidos/:numero          (con sesión)",
      "GET  /api/admin/dashboard · /productos (+ /:id/imagenes) · /categorias · /pedidos · /clientes · /reportes · /auditoria   (solo administradores)",
    ],
  });
});

router.use("/salud", require("./salud.routes"));
router.use("/productos", require("./productos.routes"));
router.use("/categorias", require("./categorias.routes"));
router.use("/contacto", require("./contacto.routes"));
router.use("/auth", require("./auth.routes"));
router.use("/carrito", require("./carrito.routes"));
router.use("/pedidos", require("./pedidos.routes"));
router.use("/admin", require("./admin.routes"));

module.exports = router;
