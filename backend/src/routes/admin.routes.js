/* =========================================================
   ZAPATO UIB – Rutas de administración (/api/admin/*)
   TODAS pasan primero por:
     requiereSesion → sin sesión: 401
     requiereAdmin  → con sesión pero rol cliente: 403
   ========================================================= */
"use strict";

const { Router } = require("express");
const { requiereSesion, requiereAdmin } = require("../middlewares/autenticacion");
const validar = require("../middlewares/validar");
const v = require("../validators/admin.validator");
const c = require("../controllers/admin.controller");
const { subirImagenes } = require("../middlewares/subida");
const { limiteSubida } = require("../middlewares/limites");

const router = Router();

router.use(requiereSesion, requiereAdmin);

// Dashboard
router.get("/resumen", c.obtenerResumen);
router.get("/dashboard", c.obtenerDashboard);

// Productos e inventario
router.get("/productos", v.reglasListarProductos, validar, c.listarProductos);
router.get("/productos/opciones", c.opcionesProducto);
router.get("/productos/:id", v.id(), validar, c.verProducto);
router.post("/productos", v.reglasCrearProducto, validar, c.guardarProducto);
router.put("/productos/:id", v.id(), v.reglasEditarProducto, validar, c.guardarProducto);
router.patch("/productos/:id/estado", v.id(), v.estadoActivo, validar, c.estadoProducto);

// Fotos de un producto (Paso 21): subir (multipart), ordenar y eliminar
router.get("/productos/:id/imagenes", v.id(), validar, c.listarFotos);
router.post("/productos/:id/imagenes", limiteSubida, v.id(), validar, subirImagenes, c.subirFotos);
router.put("/productos/:id/imagenes/orden", v.id(), v.reglasOrdenFotos, validar, c.ordenarFotos);
router.delete("/productos/:id/imagenes/:imagenId", v.id(), v.id("imagenId"), validar, c.eliminarFoto);

// Categorías
router.get("/categorias", c.listarCategorias);
router.post("/categorias", v.reglasCategoria, validar, c.crearCategoria);
router.put("/categorias/:id", v.id(), v.reglasCategoria, validar, c.editarCategoria);
router.patch("/categorias/:id/estado", v.id(), v.estadoActivo, validar, c.estadoCategoria);

// Pedidos
router.get("/pedidos", v.reglasListarPedidos, validar, c.listarPedidos);
router.get("/pedidos/:numero", v.numero, validar, c.verPedido);
router.patch("/pedidos/:numero/estado", v.reglasEstadoPedido, validar, c.estadoPedido);

// Clientes
router.get("/clientes", v.reglasListarClientes, validar, c.listarClientes);
router.get("/clientes/:id", v.id(), validar, c.verCliente);
router.patch("/clientes/:id/estado", v.id(), v.estadoActivo, validar, c.estadoCliente);

// Reportes (Paso 22)
router.get("/reportes", v.reglasReportes, validar, c.verReportes);

// Auditoría (solo lectura)
router.get("/auditoria", v.reglasListarAuditoria, validar, c.listarAuditoria);

module.exports = router;
