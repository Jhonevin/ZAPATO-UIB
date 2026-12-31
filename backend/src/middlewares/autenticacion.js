/* =========================================================
   ZAPATO UIB – Middlewares de sesión
   requiereSesion: la ruta solo funciona con sesión iniciada
   requiereAdmin:  además, el usuario debe ser administrador
   Uso (pasos siguientes):
     router.get("/mis-pedidos", requiereSesion, controlador)
     router.post("/productos", requiereSesion, requiereAdmin, controlador)
   ========================================================= */
"use strict";

const UsuarioModelo = require("../models/usuario.model");
const { leerSesion, cerrarSesion } = require("../utils/sesion");

// Busca al usuario de la cookie y lo deja en req.usuario (o null)
async function cargarUsuario(req, res) {
  const sesion = leerSesion(req);
  if (!sesion) return null;

  const usuario = await UsuarioModelo.buscarPorId(sesion.id);
  // Usuario borrado, desactivado o que cambió su contraseña: la cookie ya no sirve
  if (!usuario || !usuario.activo || usuario.sesion_version !== sesion.version) {
    cerrarSesion(res);
    return null;
  }
  return usuario;
}

async function requiereSesion(req, res, next) {
  req.usuario = await cargarUsuario(req, res);
  if (!req.usuario) {
    return res.status(401).json({ ok: false, mensaje: "Inicia sesión para continuar." });
  }
  next();
}

function requiereAdmin(req, res, next) {
  if (req.usuario?.rol !== "admin") {
    return res.status(403).json({ ok: false, mensaje: "No tienes permiso para esta acción." });
  }
  next();
}

module.exports = { cargarUsuario, requiereSesion, requiereAdmin };
