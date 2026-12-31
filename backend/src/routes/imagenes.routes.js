/* =========================================================
   ZAPATO UIB – Fotos guardadas en MySQL (Paso 25)
   GET /api/imagenes/<aleatorio>.webp
   GET /api/imagenes/<aleatorio>-400.webp   (miniatura)
   - El nombre es aleatorio y nunca cambia: el navegador la guarda
     en caché un año ("immutable").
   - Va ANTES del límite general de la API: un catálogo con muchas
     fotos no debe gastar las 300 peticiones del visitante.
   ========================================================= */
"use strict";

const { Router } = require("express");
const Almacenamiento = require("../services/almacenamiento");

const router = Router();

router.get("/:archivo", async (req, res) => {
  const coincide = String(req.params.archivo).match(/^([a-f0-9]{24}(?:-400)?)\.webp$/);
  const foto = coincide ? await Almacenamiento.leer(coincide[1]) : null;
  if (!foto) return res.status(404).json({ ok: false, mensaje: "Imagen no encontrada." });

  res.set({
    "Content-Type": foto.tipo,
    "Cache-Control": "public, max-age=31536000, immutable",
    // En tu PC la tienda (puerto 5500) y la API (3000) son orígenes distintos
    "Cross-Origin-Resource-Policy": "cross-origin",
  });
  res.send(foto.datos);
});

module.exports = router;
