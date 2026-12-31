/* =========================================================
   ZAPATO UIB – Probar el "modo producción" en tu computador (Paso 25)
   Uso (dentro de la carpeta backend, con la API normal detenida):
     npm run produccion-local
   Arranca la misma API con:
   - NODE_ENV=production → cookie "secure", sin registro de peticiones,
     errores sin detalles técnicos y la revisión de seguridad
   - ALMACENAMIENTO_IMAGENES=bd → las fotos subidas van a MySQL
   Usa tu MySQL local (backend/.env). Ctrl + C para detenerla y
   luego vuelve a  npm run dev.
   ⚠ Pruébalo desde el navegador del PC (127.0.0.1:5500): en el celular
     por wifi la cookie "secure" no funciona sin HTTPS.
   ========================================================= */
"use strict";

// Primero tu .env; luego se cambian solo estas variables
require("dotenv").config({ path: require("node:path").join(__dirname, "..", ".env"), quiet: true });
process.env.NODE_ENV = "production";
process.env.ALMACENAMIENTO_IMAGENES = "bd";
process.env.CORS_ORIGENES ||= "http://127.0.0.1:5500,http://localhost:5500";

console.log("▶ Modo producción en tu computador (Ctrl + C para salir)\n");
require("../server.js");
