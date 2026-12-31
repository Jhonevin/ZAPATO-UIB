"use strict";

const { Router } = require("express");
const { reglasRegistro, reglasLogin, reglasCambiarContrasena } = require("../validators/auth.validator");
const { requiereSesion } = require("../middlewares/autenticacion");
const validar = require("../middlewares/validar");
const { limiteLogin, limiteRegistro, limiteContrasena } = require("../middlewares/limites");
const { registrar, ingresar, salir, quienSoy, cambiarContrasena } = require("../controllers/auth.controller");

const router = Router();

router.post("/registro", limiteRegistro, reglasRegistro, validar, registrar);
router.post("/login", limiteLogin, reglasLogin, validar, ingresar);
router.post("/logout", salir);
router.get("/yo", quienSoy);
router.patch("/contrasena", requiereSesion, limiteContrasena, reglasCambiarContrasena, validar, cambiarContrasena);

module.exports = router;
