/* =========================================================
   ZAPATO UIB – Controlador de salud
   Responde si el servidor y la base de datos funcionan.
   Útil para pruebas y para monitorear la API en producción.
   ========================================================= */
"use strict";

const config = require("../config/env");
const SaludModelo = require("../models/salud.model");

async function obtenerSalud(req, res) {
  const db = await SaludModelo.estadoBaseDeDatos();

  // 200 si todo funciona · 503 (servicio no disponible) si MySQL falla
  res.status(db.conectada ? 200 : 503).json({
    estado: db.conectada ? "ok" : "con problemas",
    servidor: "activo",
    entorno: config.entorno,
    baseDeDatos: db.conectada ? "conectada" : "desconectada",
    ...(db.conectada ? { mysql: db.version } : { detalle: db.motivo }),
    fecha: new Date().toISOString(),
  });
}

module.exports = { obtenerSalud };
