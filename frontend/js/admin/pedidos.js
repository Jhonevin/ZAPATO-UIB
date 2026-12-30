/* =========================================================
   ZAPATO UIB – Panel: Pedidos (Paso 20 · módulo 7)
   Lista con filtro por estado y búsqueda, detalle y cambio de estado:
     pendiente → pagado → enviado → entregado   (o cancelado)
   Al cancelar, el servidor devuelve las unidades al inventario.
   API: /api/admin/pedidos  (GET, GET /:numero, PATCH /:numero/estado)
   ========================================================= */
"use strict";

(() => {
  const { esc, pesos, insignia, ETIQUETAS_ESTADO, PAGOS } = Admin;
  const ORDEN = ["pendiente", "pagado", "enviado", "entregado"];
  const estado = { q: "", estado: "todos", pagina: 1 };
  const ENVIOS = { estandar: "Estándar (3 a 5 días hábiles)", express: "Express (1 a 2 días hábiles)" };

  async function iniciar(zona) {
    zona.innerHTML = `
      <div class="chips-estado" role="group" aria-label="Filtrar por estado" id="chips-pedidos"></div>
      <form class="admin-filtros" role="search" aria-label="Buscar pedidos">
        <label class="campo-busqueda">
          <i class="bi bi-search" aria-hidden="true"></i>
          <span class="visualmente-oculto">Buscar pedido</span>
          <input type="search" name="q" placeholder="Número, cliente, correo o ciudad" maxlength="60" value="${esc(estado.q)}" />
        </label>
      </form>
      <div id="lista-pedidos"></div>`;

    const filtros = zona.querySelector(".admin-filtros");
    filtros.addEventListener("submit", (e) => e.preventDefault());
    filtros.elements.q.addEventListener(
      "input",
      Admin.demorar(() => {
        estado.q = filtros.elements.q.value.trim();
        estado.pagina = 1;
        cargarLista();
      }),
    );
    zona.querySelector("#chips-pedidos").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-estado]");
      if (!chip) return;
      estado.estado = chip.dataset.estado;
      estado.pagina = 1;
      cargarLista();
    });

    await cargarLista();
    const pendiente = Admin.recado("abrir-pedido");
    if (pendiente) verDetalle(pendiente);
  }

  function pintarChips(porEstado) {
    const total = Object.values(porEstado).reduce((s, n) => s + n, 0);
    const chips = [["todos", "Todos", total], ...[...ORDEN, "cancelado"].map((e) => [e, ETIQUETAS_ESTADO[e], porEstado[e] || 0])];
    document.getElementById("chips-pedidos").innerHTML = chips
      .map(
        ([clave, texto, n]) => `<button type="button" class="chip ${estado.estado === clave ? "activo" : ""}" data-estado="${clave}"
          aria-pressed="${estado.estado === clave}">${texto} <span>${n}</span></button>`,
      )
      .join("");
  }

  async function cargarLista() {
    const lista = document.getElementById("lista-pedidos");
    if (!lista) return;
    lista.innerHTML = Admin.cargando("Cargando pedidos…");

    const params = new URLSearchParams({ estado: estado.estado, pagina: estado.pagina, limite: 10 });
    if (estado.q) params.set("q", estado.q);

    let datos;
    try {
      const r = await Admin.api(`/admin/pedidos?${params}`);
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudo cargar la lista.");
      datos = r.datos.datos;
    } catch (error) {
      if (error.message !== "Sin permiso") Admin.errorCarga(lista, error.message, cargarLista);
      return;
    }

    pintarChips(datos.porEstado);
    if (datos.items.length === 0) {
      lista.innerHTML = Admin.vacio(estado.q || estado.estado !== "todos" ? "No hay pedidos con esos filtros." : "Todavía no hay pedidos.");
      return;
    }

    lista.innerHTML = `
      <div class="tabla-envoltura">
        <table class="tabla-admin">
          <thead><tr>
            <th scope="col">Pedido</th><th scope="col">Cliente</th><th scope="col">Pago</th>
            <th scope="col" class="num">Und.</th><th scope="col">Estado</th><th scope="col" class="num">Total</th>
            <th scope="col"><span class="visualmente-oculto">Acciones</span></th>
          </tr></thead>
          <tbody>${datos.items
            .map(
              (p) => `<tr>
                <td data-titulo="Pedido"><strong class="codigo">${esc(p.numero)}</strong><small class="bloque">${esc(p.fecha)}</small></td>
                <td data-titulo="Cliente">${esc(p.cliente)}<small class="bloque">${esc(p.ciudad)}</small></td>
                <td data-titulo="Pago">${esc(PAGOS[p.pago] || p.pago)}</td>
                <td data-titulo="Unidades" class="num">${p.unidades}</td>
                <td data-titulo="Estado">${insignia(p.estado)}</td>
                <td data-titulo="Total" class="num"><strong>${pesos(p.total)}</strong></td>
                <td class="acciones"><button type="button" class="btn-admin secundario pequeno" data-ver="${esc(p.numero)}">
                  <i class="bi bi-eye" aria-hidden="true"></i> Ver</button></td>
              </tr>`,
            )
            .join("")}</tbody>
        </table>
      </div>`;
    lista.append(
      Admin.paginacion(datos, (p) => {
        estado.pagina = p;
        cargarLista();
      }),
    );
    lista.querySelectorAll("[data-ver]").forEach((b) => b.addEventListener("click", () => verDetalle(b.dataset.ver)));
  }

  /* ---------- Detalle ---------- */
  async function verDetalle(numero) {
    Admin.abrirDialogo(`Pedido ${numero}`, Admin.cargando(), { ancho: "ancho" });
    let p;
    try {
      const r = await Admin.api(`/admin/pedidos/${encodeURIComponent(numero)}`);
      if (!r.ok) throw new Error(r.datos?.mensaje || "Pedido no encontrado.");
      p = r.datos.datos;
    } catch (error) {
      Admin.cerrarDialogo();
      if (error.message !== "Sin permiso") Admin.aviso(error.message, "error");
      return;
    }

    const d = p.direccion;
    const paso = ORDEN.indexOf(p.estado);
    const linea =
      p.estado === "cancelado"
        ? `<div class="linea-estado cancelado"><i class="bi bi-x-circle" aria-hidden="true"></i> Pedido cancelado · las unidades volvieron al inventario</div>`
        : `<ol class="linea-estado">${ORDEN.map(
            (e, i) => `<li class="${i < paso ? "hecho" : i === paso ? "actual" : ""}" ${i === paso ? 'aria-current="step"' : ""}>
              <span aria-hidden="true">${i < paso ? '<i class="bi bi-check"></i>' : i + 1}</span>${ETIQUETAS_ESTADO[e]}</li>`,
          ).join("")}</ol>`;

    const cuerpo = Admin.abrirDialogo(
      `Pedido ${p.numero}`,
      `${linea}
      <div class="detalle-rejilla">
        <section>
          <h3>Cliente</h3>
          <p><strong>${esc(p.cliente.nombre)}</strong><br />${esc(p.cliente.correo)}<br />${esc(p.cliente.celular)}</p>
          <h3>Entrega</h3>
          <p>${esc(d.direccion)}${d.barrio ? ` · ${esc(d.barrio)}` : ""}<br />${esc(d.ciudad)}, ${esc(d.departamento)}
            ${d.indicaciones ? `<br /><small>${esc(d.indicaciones)}</small>` : ""}</p>
          <p class="detalle-meta"><span><i class="bi bi-truck" aria-hidden="true"></i> ${esc(ENVIOS[p.envio] || p.envio)}</span>
            <span><i class="bi bi-credit-card" aria-hidden="true"></i> ${esc(PAGOS[p.pago] || p.pago)}</span>
            <span><i class="bi bi-calendar3" aria-hidden="true"></i> ${esc(p.fecha)}</span></p>
        </section>
        <section>
          <h3>Productos</h3>
          <ul class="detalle-productos">${p.productos
            .map(
              (x) => `<li><img src="${Admin.imagen(x.imagen)}" alt="" width="44" height="44" />
                <span>${esc(x.nombre)} × ${x.cantidad}<small>Talla ${x.talla} · ${esc(x.color)} · ${pesos(x.unitario)} c/u</small></span>
                <strong>${pesos(x.subtotal)}</strong></li>`,
            )
            .join("")}</ul>
          <dl class="detalle-totales">
            <div><dt>Subtotal</dt><dd>${pesos(p.totales.subtotalNormal)}</dd></div>
            ${p.totales.descuentos ? `<div><dt>Descuentos</dt><dd class="descuento">−${pesos(p.totales.descuentos)}</dd></div>` : ""}
            <div><dt>Envío</dt><dd>${p.totales.envio ? pesos(p.totales.envio) : "Gratis"}</dd></div>
            <div class="total"><dt>Total</dt><dd>${pesos(p.totales.total)}</dd></div>
          </dl>
        </section>
      </div>
      <div class="detalle-acciones">
        <span>Estado actual: ${insignia(p.estado)}</span>
        <div>${
          p.siguientes.length
            ? p.siguientes
                .map(
                  (s) => `<button type="button" class="btn-admin ${s === "cancelado" ? "peligro" : "primario"}" data-nuevo="${s}">
                    <i class="bi ${s === "cancelado" ? "bi-x-circle" : "bi-arrow-right-circle"}" aria-hidden="true"></i>
                    ${s === "cancelado" ? "Cancelar pedido" : `Marcar como ${ETIQUETAS_ESTADO[s].toLowerCase()}`}</button>`,
                )
                .join("")
            : `<span class="form-ayuda">Este pedido ya no cambia de estado.</span>`
        }</div>
      </div>`,
      { ancho: "ancho" },
    );

    cuerpo.querySelectorAll("[data-nuevo]").forEach((b) => b.addEventListener("click", () => cambiarEstado(p, b.dataset.nuevo)));
  }

  async function cambiarEstado(p, nuevo) {
    const cancelar = nuevo === "cancelado";
    const seguro = await Admin.confirmar(
      cancelar ? "Cancelar pedido" : "Cambiar estado",
      cancelar
        ? `¿Cancelar el pedido ${p.numero}? Las unidades volverán al inventario. Esta acción no se puede deshacer.`
        : `¿Marcar el pedido ${p.numero} como "${ETIQUETAS_ESTADO[nuevo]}"?`,
      { boton: cancelar ? "Sí, cancelar pedido" : "Sí, cambiar", peligro: cancelar },
    );
    if (!seguro) return verDetalle(p.numero);

    try {
      const r = await Admin.api(`/admin/pedidos/${encodeURIComponent(p.numero)}/estado`, { metodo: "PATCH", datos: { estado: nuevo } });
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudo cambiar el estado.");
      Admin.aviso(r.datos.mensaje);
      Admin.actualizarPendientes();
      cargarLista();
      verDetalle(p.numero);
    } catch (error) {
      if (error.message !== "Sin permiso") {
        Admin.aviso(error.message, "error");
        verDetalle(p.numero);
      }
    }
  }

  Admin.registrar("pedidos", { titulo: "Pedidos", iniciar });
})();
