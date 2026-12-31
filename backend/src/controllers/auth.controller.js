/* =========================================================
   ZAPATO UIB – Controlador de autenticación
   registro · login · logout · yo (¿quién tiene la sesión?)
   · cambiar contraseña (Paso 23)
   ========================================================= */
"use strict";

const bcrypt = require("bcryptjs");
const { matchedData } = require("express-validator");
const UsuarioModelo = require("../models/usuario.model");
const { cargarUsuario } = require("../middlewares/autenticacion");
const { iniciarSesion, cerrarSesion, usuarioPublico } = require("../utils/sesion");

// Costo de bcrypt: 12 ≈ 0,25 s por contraseña (lento a propósito para los atacantes)
const COSTO_BCRYPT = 12;

// Hash de relleno: si el correo no existe se compara igual, así la respuesta
// tarda lo mismo y no revela qué correos están registrados
const HASH_RELLENO = bcrypt.hashSync("relleno-zapato-uib", COSTO_BCRYPT);

const ERROR_LOGIN = "Correo o contraseña incorrectos.";

// POST /api/auth/registro
async function registrar(req, res) {
  const { nombre, correo, contrasena } = matchedData(req, { locations: ["body"] });

  if (await UsuarioModelo.buscarPorCorreo(correo)) {
    return res.status(409).json({
      ok: false,
      mensaje: "Ya existe una cuenta con ese correo.",
      errores: [{ campo: "correo", mensaje: "Ya existe una cuenta con ese correo. Inicia sesión." }],
    });
  }

  const contrasenaHash = await bcrypt.hash(contrasena, COSTO_BCRYPT);

  let usuario;
  try {
    usuario = await UsuarioModelo.crear({ nombre, correo, contrasenaHash });
  } catch (error) {
    // Dos registros al mismo tiempo con el mismo correo
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ ok: false, mensaje: "Ya existe una cuenta con ese correo." });
    }
    throw error;
  }

  iniciarSesion(res, usuario);
  res.status(201).json({ ok: true, mensaje: "Cuenta creada. ¡Bienvenido!", usuario: usuarioPublico(usuario) });
}

// POST /api/auth/login
async function ingresar(req, res) {
  const { correo, contrasena } = matchedData(req, { locations: ["body"] });

  const usuario = await UsuarioModelo.buscarPorCorreo(correo);
  const coincide = await bcrypt.compare(contrasena, usuario?.contrasena_hash ?? HASH_RELLENO);

  // Mismo mensaje para correo inexistente, contraseña mala o cuenta desactivada
  if (!usuario || !coincide || !usuario.activo) {
    return res.status(401).json({ ok: false, mensaje: ERROR_LOGIN });
  }

  iniciarSesion(res, usuario);
  res.json({ ok: true, mensaje: `Hola, ${usuario.nombre.split(" ")[0]}.`, usuario: usuarioPublico(usuario) });
}

// POST /api/auth/logout
function salir(req, res) {
  cerrarSesion(res);
  res.json({ ok: true, mensaje: "Sesión cerrada." });
}

// GET /api/auth/yo → usuario conectado, o null si no hay sesión
// (responde 200 en ambos casos para no llenar la consola de errores 401)
async function quienSoy(req, res) {
  const usuario = await cargarUsuario(req, res);
  res.json({ ok: true, usuario: usuario ? usuarioPublico(usuario) : null });
}

// PATCH /api/auth/contrasena (con sesión)
// Pide la contraseña actual: si alguien deja la sesión abierta en otro
// computador, no puede cambiarla sin saberla.
async function cambiarContrasena(req, res) {
  const { actual, nueva } = matchedData(req, { locations: ["body"] });

  const hash = await UsuarioModelo.hashPorId(req.usuario.id);
  if (!hash || !(await bcrypt.compare(actual, hash))) {
    return res.status(400).json({
      ok: false,
      mensaje: "La contraseña actual no es correcta.",
      errores: [{ campo: "actual", mensaje: "La contraseña actual no es correcta." }],
    });
  }

  const usuario = await UsuarioModelo.cambiarContrasena(req.usuario.id, await bcrypt.hash(nueva, COSTO_BCRYPT));
  // Nueva cookie con la nueva versión: esta sesión sigue; las demás se cierran
  iniciarSesion(res, usuario);
  res.json({ ok: true, mensaje: "Contraseña actualizada. Cerramos tu sesión en los otros dispositivos." });
}

module.exports = { registrar, ingresar, salir, quienSoy, cambiarContrasena };
