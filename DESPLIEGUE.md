# ZAPATO UIB · Despliegue (producción)

Guía de los **Pasos 25** (preparar) y **26** (publicar gratis).

---

## 1. Cómo queda publicada

```
Visitante (PC o celular)
        │  https://zapato-uib.netlify.app
        ▼
┌──────────────────────┐   /api/*  (proxy firmado)   ┌─────────────────────┐   TLS   ┌──────────────────┐
│ Netlify              │ ──────────────────────────▶ │ Render              │ ──────▶ │ TiDB Cloud       │
│ frontend/ (HTML/CSS/ │                             │ backend/ (Node +    │         │ MySQL compatible │
│ JS, fotos del        │ ◀────────────────────────── │ Express)            │ ◀────── │ zapato_uib       │
│ catálogo, _headers)  │                             │ zapato-uib-api      │         │                  │
└──────────────────────┘                             └─────────────────────┘         └──────────────────┘
```

| Pieza | Servicio | Qué publica | Archivo de configuración |
|---|---|---|---|
| Tienda | Netlify | Solo la carpeta `frontend` | `netlify.toml`, `frontend/_headers` |
| API | Render (web service) | Solo la carpeta `backend` | `render.yaml` |
| Base de datos | TiDB Cloud (Starter) | Tablas `zapato_uib` | `database/produccion.sql` |

**¿Por qué el proxy `/api`?** Si la tienda (`netlify.app`) y la API (`onrender.com`) estuvieran en dominios distintos, Safari del iPhone bloquearía la cookie de sesión y el login fallaría. Con el proxy todo queda en **una sola dirección**: la cookie es "de la misma tienda", no hace falta CORS en el navegador y la CSP solo permite `connect-src 'self'`.

> Los planes gratis cambian: en el Paso 26 se revisan otra vez los límites de cada servicio antes de crear las cuentas.

---

## 2. Qué cambió en el código (Paso 25)

| Tema | Qué hace |
|---|---|
| Dirección de la API | `js/componentes.js` la detecta sola: en tu PC `http://<host>:3000/api`, publicada `/api`. |
| Revisión de producción | Con `NODE_ENV=production` la API no arranca si la base de datos no usa TLS, si falta `CORS_ORIGENES` o si usa `http://`. Muestra avisos si faltan la firma del proxy o las fotos en MySQL. |
| Puerto | Usa `PORT` (lo pone Render) o `PUERTO` (tu `.env`). |
| TLS con MySQL | `DB_SSL=true` cifra la conexión usando los certificados del sistema (TiDB no necesita descargar archivos). |
| Fotos | `ALMACENAMIENTO_IMAGENES=bd` guarda las fotos del panel en la tabla `archivos_imagen` y las entrega `GET /api/imagenes/<archivo>.webp` (caché de 1 año). Render borra los archivos al reiniciar; MySQL no. |
| Proxy firmado | Con `PROXY_FIRMA_SECRETO`, la API solo acepta peticiones firmadas por Netlify (`x-nf-sign`) y usa la IP real del visitante (`x-nf-client-connection-ip`) para los límites de intentos. `/api/salud` queda libre para Render. |
| Scripts | `verificar`, `produccion-local`, `exportar-produccion`, `secreto-proxy.js`, y `--produccion` en `respaldo` y `crear-admin.js`. |

---

## 3. Variables de producción (Render)

| Variable | Valor | ¿Dónde se escribe? |
|---|---|---|
| `NODE_ENV` | `production` | render.yaml |
| `NODE_VERSION` | `24` | render.yaml |
| `ALMACENAMIENTO_IMAGENES` | `bd` | render.yaml |
| `DB_SSL` | `true` | render.yaml |
| `DB_HOST` | host de TiDB (ej. `gateway01.us-west-2.prod.aws.tidbcloud.com`) | Panel de Render |
| `DB_PUERTO` | `4000` | render.yaml |
| `DB_USUARIO` | usuario de TiDB (ej. `xxxxxxxx.root`) | Panel de Render |
| `DB_CONTRASENA` | contraseña de TiDB | Panel de Render |
| `DB_NOMBRE` | `zapato_uib` | render.yaml |
| `JWT_SECRETO` | aleatoria (la genera Render) | render.yaml (`generateValue`) |
| `CORS_ORIGENES` | `https://zapato-uib.netlify.app` (tu dirección real) | Panel de Render |
| `PROXY_FIRMA_SECRETO` | el mismo valor en Netlify y Render | Panel de Render y de Netlify |

En Netlify solo hay **una** variable: `PROXY_FIRMA_SECRETO`. Al crearla, su alcance (*scope*) debe incluir **Runtime**: sin eso Netlify no firma las peticiones y la API responde 403 "Acceso directo no permitido.".

⚠ Ninguna contraseña ni secreto va en GitHub, en capturas ni en el chat.

---

## 4. Probar el modo producción en tu PC (antes de publicar)

1. Ejecuta `database/paso25.sql` en Workbench (root), una sola vez.
2. Detén la API normal (`Ctrl + C`) y en la carpeta `backend`:
   ```cmd
   npm run produccion-local
   ```
   Debe decir `(production)` y `Fotos subidas: base de datos`.
3. En el navegador del PC (`127.0.0.1:5500`): inicia sesión, sube una foto en el panel y mírala en la tienda.
   La foto se sirve desde `http://127.0.0.1:3000/api/imagenes/...`.
4. `Ctrl + C` y vuelve a `npm run dev`.

> En el celular por wifi la cookie `secure` no funciona sin HTTPS: esta prueba es solo para el PC. Publicada (HTTPS) funciona en todos.

---

## 5. Base de datos de producción

1. En tu PC, carpeta `backend`:
   ```cmd
   npm run exportar-produccion
   ```
   Crea `database/produccion.sql` con la estructura y **solo el catálogo**: categorías, productos, tallas, colores y fotos. Las fotos que subiste al panel se convierten para guardarse en MySQL. No incluye usuarios, pedidos, carritos, mensajes ni auditoría.
2. Paso 26: crear el cluster en TiDB Cloud, conectarlo en Workbench (puerto 4000, TLS) y ejecutar `produccion.sql` **una sola vez**.
3. Registrar tu cuenta en la tienda publicada y volverla administradora:
   ```cmd
   node scripts/crear-admin.js tu-correo@dominio.com --produccion
   ```
   Usa una contraseña **nueva**, distinta a la de pruebas (mínimo 12 caracteres).

### Usar los scripts contra la base publicada
Crea `backend/.env.produccion` copiando el bloque PRODUCCIÓN de `.env.example`. Ese archivo **nunca** se sube a GitHub.

```cmd
npm run verificar -- --produccion     (revisa la configuración y las tablas)
npm run respaldo -- --produccion      (copia de seguridad de la base publicada)
```

---

## 6. Dominio

- **Gratis:** `https://<nombre>.netlify.app`. El nombre se elige en Netlify (Site configuration → Change site name).
- **Propio (opcional):** comprar `.com` o `.co`, agregarlo en Netlify (Domain management) y apuntar los DNS como indica Netlify. El HTTPS es automático.
- Si cambias la dirección, actualiza `CORS_ORIGENES` en Render.

---

## 7. Lista final antes de publicar

- [ ] `npm run verificar` sin errores (y `-- --produccion` cuando exista la base publicada)
- [ ] `npm run produccion-local` probado: login, panel, foto subida y vista en la tienda
- [ ] `database/produccion.sql` generado
- [ ] `netlify.toml`: nombre real del servicio de Render en la línea `to = ...`
- [ ] Variables de Render y Netlify completas (sección 3)
- [ ] `git status` sin `.env`, `.env.produccion` ni respaldos

---

## 8. Planes gratis: qué esperar (revisado en el Paso 26)

| Servicio | Límite del plan gratis | Cómo lo manejamos |
|---|---|---|
| Render | Se duerme tras 15 min sin visitas; despertar tarda ~1 min. 750 h al mes. El disco se borra al reiniciar. | La tienda muestra "Despertando el servidor…" y reintenta las lecturas sola. Las fotos van en MySQL. `buildFilter`: solo publica cuando cambia `backend/`. |
| Netlify | 300 créditos al mes (límite fijo). 15 créditos por publicación, 20 por GB y 2 por cada 10.000 peticiones. | `ignore` en netlify.toml: solo publica cuando cambia `frontend/` o `netlify.toml`. |
| TiDB Cloud Starter | 5 GiB de datos y 50 M de RUs al mes por instancia. Si se pasa, bloquea conexiones nuevas (no cobra sin límite de gasto). | El catálogo ocupa menos de 1 MB. |

### "Despertando el servidor"
- Las **lecturas** (ver productos, sesión, pedidos) se reintentan solas hasta 90 segundos mientras aparece el aviso.
- Los **cambios** (comprar, guardar, subir fotos) **no** se repiten solos, para no duplicar un pedido. Si el servidor estaba dormido, se muestra: "El servidor se estaba despertando. Espera unos segundos e intenta de nuevo.".
- Al abrir cualquier página, la tienda consulta la sesión (lectura), así que normalmente el servidor ya está despierto cuando el cliente compra.

### Opcional: que no se duerma
Un servicio gratis de monitoreo (por ejemplo UptimeRobot o cron-job.org) puede visitar `https://<tu-api>.onrender.com/api/salud` cada 14 minutos. Una sola API encendida 24/7 usa unas 720 h, dentro de las 750 h gratis. `/api/salud` no necesita la firma de Netlify.
