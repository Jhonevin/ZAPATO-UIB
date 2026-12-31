/* =========================================================
   ZAPATO UIB – Preparar la base de datos de producción (Paso 25)
   Uso (dentro de la carpeta backend):
     npm run exportar-produccion
   Lee tu MySQL LOCAL y crea database/produccion.sql con:
   - la estructura de las 12 tablas (igual a la de tu computador)
   - SOLO el catálogo: categorías, productos, tallas, colores y fotos
   - las fotos que subiste desde el panel, convertidas para guardarse
     en MySQL (en producción no existe la carpeta "subidas")
   NO incluye usuarios, pedidos, carritos, mensajes ni auditoría:
   la tienda publicada empieza limpia.
   El archivo se ejecuta UNA vez en la base publicada (Paso 26, Workbench).
   ========================================================= */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
require("./lib/entorno");
const config = require("../src/config/env");
const { pool, cerrarConexion } = require("../src/config/db");

const DESTINO = path.join(__dirname, "..", "..", "database", "produccion.sql");
const CATALOGO = ["categorias", "productos", "producto_tallas", "producto_colores", "producto_imagenes", "archivos_imagen"];
const LOTE = 100;
const AHORA = new Date().toISOString().slice(0, 19).replace("T", " ");
const id = (n) => `\`${String(n).replace(/`/g, "``")}\``;

function valorSql(v) {
  if (v === null || v === undefined) return "NULL";
  if (Buffer.isBuffer(v)) return pool.escape(v);
  if (typeof v === "object") return pool.escape(JSON.stringify(v));
  return pool.escape(v);
}

// Estructura portable: sin contadores AUTO_INCREMENT ni comentarios especiales de MySQL
function limpiarEstructura(sql) {
  return sql
    .replace(/\/\*!\d+\s[^*]*\*\//g, "")
    .replace(/\s+AUTO_INCREMENT=\d+/g, "")
    .trimEnd();
}

function insertar(escribir, tabla, columnas, filas) {
  for (let i = 0; i < filas.length; i += LOTE) {
    const valores = filas.slice(i, i + LOTE).map((f) => `(${columnas.map((c) => valorSql(f[c])).join(", ")})`);
    escribir(`INSERT INTO ${id(tabla)} (${columnas.map(id).join(", ")}) VALUES\n  ${valores.join(",\n  ")};\n`);
  }
}

// Fotos de la carpeta "subidas" → filas de archivos_imagen + nueva URL api/imagenes/...
function convertirSubidas(imagenes, archivos) {
  const avisos = [];
  const nombres = new Set(archivos.map((a) => a.nombre));
  const resultado = [];
  for (const img of imagenes) {
    const m = String(img.url).match(/^assets\/productos\/subidas\/(\d+)\/([a-f0-9]{24})\.webp$/);
    if (!m) {
      resultado.push(img);
      continue;
    }
    const [, productoId, nombre] = m;
    const carpeta = path.join(config.imagenes.carpeta, productoId);
    const grande = path.join(carpeta, `${nombre}.webp`);
    const mini = path.join(carpeta, `${nombre}-400.webp`);
    if (!fs.existsSync(grande)) {
      avisos.push(`Producto ${productoId}: falta el archivo ${nombre}.webp (esa foto no se exporta)`);
      continue;
    }
    for (const [archivo, clave] of [[grande, nombre], [mini, `${nombre}-400`]]) {
      if (nombres.has(clave) || !fs.existsSync(archivo)) continue;
      const datos = fs.readFileSync(archivo);
      archivos.push({ nombre: clave, producto_id: Number(productoId), tipo: "image/webp", bytes: datos.length, datos, creado_en: AHORA });
      nombres.add(clave);
    }
    resultado.push({ ...img, url: `api/imagenes/${nombre}.webp` });
  }
  return { imagenes: resultado, avisos };
}

// El orden de cada foto debe seguir siendo 1, 2, 3... por producto (regla UNIQUE)
function reordenar(imagenes) {
  const porProducto = new Map();
  return imagenes
    .sort((a, b) => a.producto_id - b.producto_id || a.orden - b.orden)
    .map((img) => {
      const n = (porProducto.get(img.producto_id) || 0) + 1;
      porProducto.set(img.producto_id, n);
      return { ...img, orden: n };
    });
}

async function principal() {
  if (config.esProduccion || !config.db.esLocal) {
    throw Object.assign(new Error("Este script lee tu MySQL LOCAL: ejecútalo sin --produccion."), { code: "NO_LOCAL" });
  }
  const [tablasBd] = await pool.query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
  const tablas = tablasBd.map((f) => Object.values(f)[0]).sort();
  if (!tablas.includes("archivos_imagen")) {
    throw Object.assign(new Error("Falta la tabla archivos_imagen: ejecuta database/paso25.sql en Workbench."), { code: "SIN_TABLA" });
  }

  const partes = [];
  const escribir = (t) => partes.push(t);
  escribir(
    "-- =========================================================\n" +
      "-- ZAPATO UIB – Base de datos de PRODUCCIÓN (Paso 25)\n" +
      `-- Generado: ${new Date().toLocaleString("es-CO")} con npm run exportar-produccion\n` +
      "-- Contiene: estructura + catálogo (sin usuarios, pedidos ni mensajes).\n" +
      "-- ⚠ Ejecutar UNA SOLA VEZ en la base publicada, antes de abrir la tienda.\n" +
      "--   Si lo vuelves a ejecutar, BORRA todo lo que haya (pedidos, clientes...).\n" +
      "-- =========================================================\n\n" +
      "CREATE DATABASE IF NOT EXISTS `zapato_uib` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;\n" +
      "USE `zapato_uib`;\nSET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\n\n-- ---------- Estructura ----------\n",
  );
  for (const t of tablas) {
    const [[c]] = await pool.query(`SHOW CREATE TABLE ${id(t)}`);
    escribir(`\nDROP TABLE IF EXISTS ${id(t)};\n${limpiarEstructura(c["Create Table"])};\n`);
  }

  const datos = {};
  for (const t of CATALOGO) {
    const [filas, campos] = await pool.query({ sql: `SELECT * FROM ${id(t)}`, dateStrings: true });
    datos[t] = { filas, columnas: campos.map((c) => c.name) };
  }
  const { imagenes, avisos } = convertirSubidas(datos.producto_imagenes.filas, datos.archivos_imagen.filas);
  datos.producto_imagenes.filas = reordenar(imagenes);

  escribir("\n-- ---------- Catálogo ----------\n");
  const resumen = [];
  for (const t of CATALOGO) {
    insertar(escribir, t, datos[t].columnas, datos[t].filas);
    resumen.push(`  ✔ ${t.padEnd(18)} ${datos[t].filas.length} filas`);
  }
  escribir("\nSET FOREIGN_KEY_CHECKS = 1;\n\n-- Comprobación: 12 tablas\nSHOW TABLES;\n");

  fs.writeFileSync(DESTINO, partes.join(""));
  const kb = (fs.statSync(DESTINO).size / 1024).toFixed(1);
  console.log(resumen.join("\n"));
  avisos.forEach((a) => console.warn(`  ⚠ ${a}`));
  console.log(`\n✔ Listo: database/produccion.sql (${tablas.length} tablas, ${kb} KB)`);
  console.log("  Sin usuarios, pedidos, carritos, mensajes ni auditoría.");
}

principal()
  .catch((error) => {
    console.error(`✘ No se pudo exportar: ${error.message || error.code}`);
    process.exitCode = 1;
  })
  .finally(() => cerrarConexion().catch(() => {}));
