"use strict";

const { Router } = require("express");
const { reglasRegistro, reglasLogin } = require("../validators/auth.validator");
const validar = require("../middlewares/validar");
const { limiteLogin, limiteRegistro } = require("../middlewares/limites");
const { registrar, ingresar, salir, quienSoy } = require("../controllers/auth.controller");

const router = Router();

router.post("/registro", limiteRegistro, reglasRegistro, validar, registrar);
router.post("/login", limiteLogin, reglasLogin, validar, ingresar);
router.post("/logout", salir);
router.get("/yo", quienSoy);

module.exports = router;
