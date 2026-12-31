/* =========================================================
   ZAPATO UIB – Seguridad extra de la API (Paso 23)
   A. bloquearRutasSensibles: archivos que jamás deben salir
   B. protegerOrigen: protección CSRF
   ---------------------------------------------------------
   CSRF = otra página intenta usar TU sesión para hacer cambios
   (comprar, borrar, cambiar la contraseña) sin que lo sepas.
   Tres capas:
   1. La cookie de sesión es SameSite=Lax (utils/sesion.js)
   2. Si la petición trae "Origin", debe ser el frontend permitido
   3. Toda petición que CAMBIA datos debe traer el encabezado
      X-Solicitud-UIB. Un formulario de otro sitio no puede ponerlo,
      y un fetch de otro sitio con ese encabezado es bloqueado por CORS.
   Las lecturas (GET) no cambian nada y no se revisan.
   ========================================================= */
"use strict";

const config = require("../config/env");

/* ---------- A. Rutas sensibles ----------
   La API no sirve archivos, pero si alguien pide /.env, /.git/config,
   un respaldo .sql o un .log, se responde 404 sin dar pistas
   (defensa extra por si algún día se agrega express.static). */
const RUTA_SENSIBLE = /(^|\/)\.(?!well-known\/)|\.(env|sql|bak|log|sqlite|pem|key)$|(^|\/)(node_modules|backups)(\/|$)/i;

function bloquearRutasSensibles(req, res, next) {
  let ruta = req.path;
  try {
    ruta = decodeURIComponent(ruta); // %2Eenv también cuenta
  } catch {
    return res.status(400).json({ ok: false, mensaje: "Dirección no válida." });
  }
  if (RUTA_SENSIBLE.test(ruta)) {
    return res.status(404).json({ ok: false, mensaje: "Ruta no encontrada." });
  }
  next();
}

/* ---------- B. CSRF ---------- */
const SEGUROS = new Set(["GET", "HEAD", "OPTIONS"]);
const ENCABEZADO = "x-solicitud-uib";

function protegerOrigen(req, res, next) {
  if (SEGUROS.has(req.method)) return next();

  const origen = req.get("origin");
  if (origen && !config.origenesPermitidos.includes(origen)) {
    return res.status(403).json({ ok: false, mensaje: "Origen no permitido." });
  }
  if (req.get(ENCABEZADO) !== "1") {
    return res.status(403).json({ ok: false, mensaje: "Solicitud no permitida." });
  }
  next();
}

module.exports = { bloquearRutasSensibles, protegerOrigen, ENCABEZADO };
