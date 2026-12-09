"use strict";

const { Router } = require("express");
const { obtenerSalud } = require("../controllers/salud.controller");

const router = Router();

// GET /api/salud → estado del servidor y de MySQL
router.get("/", obtenerSalud);

module.exports = router;
