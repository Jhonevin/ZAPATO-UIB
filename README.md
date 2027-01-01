# ZAPATO UIB · Tienda virtual de calzado

Tienda en línea **Full Stack** de calzado para hombre y mujer: catálogo con filtros, carrito, checkout, cuenta de cliente y un **panel administrativo** con inventario, pedidos, reportes y auditoría. Construida desde cero con **HTML, CSS, JavaScript, Node.js, Express y MySQL**.

> *Full Stack e-commerce for a shoe store (Node.js · Express 5 · MySQL 8 · Bootstrap 5). Customer storefront + admin panel, built from scratch with a security-first approach.*

![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2023-F7DF1E?logo=javascript&logoColor=black)
![Estado](https://img.shields.io/badge/estado-completo-2ea44f)

![Demostración de ZAPATO UIB](docs/capturas/demo.gif)

---

## Contenido

- [Funcionalidades](#funcionalidades)
- [Capturas](#capturas)
- [Tecnologías](#tecnologías)
- [Arquitectura](#arquitectura)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Instalación local](#instalación-local)
- [Scripts útiles](#scripts-útiles)
- [Seguridad](#seguridad)
- [Publicación](#publicación)
- [Autor](#autor)

---

## Funcionalidades

### Tienda (clientes)
- **Catálogo** por género y categoría (hombres, mujeres, deportivos, casual, formales, ofertas, novedades) con filtros de precio, talla, color y marca, orden y paginación.
- **Buscador** por nombre, referencia o marca.
- **Detalle de producto** con galería de fotos y miniaturas, selección de talla y color según stock, y productos relacionados.
- **Carrito** que funciona sin cuenta (en el navegador) y se une al carrito del servidor al iniciar sesión.
- **Checkout** con validación en el navegador y en el servidor, envío estándar o express, envío gratis desde un monto y pago **simulado** (nunca se piden datos de tarjetas).
- **Confirmación del pedido** con su número único (`UIB-AAAAMMDD-0001`).
- **Mi cuenta**: historial de pedidos con su estado y cambio de contraseña.
- Diseño **responsive** (celular, tablet y PC) y accesible (etiquetas ARIA, foco visible, textos alternativos).

### Panel administrativo
- **Dashboard** con ventas, pedidos, clientes, stock bajo, gráfico de la semana y productos más vendidos.
- **Productos e inventario**: crear, editar, activar u ocultar, y manejar stock por talla y colores.
- **Fotos de productos**: subida con barra de progreso; el servidor las revisa, las convierte a **WebP** (1200 px + miniatura de 400 px) y permite elegir la principal y reordenarlas.
- **Categorías** con orden y visibilidad.
- **Pedidos**: filtros por estado, detalle y cambios de estado. Al cancelar un pedido, el stock vuelve al inventario.
- **Clientes**: búsqueda, bloqueo y desbloqueo.
- **Reportes** por período: ventas por día, por estado y por método de pago, productos y clientes top, y stock bajo. Exportan a **CSV** (compatible con Excel) e **impresión/PDF**.
- **Auditoría**: registro de cada cambio del panel (quién, qué, cuándo y desde qué IP).

---

## Capturas

| Inicio | Catálogo | Producto |
|---|---|---|
| ![Inicio](docs/capturas/inicio.webp) | ![Catálogo](docs/capturas/catalogo.webp) | ![Producto](docs/capturas/producto.webp) |

| Carrito | Checkout | Pedido confirmado |
|---|---|---|
| ![Carrito](docs/capturas/carrito.webp) | ![Checkout](docs/capturas/checkout.webp) | ![Confirmación](docs/capturas/confirmacion.webp) |

| Panel · Dashboard | Panel · Productos | Panel · Reportes |
|---|---|---|
| ![Dashboard](docs/capturas/panel-dashboard.webp) | ![Productos](docs/capturas/panel-productos.webp) | ![Reportes](docs/capturas/panel-reportes.webp) |

| Panel · Pedidos | Mi cuenta | Celular |
|---|---|---|
| ![Pedidos](docs/capturas/panel-pedidos.webp) | ![Mi cuenta](docs/capturas/mi-cuenta.webp) | ![Vista en celular](docs/capturas/movil.webp) |

---

## Tecnologías

| Capa | Tecnologías |
|---|---|
| Frontend | HTML5 semántico, CSS3 (variables, Grid, Flexbox), JavaScript (ES modules, `fetch`), Bootstrap 5.3, Bootstrap Icons |
| Backend | Node.js 24, Express 5 (API REST), express-validator, multer, sharp, JSON Web Tokens, bcrypt |
| Base de datos | MySQL 8.4 (12 tablas, transacciones con `SELECT … FOR UPDATE`, claves foráneas) |
| Seguridad | helmet, CORS, express-rate-limit, cookies httpOnly, protección CSRF, Content-Security-Policy |
| Herramientas | Git y GitHub, VS Code, MySQL Workbench, Live Server |
| Publicación (preparada) | Netlify (tienda) · Render (API) · TiDB Cloud (MySQL en la nube) |

---

## Arquitectura

```mermaid
flowchart LR
    U["Navegador<br/>(PC o celular)"] --> F["Frontend<br/>HTML · CSS · JS<br/>frontend/"]
    F -- "fetch /api (JSON)<br/>cookie httpOnly" --> A["API REST<br/>Node.js + Express 5<br/>backend/"]
    A -- "consultas con parámetros<br/>(mysql2)" --> D[("MySQL 8<br/>zapato_uib")]
    A -- "fotos WebP (sharp)" --> I["Carpeta subidas/<br/>o tabla archivos_imagen"]
```

La API sigue el patrón **rutas → validadores → controladores → modelos**, con middlewares de autenticación, roles, límites de peticiones y manejo central de errores.

---

## Estructura del proyecto

```
ZAPATO-UIB/
├── frontend/               Tienda y panel (HTML, CSS, JS)
│   ├── index.html
│   ├── pages/              Catálogo, producto, carrito, checkout, cuenta…
│   ├── admin/              Panel administrativo (una sola página)
│   ├── css/                variables.css, style.css, admin.css, responsive.css
│   ├── js/                 componentes.js (encabezado, pie, API), tienda y panel
│   └── assets/             Logo, banners y fotos del catálogo
├── backend/                API REST
│   ├── server.js
│   ├── src/
│   │   ├── config/         Variables de entorno y conexión a MySQL
│   │   ├── routes/         Rutas por módulo
│   │   ├── validators/     Reglas de express-validator
│   │   ├── controllers/    Lógica de cada ruta
│   │   ├── models/         Consultas SQL
│   │   ├── middlewares/    Sesión, roles, límites, seguridad, errores
│   │   ├── services/       Procesamiento y guardado de fotos
│   │   └── utils/          Sesión JWT, paginación, auditoría
│   └── scripts/            Crear admin, respaldos, verificación, producción
├── database/               schema.sql, datos-demo.sql y scripts de cada paso
├── docs/capturas/          Imágenes de este README
├── SEGURIDAD.md            Cómo está protegida la tienda
├── DESPLIEGUE.md           Guía para publicarla gratis
├── netlify.toml            Configuración de Netlify
└── render.yaml             Configuración de Render
```

---

## Instalación local

### Requisitos
- [Node.js 24](https://nodejs.org/)
- [MySQL 8.4](https://dev.mysql.com/downloads/) y MySQL Workbench
- Una extensión de servidor estático, como **Live Server** de VS Code

### 1. Clonar e instalar
```bash
git clone https://github.com/Jhonevin/ZAPATO-UIB.git
cd ZAPATO-UIB/backend
npm install
```

### 2. Base de datos (MySQL Workbench, con root)
Ejecuta en este orden:
1. `database/schema.sql`: crea la base `zapato_uib` con sus 12 tablas. ⚠ Si ya existe una base con ese nombre, la **borra**.
2. `database/datos-demo.sql`: carga el catálogo de ejemplo (9 productos).
3. `database/usuario_app.sql`: crea el usuario `zapato_app` que usa la API (cambia antes la contraseña de ejemplo).

### 3. Variables de entorno
```bash
cp .env.example .env        # en Windows: copy .env.example .env
node scripts/generar-secreto.js
```
Completa en `backend/.env` la contraseña de `zapato_app`. El archivo `.env` **nunca** se sube a GitHub.

### 4. Arrancar
```bash
npm run dev                 # API en http://localhost:3000
```
Abre `frontend/index.html` con Live Server (`http://127.0.0.1:5500/frontend/`).

### 5. Crear un administrador
Regístrate en la tienda y luego, en la carpeta `backend`:
```bash
node scripts/crear-admin.js tu-correo@ejemplo.com
```

---

## Scripts útiles

Se ejecutan en la carpeta `backend`:

| Comando | Qué hace |
|---|---|
| `npm run dev` | API en modo desarrollo (se reinicia al guardar cambios) |
| `npm start` | API en modo normal |
| `npm run verificar` | Revisa la configuración y las tablas, sin mostrar secretos |
| `npm run respaldo` | Copia de seguridad de MySQL en `database/backups/` |
| `npm run produccion-local` | Prueba el modo producción en tu PC |
| `npm run exportar-produccion` | Genera la base de producción (solo el catálogo) |
| `node scripts/crear-admin.js correo` | Da el rol de administrador a una cuenta |

---

## Seguridad

- Contraseñas con **bcrypt**; sesión con **JWT en cookie httpOnly y SameSite**.
- **Roles** (cliente y administrador) revisados en el servidor en cada petición.
- **CSRF**: se verifica el origen y un encabezado propio en toda petición que cambia datos.
- **Límites de intentos** en login, registro, contacto, pedidos, fotos y la API en general.
- **Validación** de todos los datos con express-validator y **consultas SQL parametrizadas**.
- Fotos revisadas por su contenido real y re-codificadas con nombres aleatorios.
- **helmet**, **CSP**, bloqueo de rutas sensibles (`.env`, `.git`, `.sql`) y **auditoría** del panel.
- Respaldos de la base de datos con un solo comando.

Más detalle en [SEGURIDAD.md](SEGURIDAD.md).

---

## Publicación

El proyecto ya está preparado para publicarse **gratis**: tienda en **Netlify**, API en **Render** y MySQL en **TiDB Cloud**. Netlify reenvía `/api` a Render con un proxy firmado, y la conexión con la base de datos va cifrada con TLS. La guía paso a paso está en [DESPLIEGUE.md](DESPLIEGUE.md).

🚧 **Demo en vivo:** próximamente.

---

## Autor

**Jhon Evin Mosquera Palacios** · Ingeniero de Sistemas · Medellín, Colombia

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Jhon%20Evin%20Mosquera%20Palacios-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/jhon-evin-mosquera-palacios-83b854428/)
[![GitHub](https://img.shields.io/badge/GitHub-Jhonevin-181717?logo=github&logoColor=white)](https://github.com/Jhonevin)

---

© 2026 Jhon Evin Mosquera Palacios. Proyecto de portafolio: puedes ver y estudiar el código; para otros usos, contáctame.
