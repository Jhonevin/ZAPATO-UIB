-- =========================================================
-- ZAPATO UIB – Paso 23: seguridad
-- Ejecutar UNA sola vez en MySQL Workbench con root.
-- (Si creas la base desde cero, schema.sql ya incluye este cambio.)
-- =========================================================

USE zapato_uib;

-- Versión de la sesión: al cambiar la contraseña sube en 1 y todas las
-- sesiones abiertas en otros dispositivos dejan de servir.
ALTER TABLE usuarios
  ADD COLUMN sesion_version INT UNSIGNED NOT NULL DEFAULT 0 AFTER activo;

-- Comprobación
DESCRIBE usuarios;
