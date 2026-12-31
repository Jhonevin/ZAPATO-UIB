/* =========================================================
   ZAPATO UIB – Configuración leída del archivo .env
   Un solo lugar para todas las variables: el resto del código
   usa este objeto y nunca process.env directamente.
   Paso 25: en producción (NODE_ENV=production) revisa que la
   configuración sea segura; si algo falta, NO arranca y lo dice.
   ========================================================= */
"use strict";

const path = require("node:path");

// Variables que deben existir en .env
const OBLIGATORIAS = ["DB_HOST", "DB_USUARIO", "DB_CONTRASENA", "JWT_SECRETO"];

const faltantes = OBLIGATORIAS.filter((nombre) => !process.env[nombre]);
if (faltantes.length > 0) {
  console.error(`✘ Faltan variables de entorno: ${faltantes.join(", ")}`);
  console.error("  Copia .env.example como .env y completa los valores.");
  if (faltantes.includes("JWT_SECRETO")) {
    console.error("  Para JWT_SECRETO ejecuta (dentro de backend):  node scripts/generar-secreto.js");
  }
  process.exit(1);
}

// Una clave corta se puede adivinar: mínimo 32 caracteres
if (process.env.JWT_SECRETO.length < 32) {
  console.error("✘ JWT_SECRETO es demasiado corto (mínimo 32 caracteres).");
  console.error("  Bórralo del .env y ejecuta:  node scripts/generar-secreto.js");
  process.exit(1);
}

const config = {
  entorno: process.env.NODE_ENV || "development",
  // PORT lo pone el hosting (Render); PUERTO es el de tu .env
  puerto: Number(process.env.PORT || process.env.PUERTO) || 3000,

  db: {
    host: process.env.DB_HOST,
    puerto: Number(process.env.DB_PUERTO) || 3306,
    usuario: process.env.DB_USUARIO,
    contrasena: process.env.DB_CONTRASENA,
    nombre: process.env.DB_NOMBRE || "",
    // Opcional: certificado de MySQL para conectar con TLS (cifrado)
    sslCa: process.env.DB_SSL_CA || "",
    // Paso 25: TLS con los certificados públicos del sistema (TiDB Cloud y
    // otros servicios en la nube). No hace falta descargar ningún archivo.
    ssl: /^(true|1|si|sí)$/i.test(process.env.DB_SSL || ""),
  },

  // Sesiones (Paso 14): token JWT guardado en una cookie httpOnly
  sesion: {
    secreto: process.env.JWT_SECRETO,
    duracionHoras: 2,
    cookie: "uib_sesion",
  },

  // Páginas que pueden llamar a la API (Live Server del frontend)
  origenesPermitidos: (process.env.CORS_ORIGENES || "http://127.0.0.1:5500,http://localhost:5500")
    .split(",")
    .map((origen) => origen.trim())
    .filter(Boolean),

  // Paso 21: fotos de productos subidas desde el panel
  imagenes: {
    // Carpeta del frontend donde se guardan (Live Server las muestra desde ahí).
    // En producción se usa la base de datos (ALMACENAMIENTO_IMAGENES=bd, Paso 25).
    carpeta: process.env.IMAGENES_CARPETA || path.resolve(__dirname, "../../../frontend/assets/productos/subidas"),
    tamanoMaximoMB: 3,
    maximoPorProducto: 6,
    // Paso 25: dónde se guardan las fotos subidas
    //   disco → carpeta de arriba (desarrollo, Live Server)
    //   bd    → tabla archivos_imagen de MySQL (producción: el hosting
    //           gratis borra los archivos en cada reinicio)
    almacenamiento: (process.env.ALMACENAMIENTO_IMAGENES || "").toLowerCase() === "bd" ? "bd" : "disco",
  },

  // Paso 25: firma del proxy de Netlify (signed proxy redirect).
  // Si está definida, la API solo acepta peticiones que vengan de tu sitio.
  proxyFirma: process.env.PROXY_FIRMA_SECRETO || "",
};

config.esProduccion = config.entorno === "production";

// MySQL instalado en este mismo computador
config.db.esLocal = ["localhost", "127.0.0.1", "::1"].includes(config.db.host);

/* ---------- Paso 25: revisión de producción ----------
   errores → la API no arranca · avisos → arranca, pero lo muestra */
function revisarProduccion(c) {
  const errores = [];
  const avisos = [];
  if (!c.esProduccion) return { errores, avisos };

  const conTls = c.db.ssl || Boolean(c.db.sslCa);
  if (!conTls && !c.db.esLocal) {
    errores.push("La base de datos está en otro servidor y la conexión no está cifrada: pon DB_SSL=true.");
  } else if (!conTls) {
    avisos.push("MySQL local sin TLS: solo sirve para probar el modo producción en tu computador.");
  }

  if (!process.env.CORS_ORIGENES) {
    errores.push("Falta CORS_ORIGENES con la dirección pública de la tienda (https://...).");
  } else {
    const locales = c.origenesPermitidos.filter((o) => !o.startsWith("https://"));
    const soloLocal = locales.every((o) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o));
    if (locales.length && !(c.db.esLocal && soloLocal)) {
      errores.push(`CORS_ORIGENES debe usar solo https:// en producción (revisa: ${locales.join(", ")}).`);
    }
  }

  if (c.imagenes.almacenamiento !== "bd") {
    avisos.push("ALMACENAMIENTO_IMAGENES no es \"bd\": las fotos subidas se perderán cuando el hosting reinicie.");
  }
  if (!c.proxyFirma) {
    avisos.push("Sin PROXY_FIRMA_SECRETO: cualquiera puede llamar a la API directamente (sin pasar por Netlify).");
  }
  return { errores, avisos };
}

config.revision = revisarProduccion(config);
if (config.revision.errores.length) {
  console.error("✘ La configuración de producción no es segura:");
  config.revision.errores.forEach((e) => console.error(`  - ${e}`));
  console.error("  Revisa las variables en el panel del hosting (o en .env). Guía: DESPLIEGUE.md");
  if (!process.env.UIB_SOLO_REVISAR) process.exit(1);
}

module.exports = config;
