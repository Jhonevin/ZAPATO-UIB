/* =========================================================
   ZAPATO UIB – Controlador de contacto
   Desde el Paso 13 guarda cada mensaje en la tabla
   mensajes_contacto de MySQL.
   ========================================================= */
"use strict";

const { matchedData } = require("express-validator");
const ContactoModelo = require("../models/contacto.model");

// POST /api/contacto
async function recibirMensaje(req, res) {
  // matchedData: SOLO los campos validados (ignora cualquier campo extra)
  const datos = matchedData(req, { locations: ["body"] });
  const id = await ContactoModelo.guardar(datos);

  res.status(201).json({
    ok: true,
    mensaje: "Mensaje recibido. Te responderemos pronto.",
    id,
  });
}

module.exports = { recibirMensaje };
