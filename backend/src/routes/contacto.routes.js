"use strict";

const { Router } = require("express");
const { reglasContacto } = require("../validators/contacto.validator");
const validar = require("../middlewares/validar");
const { recibirMensaje } = require("../controllers/contacto.controller");

const { limiteContacto } = require("../middlewares/limites");

const router = Router();

// POST /api/contacto → valida los datos y luego los procesa
router.post("/", limiteContacto, reglasContacto, validar, recibirMensaje);

module.exports = router;
