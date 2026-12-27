/* =========================================================
   ZAPATO UIB – Límite de intentos (contra ataques de fuerza bruta)
   - Login: 5 intentos FALLIDOS cada 15 minutos por IP
     (los intentos correctos no cuentan)
   - Registro: 10 cuentas por hora por IP
   ========================================================= */
"use strict";

const { rateLimit } = require("express-rate-limit");

function limite({ minutos, maximo, mensaje, soloFallidos = false }) {
  return rateLimit({
    windowMs: minutos * 60 * 1000,
    limit: maximo,
    skipSuccessfulRequests: soloFallidos,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ ok: false, mensaje }),
  });
}

const limiteLogin = limite({
  minutos: 15,
  maximo: 5,
  soloFallidos: true,
  mensaje: "Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.",
});

const limiteRegistro = limite({
  minutos: 60,
  maximo: 10,
  mensaje: "Se crearon demasiadas cuentas desde esta conexión. Intenta más tarde.",
});

module.exports = { limiteLogin, limiteRegistro };
