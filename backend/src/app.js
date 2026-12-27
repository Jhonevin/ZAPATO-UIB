/* =========================================================
   ZAPATO UIB – Configuración de Express
   Orden de los middlewares (importa):
   seguridad → CORS → registro → JSON y cookies → rutas → 404 → errores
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

const app = express();

// 1. Seguridad: cabeceras HTTP recomendadas y no revelar que usamos Express
app.use(helmet());
app.disable("x-powered-by");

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
  }),
);

// 3. Registro de cada petición en la terminal (solo en desarrollo)
if (!config.esProduccion) app.use(morgan("dev"));

// 4. Leer cuerpos JSON (máximo 100 KB para evitar abusos) y las cookies
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// 5. Rutas de la API
app.get("/", (req, res) => {
  res.json({ mensaje: "API de ZAPATO UIB", documentacion: "/api", salud: "/api/salud" });
});
app.use("/api", rutas);

// 6. Ninguna ruta coincidió → 404 en JSON
app.use(noEncontrado);

// 7. Manejo central de errores (siempre el último)
app.use(manejoErrores);

module.exports = app;
