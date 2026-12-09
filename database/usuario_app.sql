-- =========================================================
-- ZAPATO UIB – Paso 12: usuario propio para la API
-- La API deja de usar root: zapato_app SOLO puede leer y
-- escribir datos en zapato_uib (no puede borrar tablas,
-- crear bases de datos ni tocar otras bases).
--
-- CÓMO EJECUTARLO (Workbench, con root):
--   1. Reemplaza CAMBIA_ESTA_CONTRASENA (2 veces) por una
--      contraseña NUEVA y distinta a la de root.
--   2. Ejecuta (rayo ⚡).
--   3. Cierra la pestaña SIN GUARDAR (No guardar), para que
--      la contraseña nunca quede en el archivo ni en GitHub.
-- =========================================================

CREATE USER IF NOT EXISTS 'zapato_app'@'localhost'
  IDENTIFIED BY 'CAMBIA_ESTA_CONTRASENA';

-- Si el usuario ya existía, actualiza la contraseña
ALTER USER 'zapato_app'@'localhost'
  IDENTIFIED BY 'CAMBIA_ESTA_CONTRASENA';

GRANT SELECT, INSERT, UPDATE, DELETE
  ON zapato_uib.* TO 'zapato_app'@'localhost';

-- Comprobación: solo debe mostrar permisos sobre zapato_uib
SHOW GRANTS FOR 'zapato_app'@'localhost';
