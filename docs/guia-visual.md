# Guía de identidad visual – ZAPATO UIB

Aprobada: 03/12/2026 · Paso 3 · Actualizada: 06/12/2026 (Pasos 5.1 y 6)

## Colores

| Variable           | Hex     | Uso                                          |
| ------------------ | ------- | -------------------------------------------- |
| --uib-negro        | #0D0D0D | Navbar, footer, botón secundario, textos     |
| --uib-carbon       | #1C1C1C | Fondos oscuros alternos, sidebar admin       |
| --uib-dorado       | #D4AF37 | Acento: botón primario, contador del carrito |
| --uib-dorado-hover | #B8952B | Dorado al pasar el cursor                    |
| --uib-blanco       | #FFFFFF | Fondo general                                |
| --uib-gris-claro   | #F5F5F5 | Fondo de imágenes y secciones                |
| --uib-gris-borde   | #E0E0E0 | Bordes de inputs y tarjetas                  |
| --uib-gris-texto   | #6B6B6B | Textos secundarios                           |
| --uib-exito        | #2E7D32 | Disponible, confirmado                       |
| --uib-error        | #C62828 | Agotado, descuentos, errores                 |
| --uib-alerta       | #ED6C02 | Inventario bajo, pendiente                   |

Regla: nunca texto dorado sobre fondo blanco (contraste insuficiente).

## Tipografía

- Títulos y botones: Montserrat (600, 800)
- Textos: Inter (400, 500, 600)
- Tamaños: H1 40/28px · H2 28/22px · H3 18px · base 16px · pequeño 13px

## Componentes

- Botón primario: fondo dorado, texto negro
- Botón secundario: fondo negro, texto blanco (sobre fondos oscuros: contorno blanco)
- Botón contorno: transparente, borde y texto negro
- Radios: botones 6px · imágenes 8px · tarjetas 10px
- Tarjeta de producto: imagen en gris claro, etiqueta de descuento roja,
  favorito, referencia, nombre, precio + precio anterior tachado, botón negro
- Formularios: borde gris, foco dorado, error rojo bajo el campo

## Logo

- Navbar/footer: texto "ZAPATO" + "UIB" en dorado, Montserrat 800 (HTML + CSS)
- Favicon: frontend/assets/logo/favicon.svg ("Z" dorada sobre negro)

## Íconos y espaciado

- Íconos: Bootstrap Icons 1.13.2 (clases bi bi-\*)
- Espacios: 4 · 8 · 16 · 24 · 32 · 48 · 64 px
- Variables: frontend/css/variables.css

## Bootstrap

- Bootstrap 5.3.9 (CSS + JS bundle) por CDN jsDelivr, con versión fija y SRI
- Orden: Bootstrap → Bootstrap Icons → Google Fonts → variables.css → style.css → responsive.css
- Header: offcanvas-lg → menú lateral en celular, fila centrada en PC (≥ 992 px)
- Los estilos propios van después de Bootstrap para conservar la identidad
