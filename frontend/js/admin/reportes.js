/* =========================================================
   ZAPATO UIB – Panel: Reportes (Paso 22)
   Ventas, pedidos, productos y clientes en un rango de fechas.
   Cada tabla se exporta a CSV (Excel) y la página se imprime o
   guarda como PDF con una vista limpia.
   API: GET /api/admin/reportes?desde=AAAA-MM-DD&hasta=AAAA-MM-DD
   ========================================================= */
"use strict";

(() => {
  const { esc, pesos, insignia, ETIQUETAS_ESTADO, PAGOS } = Admin;
  const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  let ultimo = null; // Último reporte cargado (para exportar)

  // Fecha local en formato AAAA-MM-DD (sin cambiar a UTC)
  const iso = (f) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
  function rango(clave) {
    const hoy = new Date();
    const hace = (n) => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - n);
    return {
      hoy: [hoy, hoy],
      "7dias": [hace(6), hoy],
      "30dias": [hace(29), hoy],
      mes: [new Date(hoy.getFullYear(), hoy.getMonth(), 1), hoy],
      anio: [new Date(hoy.getFullYear(), 0, 1), hoy],
    }[clave].map(iso);
  }
  const estado = { periodo: "30dias", desde: "", hasta: "" };

  async function iniciar(zona, acciones) {
    acciones.innerHTML = `<button type="button" class="btn-admin secundario" id="imprimir-reporte">
      <i class="bi bi-printer" aria-hidden="true"></i> <span>Imprimir / PDF</span></button>`;
    acciones.querySelector("button").addEventListener("click", () => window.print());

    if (!estado.desde) [estado.desde, estado.hasta] = rango(estado.periodo);

    zona.innerHTML = `
      <form class="admin-filtros reporte-filtros" aria-label="Periodo del reporte">
        <div class="chips-estado" role="group" aria-label="Periodo">
          ${[["hoy", "Hoy"], ["7dias", "7 días"], ["30dias", "30 días"], ["mes", "Este mes"], ["anio", "Este año"]]
            .map(([k, t]) => `<button type="button" class="chip" data-periodo="${k}">${t}</button>`)
            .join("")}
        </div>
        <div class="rango-libre">
          <label>Desde <input type="date" name="desde" required /></label>
          <label>Hasta <input type="date" name="hasta" required /></label>
          <button type="submit" class="btn-admin primario pequeno"><i class="bi bi-funnel" aria-hidden="true"></i> Aplicar</button>
        </div>
        <p class="campo-error" data-error="rango" role="alert"></p>
      </form>
      <div id="contenido-reporte"></div>`;

    const form = zona.querySelector(".reporte-filtros");
    form.elements.desde.value = estado.desde;
    form.elements.hasta.value = estado.hasta;
    form.elements.hasta.max = iso(new Date());
    form.elements.desde.max = iso(new Date());

    form.querySelector(".chips-estado").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-periodo]");
      if (!chip) return;
      estado.periodo = chip.dataset.periodo;
      [estado.desde, estado.hasta] = rango(estado.periodo);
      form.elements.desde.value = estado.desde;
      form.elements.hasta.value = estado.hasta;
      cargar(form);
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const error = form.querySelector('[data-error="rango"]');
      error.textContent = "";
      const { desde, hasta } = form.elements;
      if (!desde.value || !hasta.value) return (error.textContent = "Elige las dos fechas.");
      if (hasta.value < desde.value) return (error.textContent = "La fecha final debe ser igual o posterior a la inicial.");
      estado.periodo = "libre";
      estado.desde = desde.value;
      estado.hasta = hasta.value;
      cargar(form);
    });

    cargar(form);
  }

  async function cargar(form) {
    form.querySelectorAll("[data-periodo]").forEach((c) => {
      c.classList.toggle("activo", c.dataset.periodo === estado.periodo);
      c.setAttribute("aria-pressed", c.dataset.periodo === estado.periodo);
    });
    const caja = document.getElementById("contenido-reporte");
    caja.innerHTML = Admin.cargando("Generando reporte…");
    try {
      const r = await Admin.api(`/admin/reportes?${new URLSearchParams({ desde: estado.desde, hasta: estado.hasta })}`);
      if (!r.ok) {
        const mensaje = r.datos?.errores?.[0]?.mensaje || r.datos?.mensaje || "No se pudo generar el reporte.";
        throw new Error(mensaje);
      }
      ultimo = r.datos.datos;
      pintar(caja, ultimo);
    } catch (error) {
      if (error.message !== "Sin permiso") Admin.errorCarga(caja, error.message, () => cargar(form));
    }
  }

  const fechaLarga = (d) =>
    new Date(`${d}T12:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });

  function tarjeta(titulo, cifra, detalle = "") {
    return `<div class="kpi"><span class="kpi-texto"><span class="kpi-titulo">${esc(titulo)}</span>
      <strong class="kpi-cifra">${esc(cifra)}</strong><span class="kpi-detalle">${esc(detalle)}</span></span></div>`;
  }

  function seccion(id, icono, titulo, contenido, exportar = true) {
    return `<section class="tarjeta-admin reporte-seccion" aria-labelledby="t-${id}">
      <div class="reporte-cabecera">
        <h2 id="t-${id}"><i class="bi ${icono}" aria-hidden="true"></i> ${esc(titulo)}</h2>
        ${exportar ? `<button type="button" class="btn-admin secundario pequeno solo-pantalla" data-csv="${id}"><i class="bi bi-filetype-csv" aria-hidden="true"></i> CSV</button>` : ""}
      </div>
      ${contenido}
    </section>`;
  }

  function tabla(columnas, filas, vacioTexto) {
    if (!filas.length) return Admin.vacio(vacioTexto);
    return `<div class="tabla-envoltura"><table class="tabla-admin">
      <thead><tr>${columnas.map(([t, num]) => `<th scope="col"${num ? ' class="num"' : ""}>${esc(t)}</th>`).join("")}</tr></thead>
      <tbody>${filas
        .map((f) => `<tr>${f.map((celda, i) => `<td data-titulo="${esc(columnas[i][0])}"${columnas[i][1] ? ' class="num"' : ""}>${celda}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></div>`;
  }

  // Gráfico de barras en SVG; si el rango es largo, agrupa por semana o mes
  function grafico(porDia) {
    let puntos = porDia;
    let etiqueta = (p) => {
      const f = new Date(`${p.dia}T12:00:00`);
      return porDia.length <= 10 ? `${DIAS[f.getDay()]} ${f.getDate()}` : `${f.getDate()}/${f.getMonth() + 1}`;
    };
    if (porDia.length > 62) {
      const meses = {};
      porDia.forEach((p) => {
        const k = p.dia.slice(0, 7);
        meses[k] ??= { dia: `${k}-01`, ventas: 0, pedidos: 0 };
        meses[k].ventas += p.ventas;
        meses[k].pedidos += p.pedidos;
      });
      puntos = Object.values(meses);
      etiqueta = (p) => new Date(`${p.dia}T12:00:00`).toLocaleDateString("es-CO", { month: "short" });
    }
    const max = Math.max(...puntos.map((p) => p.ventas), 1);
    const ancho = 900;
    const base = 190;
    const paso = ancho / puntos.length;
    const barra = Math.max(2, paso * 0.62);
    const cadaCuanto = Math.ceil(puntos.length / 15); // no amontonar etiquetas
    return `<svg viewBox="0 0 ${ancho} 230" class="grafico-barras" role="img" aria-label="Ventas del periodo">
      <line x1="0" y1="${base}" x2="${ancho}" y2="${base}" class="eje"></line>
      ${puntos
        .map((p, i) => {
          const h = Math.round((p.ventas / max) * 160);
          const x = i * paso + (paso - barra) / 2;
          return `<g><title>${etiqueta(p)}: ${pesos(p.ventas)} · ${p.pedidos} pedido(s)</title>
            <rect x="${x}" y="${base - h}" width="${barra}" height="${Math.max(h, 2)}" rx="3" class="${p.ventas ? "barra" : "barra vacia"}"></rect>
            ${i % cadaCuanto === 0 ? `<text x="${x + barra / 2}" y="${base + 22}" class="dia">${esc(etiqueta(p))}</text>` : ""}</g>`;
        })
        .join("")}
    </svg>`;
  }

  function pintar(caja, d) {
    const r = d.resumen;
    const totalEstados = d.porEstado.reduce((s, e) => s + e.pedidos, 0) || 1;
    caja.innerHTML = `
      <header class="reporte-titulo">
        <h2>Reporte del ${esc(fechaLarga(d.desde))} al ${esc(fechaLarga(d.hasta))}</h2>
        <p>Generado el ${esc(new Date().toLocaleString("es-CO"))} · Los pedidos cancelados no cuentan como venta.</p>
      </header>

      <section class="kpis" aria-label="Resumen">
        ${tarjeta("Ventas", pesos(r.ventas), `${r.pedidos} pedido(s)`)}
        ${tarjeta("Ticket promedio", pesos(r.ticketPromedio), "Venta promedio por pedido")}
        ${tarjeta("Unidades vendidas", r.unidades, `Descuentos: ${pesos(r.descuentos)}`)}
        ${tarjeta("Cancelados", r.cancelados, "No suman en ventas")}
        ${tarjeta("Clientes nuevos", r.clientesNuevos, "Registrados en el periodo")}
      </section>

      ${seccion("ventas", "bi-bar-chart", "Ventas por día", `${grafico(d.porDia)}`)}

      <div class="dashboard-rejilla reporte-dos">
        ${seccion(
          "estados",
          "bi-receipt",
          "Pedidos por estado",
          d.porEstado.length
            ? `<ul class="barras-horizontales">${d.porEstado
                .map(
                  (e) => `<li><span class="bh-etiqueta">${insignia(e.estado)}</span>
                    <span class="bh-pista"><span style="width:${Math.round((e.pedidos / totalEstados) * 100)}%"></span></span>
                    <strong>${e.pedidos}</strong><small>${pesos(e.total)}</small></li>`,
                )
                .join("")}</ul>`
            : Admin.vacio("Sin pedidos en este periodo."),
        )}
        ${seccion(
          "pagos",
          "bi-credit-card",
          "Métodos de pago",
          tabla(
            [["Método"], ["Pedidos", true], ["Total", true]],
            d.porPago.map((p) => [esc(PAGOS[p.pago] || p.pago), p.pedidos, pesos(p.total)]),
            "Sin ventas en este periodo.",
          ),
        )}
      </div>

      ${seccion(
        "productos",
        "bi-trophy",
        "Productos más vendidos",
        tabla(
          [["#"], ["Producto"], ["Referencia"], ["Unidades", true], ["Ingresos", true]],
          d.productos.map((p, i) => [i + 1, `<strong>${esc(p.nombre)}</strong>`, `<span class="codigo">${esc(p.referencia)}</span>`, p.unidades, pesos(p.ingresos)]),
          "Sin ventas en este periodo.",
        ),
      )}

      <div class="dashboard-rejilla reporte-dos">
        ${seccion(
          "clientes",
          "bi-people",
          "Clientes que más compraron",
          tabla(
            [["Cliente"], ["Pedidos", true], ["Total", true]],
            d.clientes.map((c) => [`<strong>${esc(c.nombre)}</strong><small class="bloque">${esc(c.correo)}</small>`, c.pedidos, pesos(c.total)]),
            "Sin compras en este periodo.",
          ),
        )}
        ${seccion(
          "nuevos",
          "bi-person-plus",
          "Clientes nuevos",
          tabla(
            [["Cliente"], ["Registro"]],
            d.clientesNuevos.map((c) => [`<strong>${esc(c.nombre)}</strong><small class="bloque">${esc(c.correo)}</small>`, esc(c.registro)]),
            "Nadie se registró en este periodo.",
          ),
        )}
      </div>

      ${seccion(
        "stock",
        "bi-exclamation-triangle",
        "Inventario bajo hoy (5 unidades o menos)",
        tabla(
          [["Producto"], ["Referencia"], ["Unidades", true]],
          d.stockBajo.map((p) => [
            esc(p.nombre),
            `<span class="codigo">${esc(p.referencia)}</span>`,
            p.inventario === 0 ? `<span class="insignia insignia-cancelado">Agotado</span>` : p.inventario,
          ]),
          "Todo el inventario está bien.",
        ),
      )}`;

    caja.querySelectorAll("[data-csv]").forEach((b) => b.addEventListener("click", () => exportar(b.dataset.csv)));
  }

  /* ---------- Exportar a CSV (abre en Excel) ----------
     Separador ";" y marca BOM para que Excel en español muestre bien
     las columnas y las tildes. Los montos van como números enteros. */
  function exportar(tipo) {
    if (!ultimo) return;
    const d = ultimo;
    const tablas = {
      ventas: [["Fecha", "Pedidos", "Ventas (COP)"], ...d.porDia.map((p) => [p.dia, p.pedidos, p.ventas])],
      estados: [["Estado", "Pedidos", "Total (COP)"], ...d.porEstado.map((e) => [ETIQUETAS_ESTADO[e.estado] || e.estado, e.pedidos, e.total])],
      pagos: [["Método de pago", "Pedidos", "Total (COP)"], ...d.porPago.map((p) => [PAGOS[p.pago] || p.pago, p.pedidos, p.total])],
      productos: [["Producto", "Referencia", "Unidades", "Ingresos (COP)"], ...d.productos.map((p) => [p.nombre, p.referencia, p.unidades, p.ingresos])],
      clientes: [["Cliente", "Correo", "Pedidos", "Total (COP)"], ...d.clientes.map((c) => [c.nombre, c.correo, c.pedidos, c.total])],
      nuevos: [["Cliente", "Correo", "Fecha de registro"], ...d.clientesNuevos.map((c) => [c.nombre, c.correo, c.registro])],
      stock: [["Producto", "Referencia", "Unidades"], ...d.stockBajo.map((p) => [p.nombre, p.referencia, p.inventario])],
    };
    const celda = (v) => {
      let t = String(v ?? "");
      if (/^[=+\-@]/.test(t)) t = `'${t}`; // Evita que Excel lo ejecute como fórmula
      return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
    };
    const csv = "\uFEFF" + tablas[tipo].map((fila) => fila.map(celda).join(";")).join("\r\n");
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    enlace.download = `zapato-uib-${tipo}-${d.desde}_a_${d.hasta}.csv`;
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
    Admin.aviso("Archivo CSV descargado.");
  }

  Admin.registrar("reportes", { titulo: "Reportes", iniciar });
})();
