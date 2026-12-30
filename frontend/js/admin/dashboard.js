/* =========================================================
   ZAPATO UIB – Panel: Dashboard (Paso 20 · módulo 1)
   Indicadores, gráfico de ventas de 7 días, últimos pedidos,
   productos con stock bajo y más vendidos.
   API: GET /api/admin/dashboard
   ========================================================= */
"use strict";

(() => {
  const { esc, pesos, insignia } = Admin;
  const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

  function tarjeta(icono, titulo, cifra, detalle, enlace) {
    return `
      <a class="kpi" href="${enlace}">
        <span class="kpi-icono"><i class="bi ${icono}" aria-hidden="true"></i></span>
        <span class="kpi-texto">
          <span class="kpi-titulo">${esc(titulo)}</span>
          <strong class="kpi-cifra">${esc(cifra)}</strong>
          <span class="kpi-detalle">${esc(detalle)}</span>
        </span>
      </a>`;
  }

  // Gráfico de barras en SVG (sin librerías): ventas de cada día
  function grafico(ventas) {
    const max = Math.max(...ventas.map((v) => v.total), 1);
    const ancho = 640;
    const alto = 220;
    const base = 180;
    const paso = ancho / ventas.length;
    const barra = paso * 0.56;

    const barras = ventas
      .map((v, i) => {
        const h = Math.round((v.total / max) * 150);
        const x = i * paso + (paso - barra) / 2;
        const fecha = new Date(`${v.dia}T12:00:00`);
        const etiqueta = `${DIAS[fecha.getDay()]} ${fecha.getDate()}`;
        return `
          <g>
            <title>${etiqueta}: ${pesos(v.total)} · ${v.pedidos} pedido(s)</title>
            <rect x="${x}" y="${base - h}" width="${barra}" height="${Math.max(h, 2)}" rx="4"
                  class="${v.total > 0 ? "barra" : "barra vacia"}"></rect>
            ${v.total > 0 ? `<text x="${x + barra / 2}" y="${base - h - 8}" class="valor">${esc(abreviar(v.total))}</text>` : ""}
            <text x="${x + barra / 2}" y="${base + 22}" class="dia">${etiqueta}</text>
          </g>`;
      })
      .join("");

    const total = ventas.reduce((s, v) => s + v.total, 0);
    const pedidos = ventas.reduce((s, v) => s + v.pedidos, 0);
    return `
      <p class="grafico-resumen"><strong>${pesos(total)}</strong> en ${pedidos} pedido(s) · últimos 7 días</p>
      <svg viewBox="0 0 ${ancho} ${alto}" class="grafico-barras" role="img"
           aria-label="Ventas de los últimos 7 días: ${pesos(total)}">
        <line x1="0" y1="${base}" x2="${ancho}" y2="${base}" class="eje"></line>
        ${barras}
      </svg>`;
  }

  // 635660 → "$636 mil" · 1250000 → "$1,3 M"
  function abreviar(valor) {
    if (valor >= 1_000_000) return `$${(valor / 1_000_000).toFixed(1).replace(".", ",")} M`;
    if (valor >= 1000) return `$${Math.round(valor / 1000)} mil`;
    return pesos(valor);
  }

  async function iniciar(zona, acciones) {
    acciones.innerHTML = `<button type="button" class="btn-admin secundario" id="refrescar-dashboard">
      <i class="bi bi-arrow-clockwise" aria-hidden="true"></i> <span>Actualizar</span></button>`;
    acciones.querySelector("button").addEventListener("click", () => iniciar(zona, acciones));

    let d;
    try {
      const r = await Admin.api("/admin/dashboard");
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudo cargar el dashboard.");
      d = r.datos.datos;
    } catch (error) {
      if (error.message !== "Sin permiso") Admin.errorCarga(zona, error.message, () => iniciar(zona, acciones));
      return;
    }

    const r = d.resumen;
    zona.innerHTML = `
      <section class="kpis" aria-label="Indicadores">
        ${tarjeta("bi-cash-coin", "Ventas", pesos(r.ventas_total), "Sin contar pedidos cancelados", "#pedidos")}
        ${tarjeta("bi-receipt", "Pedidos", r.pedidos, `${r.pedidos_pendientes} pendiente(s) de pago`, "#pedidos")}
        ${tarjeta("bi-people", "Clientes", r.clientes, `${r.administradores} administrador(es)`, "#clientes")}
        ${tarjeta("bi-box-seam", "Productos activos", r.productos_activos, `${r.productos_agotados} agotados · ${r.productos_stock_bajo} con stock bajo`, "#productos")}
        ${tarjeta("bi-envelope", "Mensajes", r.mensajes, `${r.mensajes_sin_leer} sin leer`, "#dashboard")}
      </section>

      <div class="dashboard-rejilla">
        <section class="tarjeta-admin ancha" aria-labelledby="t-grafico">
          <h2 id="t-grafico"><i class="bi bi-bar-chart" aria-hidden="true"></i> Ventas de la semana</h2>
          ${grafico(d.ventas7dias)}
        </section>

        <section class="tarjeta-admin" aria-labelledby="t-stock">
          <h2 id="t-stock"><i class="bi bi-exclamation-triangle" aria-hidden="true"></i> Stock bajo (≤ 5)</h2>
          ${
            d.stockBajo.length
              ? `<ul class="lista-admin">${d.stockBajo
                  .map(
                    (p) => `<li><a href="#productos" data-editar-producto="${p.id}">${esc(p.nombre)}</a>
                      <span class="insignia ${p.inventario === 0 ? "insignia-cancelado" : "insignia-pendiente"}">${p.inventario === 0 ? "Agotado" : `${p.inventario} und.`}</span></li>`,
                  )
                  .join("")}</ul>`
              : Admin.vacio("Todo el inventario está bien.", "bi-check2-circle")
          }
        </section>

        <section class="tarjeta-admin ancha" aria-labelledby="t-ultimos">
          <h2 id="t-ultimos"><i class="bi bi-clock-history" aria-hidden="true"></i> Últimos pedidos</h2>
          ${
            d.ultimosPedidos.length
              ? `<div class="tabla-envoltura"><table class="tabla-admin">
                  <thead><tr><th scope="col">Pedido</th><th scope="col">Cliente</th><th scope="col">Fecha</th><th scope="col">Estado</th><th scope="col" class="num">Total</th></tr></thead>
                  <tbody>${d.ultimosPedidos
                    .map(
                      (p) => `<tr>
                        <td data-titulo="Pedido"><a href="#pedidos" data-ver-pedido="${esc(p.numero)}" class="enlace-codigo">${esc(p.numero)}</a></td>
                        <td data-titulo="Cliente">${esc(p.cliente)}</td>
                        <td data-titulo="Fecha">${esc(p.fecha)}</td>
                        <td data-titulo="Estado">${insignia(p.estado)}</td>
                        <td data-titulo="Total" class="num">${pesos(p.total)}</td></tr>`,
                    )
                    .join("")}</tbody></table></div>`
              : Admin.vacio("Todavía no hay pedidos.")
          }
        </section>

        <section class="tarjeta-admin" aria-labelledby="t-vendidos">
          <h2 id="t-vendidos"><i class="bi bi-trophy" aria-hidden="true"></i> Más vendidos</h2>
          ${
            d.masVendidos.length
              ? `<ol class="lista-admin numerada">${d.masVendidos
                  .map((p) => `<li><span>${esc(p.nombre)}</span><strong>${p.ventas} und.</strong></li>`)
                  .join("")}</ol>`
              : Admin.vacio("Aún no hay ventas.")
          }
        </section>
      </div>`;

    // Atajos: abrir el pedido o el producto directamente desde el dashboard
    zona.querySelectorAll("[data-ver-pedido]").forEach((a) =>
      a.addEventListener("click", () => Admin.recado("abrir-pedido", a.dataset.verPedido)),
    );
    zona.querySelectorAll("[data-editar-producto]").forEach((a) =>
      a.addEventListener("click", () => Admin.recado("abrir-producto", a.dataset.editarProducto)),
    );
  }

  Admin.registrar("dashboard", { titulo: "Dashboard", iniciar });
})();
