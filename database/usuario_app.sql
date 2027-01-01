-- =========================================================
-- ZAPATO UIB – Usuario de MySQL para la API
-- Ejecutar con root DESPUÉS de schema.sql.
-- ⚠ Cambia 'CAMBIA_ESTA_CONTRASEÑA' por una contraseña propia y
--   escríbela también en backend/.env (DB_CONTRASENA). No la subas a GitHub.
-- La API solo puede leer y escribir datos: no puede borrar tablas
-- ni cambiar la estructura de la base.
-- =========================================================
CREATE USER IF NOT EXISTS 'zapato_app'@'localhost'
  IDENTIFIED BY 'CAMBIA_ESTA_CONTRASEÑA';

GRANT SELECT, INSERT, UPDATE, DELETE ON zapato_uib.* TO 'zapato_app'@'localhost';
FLUSH PRIVILEGES;

SHOW GRANTS FOR 'zapato_app'@'localhost';
