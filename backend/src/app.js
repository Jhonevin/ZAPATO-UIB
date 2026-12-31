/* =========================================================
   ZAPATO UIB – Configuración de Express
   Orden de los middlewares (importa):
   seguridad → proxy → CORS → registro → fotos → JSON y cookies → límites y CSRF → rutas → 404 → errores
   ========================================================= */
"use strict";

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const config = require("./config/env");
const rutas = require("./routes");
const noEncontrado = require("./middlewares/noEncontrado");
const manejoErrores = require("./middlewares/manejoErrores");
const { bloquearRutasSensibles, protegerOrigen, verificarProxy } = require("./middlewares/seguridad");
const { limiteGeneral } = require("./middlewares/limites");

const app = express();

// 1. Seguridad: cabeceras HTTP recomendadas y no revelar que usamos Express
app.use(helmet());
app.disable("x-powered-by");

// En producción la API está detrás del proxy del hosting (Render):
// así req.ip es la IP de quien se conecta y no la del balanceador
if (config.esProduccion) app.set("trust proxy", 1);

// Nunca entregar .env, .git, respaldos .sql, etc. (Paso 23)
app.use(bloquearRutasSensibles);

// Paso 25: solo peticiones que vienen del proxy firmado de Netlify
app.use(verificarProxy);

// 2. CORS: solo el frontend permitido puede llamar a la API desde el navegador
app.use(
  cors({
    origin(origen, responder) {
      // Sin origen = Postman, curl o el mismo servidor: se permite
      if (!origen || config.origenesPermitidos.includes(origen)) return responder(null, true);
      return responder(null, false);
    },
    // Permite que el navegador envíe la cookie de sesión (Paso 14)
    credentials: true,
    // El navegador recuerda 10 min el permiso del encabezado X-Solicitud-UIB
    // (menos peticiones OPTIONS de verificación)
    maxAge: 600,
  }),
);

// 3. Registro de cada petición en la terminal (solo en desarrollo)
if (!config.esProduccion) app.use(morgan("dev"));

// Paso 25: fotos guardadas en MySQL (antes del límite general de peticiones)
app.use("/api/imagenes", require("./routes/imagenes.routes"));

// 4. Leer cuerpos JSON (máximo 100 KB para evitar abusos) y las cookies
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// 5. Paso 23: límite general de peticiones y protección CSRF
app.use("/api", limiteGeneral, protegerOrigen);

// 6. Rutas de la API
app.get("/", (req, res) => {
  res.json({ mensaje: "API de ZAPATO UIB", documentacion: "/api", salud: "/api/salud" });
});
app.use("/api", rutas);

// 7. Ninguna ruta coincidió → 404 en JSON
app.use(noEncontrado);

// 8. Manejo central de errores (siempre el último)
app.use(manejoErrores);

module.exports = app;
