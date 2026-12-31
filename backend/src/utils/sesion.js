/* =========================================================
   ZAPATO UIB – Crear, leer y borrar la cookie de sesión
   La sesión es un token JWT firmado con JWT_SECRETO y
   guardado en una cookie:
   - httpOnly: JavaScript del navegador NO puede leerla (XSS)
   - sameSite "lax": otros sitios no pueden usarla (CSRF)
   - secure en producción: solo viaja por HTTPS
   - v (Paso 23): versión de sesión; al cambiar la contraseña sube
     y los tokens viejos (otros dispositivos) dejan de servir
   ========================================================= */
"use strict";

const jwt = require("jsonwebtoken");
const config = require("../config/env");

const { secreto, duracionHoras, cookie } = config.sesion;
const DURACION_MS = duracionHoras * 60 * 60 * 1000;

const opcionesCookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: config.esProduccion,
  path: "/",
};

function iniciarSesion(res, usuario) {
  const token = jwt.sign({ rol: usuario.rol, v: usuario.sesion_version ?? 0 }, secreto, {
    subject: String(usuario.id),
    expiresIn: `${duracionHoras}h`,
    algorithm: "HS256",
  });
  res.cookie(cookie, token, { ...opcionesCookie, maxAge: DURACION_MS });
}

function cerrarSesion(res) {
  res.clearCookie(cookie, opcionesCookie);
}

// Devuelve { id, version } si el token es válido; si no, null
function leerSesion(req) {
  const token = req.cookies?.[cookie];
  if (!token) return null;
  try {
    const datos = jwt.verify(token, secreto, { algorithms: ["HS256"] });
    const id = Number(datos.sub);
    if (!Number.isInteger(id) || id <= 0) return null;
    return { id, version: Number(datos.v) || 0 };
  } catch {
    return null; // Vencido, alterado o firmado con otra clave
  }
}

// Datos del usuario que SÍ se pueden enviar al navegador
function usuarioPublico(usuario) {
  return { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol };
}

module.exports = { iniciarSesion, cerrarSesion, leerSesion, usuarioPublico };
