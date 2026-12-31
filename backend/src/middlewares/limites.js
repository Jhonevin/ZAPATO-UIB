/* =========================================================
   ZAPATO UIB – Límite de intentos (contra ataques de fuerza bruta)
   - Login: 5 intentos FALLIDOS cada 15 minutos por IP
     (los intentos correctos no cuentan)
   - Registro: 10 cuentas por hora por IP
   Paso 23:
   - General: 300 peticiones cada 15 minutos por IP a toda la API
   - Contacto: 5 mensajes por hora · Pedidos: 15 por hora
   - Cambio de contraseña: 5 intentos fallidos cada 15 minutos
   - Fotos del panel: 60 subidas por hora
   ========================================================= */
"use strict";

const { rateLimit, ipKeyGenerator } = require("express-rate-limit");

// Paso 25: IP real del visitante (detrás del proxy de Netlify la pone
// middlewares/seguridad.js → verificarProxy). ipKeyGenerator agrupa las
// direcciones IPv6 por red para que no se pueda esquivar el límite.
const clave = (req) => ipKeyGenerator(req.ipCliente || req.ip);

function limite({ minutos, maximo, mensaje, soloFallidos = false }) {
  return rateLimit({
    windowMs: minutos * 60 * 1000,
    limit: maximo,
    skipSuccessfulRequests: soloFallidos,
    keyGenerator: clave,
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

const limiteGeneral = limite({
  minutos: 15,
  maximo: 300,
  mensaje: "Demasiadas peticiones desde esta conexión. Espera unos minutos.",
});

const limiteContacto = limite({
  minutos: 60,
  maximo: 5,
  mensaje: "Ya enviaste varios mensajes. Intenta de nuevo en una hora.",
});

const limitePedidos = limite({
  minutos: 60,
  maximo: 15,
  mensaje: "Demasiados pedidos seguidos. Intenta más tarde.",
});

const limiteContrasena = limite({
  minutos: 15,
  maximo: 5,
  soloFallidos: true,
  mensaje: "Demasiados intentos. Espera 15 minutos para cambiar la contraseña.",
});

const limiteSubida = limite({
  minutos: 60,
  maximo: 60,
  mensaje: "Subiste demasiadas fotos seguidas. Intenta en un rato.",
});

module.exports = { limiteLogin, limiteRegistro, limiteGeneral, limiteContacto, limitePedidos, limiteContrasena, limiteSubida };
