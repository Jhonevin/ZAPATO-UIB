# ZAPATO UIB · Seguridad

Este documento explica cómo está protegida la tienda, qué hacer en el día a día y cómo actuar si algo sale mal. Corresponde a los **Pasos 23 y 25** (versión de la API 1.9.0).

---

## 1. Resumen de protecciones

| Riesgo | Protección | Dónde está |
|---|---|---|
| Robo de contraseñas | Hash **bcrypt** (costo 12); la contraseña real nunca se guarda | `controllers/auth.controller.js` |
| Adivinar contraseñas | Límite de 5 intentos fallidos cada 15 min (login y cambio de contraseña) | `middlewares/limites.js` |
| Saber si un correo existe | El login siempre responde "Correo o contraseña incorrectos" y tarda lo mismo | `auth.controller.js` (HASH_RELLENO) |
| Robo de la sesión con JavaScript (XSS) | Cookie `uib_sesion` **httpOnly** (JS no puede leerla) | `utils/sesion.js` |
| Otra página usa tu sesión (CSRF) | Cookie **SameSite=Lax** + revisión del **Origin** + encabezado obligatorio **X-Solicitud-UIB** | `middlewares/seguridad.js` |
| Sesión abierta en otro dispositivo | Cambiar la contraseña cierra las demás sesiones (`sesion_version`) | `usuarios.sesion_version` |
| Usuario bloqueado que sigue entrando | Cada petición revisa `activo` en la base de datos | `middlewares/autenticacion.js` |
| Inyección SQL | Todas las consultas usan parámetros `?` (mysql2) | `models/` |
| Datos inválidos o maliciosos | express-validator en cada ruta; cuerpos JSON de máximo 100 KB | `validators/` |
| Ataques de fuerza bruta o abuso | Límite general (300 peticiones / 15 min por IP) y límites por acción | `middlewares/limites.js` |
| Archivos peligrosos en las fotos | Solo imágenes reales, máximo 3 MB; se re-codifican a WebP con nombre aleatorio | `services/almacenamiento.js` |
| Mostrar código ajeno en la página (XSS) | Los datos se insertan con `textContent` o escapados (`Admin.esc`); **CSP** al publicar | `js/`, `frontend/_headers` |
| Filtrar archivos internos | La API responde 404 a `.env`, `.git`, `.sql`, `.log`, `backups/`… | `middlewares/seguridad.js` |
| Cabeceras HTTP inseguras | **helmet** + sin `X-Powered-By` | `app.js` |
| Llamadas desde otros sitios | **CORS** solo para los orígenes de `CORS_ORIGENES` | `app.js` |
| Cambios del administrador sin rastro | Tabla `auditoria` (quién, qué, cuándo, IP) | Panel → Auditoría |
| Pérdida de datos | `npm run respaldo` (copias de MySQL) | `backend/scripts/respaldo.js` |

---

## 2. Límites de peticiones

| Acción | Límite (por IP) | Respuesta al pasarse |
|---|---|---|
| Toda la API | 300 cada 15 min | 429 "Demasiadas peticiones…" |
| Iniciar sesión | 5 intentos **fallidos** cada 15 min | 429 |
| Registrarse | 10 cuentas por hora | 429 |
| Cambiar contraseña | 5 intentos **fallidos** cada 15 min | 429 |
| Formulario de contacto | 5 mensajes por hora | 429 |
| Crear pedidos | 15 por hora | 429 |
| Subir fotos (panel) | 60 subidas por hora | 429 |

Los contadores se guardan en memoria: al reiniciar el servidor vuelven a cero. En producción (`NODE_ENV=production`) se activa `trust proxy` para contar la IP real del visitante detrás del hosting.

---

## 3. Protección CSRF en detalle

1. La cookie de sesión es `SameSite=Lax`: el navegador no la envía en formularios o `fetch` que vienen de otros sitios.
2. Si una petición trae el encabezado `Origin`, debe estar en `CORS_ORIGENES`.
3. Toda petición que **cambia datos** (POST, PUT, PATCH, DELETE) debe traer `X-Solicitud-UIB: 1`. Un formulario HTML de otro sitio no puede ponerlo, y un `fetch` de otro sitio con ese encabezado es bloqueado por CORS.

El frontend lo envía solo: `window.apiUIB()` (en `js/componentes.js`) y la subida de fotos del panel (`js/admin/productos.js`).

> Si pruebas la API con **curl** o **Postman**, agrega el encabezado:
> `-H "X-Solicitud-UIB: 1"`. Sin él, la respuesta es **403 "Solicitud no permitida."**

---

## 4. Contraseñas

- Reglas: 8 a 72 caracteres, con al menos una letra y un número.
- **Cambiar la tuya:** menú del usuario → **Mi cuenta** → *Cambiar contraseña*. Pide la actual (si alguien encuentra tu sesión abierta, no puede cambiarla sin saberla).
- Al cambiarla, la sesión actual sigue abierta y **todas las demás se cierran**.
- La contraseña del administrador en producción (Paso 25) debe ser **distinta** a la de pruebas y de mínimo 12 caracteres.
- Nunca escribas contraseñas, `JWT_SECRETO` ni el contenido de `backend/.env` en chats, capturas, videos o la terminal.

### Olvidé la contraseña del administrador
1. Registra una cuenta nueva en `pages/registro.html`.
2. Dale el rol de administrador (carpeta `backend`):
   `node scripts/crear-admin.js correo-nuevo@ejemplo.com`
3. Entra con la cuenta nueva y, si hace falta, quita el rol a la anterior:
   `node scripts/crear-admin.js correo-anterior@ejemplo.com --quitar`

---

## 5. Archivos secretos (`backend/.env`)

- `backend/.env` está en `.gitignore`: **nunca** se sube a GitHub ni se incluye en zips.
- Si crees que se filtró:
  1. Genera un `JWT_SECRETO` nuevo: borra la línea del `.env` y ejecuta `node scripts/generar-secreto.js` (cierra todas las sesiones).
  2. Cambia la contraseña del usuario de MySQL en Workbench (como root) y actualiza `DB_CONTRASENA` en el `.env`.
  3. Cambia la contraseña del administrador desde *Mi cuenta*.
- Revisión rápida antes de cada commit: `git status` **no** debe mostrar `.env`, `node_modules` ni archivos `.sql` de `database/backups`.

---

## 6. Copias de seguridad de MySQL

### Crear una copia
```cmd
cd C:\Users\joand\Documents\ZAPATO-UIB\backend
npm run respaldo
```
- Crea `database/backups/zapato_uib_AAAA-MM-DD_HHMM.sql` con la estructura y todos los datos.
- Guarda las **10** más recientes y borra las más viejas.
- Usa la misma conexión de `backend/.env`; la contraseña no se muestra.
- Hazla **antes** de cada cambio grande (ejecutar un `.sql`, publicar, borrar datos) y al menos una vez por semana.
- Copia el archivo también fuera del computador (USB o nube privada). Contiene datos de clientes: no lo compartas.

### Restaurar una copia (MySQL Workbench, como root)
> ⚠ Restaurar **reemplaza** todas las tablas por las de la copia. Haz primero una copia nueva por si acaso.

1. Detén el servidor de la API (`Ctrl + C` en la terminal donde corre `npm run dev`).
2. Abre MySQL Workbench → conexión **ZAPATO UIB Local** (usuario root).
3. *File → Open SQL Script…* → elige el archivo de `database/backups`.
4. Ejecuta todo el script con el rayo ⚡ (sin seleccionar nada).
5. Comprueba: `SELECT COUNT(*) FROM zapato_uib.productos;`
6. Vuelve a iniciar la API con `npm run dev`.

Las fotos subidas desde el panel están en `frontend/assets/productos/subidas/` (no van en la copia de MySQL ni en GitHub): cópialas aparte junto con el `.sql`.

---

## 7. Al publicar (Pasos 25 y 26)

La guía completa está en **DESPLIEGUE.md**. Resumen de seguridad:

- `NODE_ENV=production`: cookie `secure` (solo HTTPS), `trust proxy` y errores sin detalles técnicos. La API **no arranca** si la base de datos no usa TLS o si `CORS_ORIGENES` no es `https://`.
- Netlify reenvía `/api/*` a Render: tienda y API quedan en la misma dirección. La CSP de `frontend/_headers` solo permite `connect-src 'self'`.
- Proxy firmado (`PROXY_FIRMA_SECRETO`): la API rechaza las peticiones que no vienen de Netlify (403 "Acceso directo no permitido.") y limita los intentos por la IP real del visitante.
- Base de datos con TLS (`DB_SSL=true`). Las fotos del panel van en MySQL (`ALMACENAMIENTO_IMAGENES=bd`).
- Contraseñas y secretos de producción distintos a los de desarrollo: se guardan solo en los paneles de Render y Netlify, y en `backend/.env.produccion` (ignorado por git).

---

## 8. Lista de revisión mensual

- [ ] `npm run respaldo` y copia fuera del computador.
- [ ] `npm audit` en `backend` (y `npm audit fix` si hay avisos, probando después).
- [ ] Panel → **Auditoría**: ¿cambios que no reconoces?
- [ ] Panel → **Clientes**: ¿cuentas raras? Bloquéalas.
- [ ] `git status`: sin `.env`, `.env.produccion` ni respaldos.

---

## 9. Si algo pasa

| Situación | Qué hacer |
|---|---|
| Alguien entró al panel sin permiso | Cambia tu contraseña (cierra sus sesiones), revisa Auditoría, desactiva cuentas sospechosas, cambia `JWT_SECRETO` |
| Datos borrados o dañados | Restaura la última copia (sección 6) |
| Muchos errores 429 de un cliente real | Espera 15 min o reinicia el servidor (los contadores vuelven a cero) |
| Error 403 "Solicitud no permitida" | La petición no trae `X-Solicitud-UIB: 1` (revisa curl/Postman o un `fetch` propio) |
| Error 403 "Origen no permitido" | Agrega la dirección del frontend a `CORS_ORIGENES` en `backend/.env` y reinicia |
