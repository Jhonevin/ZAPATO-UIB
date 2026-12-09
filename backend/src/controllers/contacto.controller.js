/* =========================================================
   ZAPATO UIB – Controlador de contacto
   Por ahora solo confirma que los datos llegaron bien.
   Cuando exista la base de datos (Paso 12+) se guardarán
   los mensajes en MySQL.
   ========================================================= */
"use strict";

const { matchedData } = require("express-validator");

async function recibirMensaje(req, res) {
  // matchedData: SOLO los campos validados (ignora cualquier campo extra)
  const datos = matchedData(req, { locations: ["body"] });

  res.status(201).json({
    ok: true,
    mensaje: "Mensaje recibido. Te responderemos en menos de 24 horas hábiles.",
    datos,
  });
}

module.exports = { recibirMensaje };
