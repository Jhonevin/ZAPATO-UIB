/* =========================================================
   ZAPATO UIB – Manejo central de errores
   Cualquier error de una ruta termina aquí (Express 5 también
   captura los errores de funciones async automáticamente).
   En producción nunca se muestran detalles internos.
   ========================================================= */
"use strict";

const config = require("../config/env");

// eslint-disable-next-line no-unused-vars
function manejoErrores(error, req, res, next) {
  // JSON mal escrito en el cuerpo de la petición
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ ok: false, mensaje: "El cuerpo de la petición no es un JSON válido." });
  }
  // Cuerpo demasiado grande
  if (error.type === "entity.too.large") {
    return res.status(413).json({ ok: false, mensaje: "La petición es demasiado grande." });
  }

  const estado = error.estado || error.status || 500;
  if (estado >= 500) console.error("✘ Error interno:", error);

  return res.status(estado).json({
    ok: false,
    mensaje: estado >= 500 ? "Ocurrió un error en el servidor. Intenta de nuevo." : error.message,
    ...(config.esProduccion || estado < 500 ? {} : { detalle: error.message }),
  });
}

module.exports = manejoErrores;
