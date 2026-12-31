/* =========================================================
   ZAPATO UIB – Copia de seguridad de MySQL (Paso 23)
   Uso (dentro de la carpeta backend):
     npm run respaldo                    (MySQL de tu computador)
     npm run respaldo -- --produccion    (base publicada, Paso 25)
   Crea database/backups/zapato_uib_AAAA-MM-DD_HHMM.sql con:
   - la estructura de cada tabla (SHOW CREATE TABLE)
   - todos los datos (INSERT por lotes)
   No necesita mysqldump: usa la misma conexión de la tienda
   (backend/.env). La contraseña NUNCA se muestra.
   ⚠ El archivo trae datos de clientes y hashes de contraseñas:
     no se sube a GitHub (.gitignore) ni se comparte.
   Se guardan las 10 copias más recientes; las más viejas se borran.
   Para restaurar: ver SEGURIDAD.md, sección "Copias de seguridad".
   ========================================================= */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const entorno = require("./lib/entorno"); // .env o .env.produccion (--produccion)
const { pool, cerrarConexion } = require("../src/config/db");
const config = require("../src/config/env");

const CARPETA = path.join(__dirname, "..", "..", "database", "backups");
const LOTE = 200; // Filas por INSERT
const COPIAS_A_GUARDAR = 10;
const PATRON_COPIA = /^zapato_uib(_produccion)?_\d{4}-\d{2}-\d{2}_\d{4}(-\d+)?\.sql$/;

const dos = (n) => String(n).padStart(2, "0");

function nombreArchivo() {
  const f = new Date();
  const base = `zapato_uib${entorno.produccion ? "_produccion" : ""}_${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}_${dos(f.getHours())}${dos(f.getMinutes())}`;
  let nombre = `${base}.sql`;
  for (let i = 2; fs.existsSync(path.join(CARPETA, nombre)); i++) nombre = `${base}-${i}.sql`;
  return nombre;
}

const id = (nombre) => `\`${String(nombre).replace(/`/g, "``")}\``;

// Convierte un valor a SQL seguro (comillas y caracteres escapados por mysql2)
function valorSql(valor) {
  if (valor === null || valor === undefined) return "NULL";
  if (Buffer.isBuffer(valor)) return pool.escape(valor);
  if (typeof valor === "object") return pool.escape(JSON.stringify(valor)); // Columnas JSON
  return pool.escape(valor);
}

async function tablas() {
  const [filas] = await pool.query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
  return filas.map((f) => Object.values(f)[0]).sort();
}

async function respaldarTabla(nombre, escribir) {
  const [[crear]] = await pool.query(`SHOW CREATE TABLE ${id(nombre)}`);
  escribir(`\n-- ----------------------------------------\n-- Tabla ${nombre}\n-- ----------------------------------------\n`);
  escribir(`DROP TABLE IF EXISTS ${id(nombre)};\n${crear["Create Table"]};\n`);

  // dateStrings: las fechas salen tal cual están guardadas (sin cambio de zona horaria)
  const [filas, campos] = await pool.query({ sql: `SELECT * FROM ${id(nombre)}`, dateStrings: true });
  if (!filas.length) return 0;

  const columnas = campos.map((c) => id(c.name)).join(", ");
  for (let i = 0; i < filas.length; i += LOTE) {
    const valores = filas
      .slice(i, i + LOTE)
      .map((fila) => `(${campos.map((c) => valorSql(fila[c.name])).join(", ")})`)
      .join(",\n  ");
    escribir(`INSERT INTO ${id(nombre)} (${columnas}) VALUES\n  ${valores};\n`);
  }
  return filas.length;
}

function borrarCopiasViejas() {
  const copias = fs
    .readdirSync(CARPETA)
    .filter((n) => PATRON_COPIA.test(n))
    .map((n) => ({ n, t: fs.statSync(path.join(CARPETA, n)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  const viejas = copias.slice(COPIAS_A_GUARDAR);
  viejas.forEach(({ n }) => fs.unlinkSync(path.join(CARPETA, n)));
  return viejas.length;
}

async function principal() {
  const baseDatos = config.db.nombre;
  if (!baseDatos) throw Object.assign(new Error("Falta DB_NOMBRE en backend/.env"), { code: "SIN_DB" });

  fs.mkdirSync(CARPETA, { recursive: true });
  const nombre = nombreArchivo();
  const destino = path.join(CARPETA, nombre);
  const temporal = `${destino}.parcial`;
  const salida = fs.openSync(temporal, "w");
  const escribir = (texto) => fs.writeSync(salida, texto);

  try {
    const [[{ version }]] = await pool.query("SELECT VERSION() AS version");
    escribir(
      `-- =========================================================\n` +
        `-- ZAPATO UIB – Copia de seguridad\n` +
        `-- Base de datos: ${baseDatos} · MySQL ${version}\n` +
        `-- Fecha: ${new Date().toLocaleString("es-CO")}\n` +
        `-- ⚠ Contiene datos de clientes: no subir a GitHub ni compartir\n` +
        `-- =========================================================\n\n` +
        `CREATE DATABASE IF NOT EXISTS ${id(baseDatos)} CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;\n` +
        `USE ${id(baseDatos)};\n` +
        `SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\nSET UNIQUE_CHECKS = 0;\n` +
        `SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';\nSET time_zone = '+00:00';\n`,
    );

    const lista = await tablas();
    let total = 0;
    for (const tabla of lista) {
      const n = await respaldarTabla(tabla, escribir);
      total += n;
      console.log(`  ✔ ${tabla.padEnd(22)} ${n} filas`);
    }
    escribir(`\nSET FOREIGN_KEY_CHECKS = 1;\nSET UNIQUE_CHECKS = 1;\n-- Fin de la copia\n`);
    fs.closeSync(salida);
    fs.renameSync(temporal, destino); // Solo queda el archivo si terminó bien

    const kb = (fs.statSync(destino).size / 1024).toFixed(1);
    const borradas = borrarCopiasViejas();
    console.log(`\n✔ Copia lista: database/backups/${nombre} (${lista.length} tablas, ${total} filas, ${kb} KB)`);
    if (borradas) console.log(`  (Se borraron ${borradas} copia(s) antigua(s); se guardan las ${COPIAS_A_GUARDAR} más recientes)`);
  } catch (error) {
    try {
      fs.closeSync(salida);
    } catch {}
    fs.rmSync(temporal, { force: true });
    throw error;
  }
}

principal()
  .catch((error) => {
    // Nunca se imprime la contraseña: solo el código del error
    const motivos = {
      ECONNREFUSED: "MySQL no está encendido",
      ER_ACCESS_DENIED_ERROR: "usuario o contraseña incorrectos en backend/.env",
      ER_TABLEACCESS_DENIED_ERROR: "el usuario de backend/.env no tiene permiso para leer alguna tabla",
      ER_BAD_DB_ERROR: "la base de datos de DB_NOMBRE no existe",
      SIN_DB: "falta DB_NOMBRE en backend/.env",
    };
    console.error(`✘ No se pudo crear la copia: ${motivos[error.code] || error.code || error.message}`);
    process.exitCode = 1;
  })
  .finally(() => cerrarConexion().catch(() => {}));
