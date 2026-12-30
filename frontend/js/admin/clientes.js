/* =========================================================
   ZAPATO UIB – Panel: Clientes (Paso 20 · módulo 8)
   Lista con búsqueda, historial de pedidos y bloquear/desbloquear.
   ⚠ Las contraseñas nunca llegan al panel (la API no las envía).
   API: /api/admin/clientes  (GET, GET /:id, PATCH /:id/estado)
   ========================================================= */
"use strict";

(() => {
  const { esc, pesos, insignia } = Admin;
  const estado = { q: "", estado: "todos", pagina: 1 };

  async function iniciar(zona) {
    zona.innerHTML = `
      <form class="admin-filtros" role="search" aria-label="Filtrar clientes">
        <label class="campo-busqueda">
          <i class="bi bi-search" aria-hidden="true"></i>
          <span class="visualmente-oculto">Buscar cliente</span>
          <input type="search" name="q" placeholder="Nombre o correo" maxlength="60" value="${esc(estado.q)}" />
        </label>
        <label><span class="visualmente-oculto">Estado</span>
          <select name="estado">
            <option value="todos">Todos</option>
            <option value="activos">Activos</option>
            <option value="bloqueados">Bloqueados</option>
          </select>
        </label>
      </form>
      <div id="lista-clientes"></div>`;

    const filtros = zona.querySelector(".admin-filtros");
    filtros.elements.estado.value = estado.estado;
    filtros.addEventListener("submit", (e) => e.preventDefault());
    filtros.elements.q.addEventListener(
      "input",
      Admin.demorar(() => {
        estado.q = filtros.elements.q.value.trim();
        estado.pagina = 1;
        cargarLista();
      }),
    );
    filtros.elements.estado.addEventListener("change", () => {
      estado.estado = filtros.elements.estado.value;
      estado.pagina = 1;
      cargarLista();
    });
    cargarLista();
  }

  async function cargarLista() {
    const lista = document.getElementById("lista-clientes");
    if (!lista) return;
    lista.innerHTML = Admin.cargando("Cargando clientes…");

    const params = new URLSearchParams({ estado: estado.estado, pagina: estado.pagina, limite: 10 });
    if (estado.q) params.set("q", estado.q);

    let datos;
    try {
      const r = await Admin.api(`/admin/clientes?${params}`);
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudo cargar la lista.");
      datos = r.datos.datos;
    } catch (error) {
      if (error.message !== "Sin permiso") Admin.errorCarga(lista, error.message, cargarLista);
      return;
    }

    if (datos.items.length === 0) {
      lista.innerHTML = Admin.vacio("No hay clientes con esos filtros.", "bi-people");
      return;
    }

    lista.innerHTML = `
      <div class="tabla-envoltura">
        <table class="tabla-admin">
          <thead><tr>
            <th scope="col">Cliente</th><th scope="col">Registro</th><th scope="col" class="num">Pedidos</th>
            <th scope="col" class="num">Total comprado</th><th scope="col">Estado</th><th scope="col"><span class="visualmente-oculto">Acciones</span></th>
          </tr></thead>
          <tbody>${datos.items
            .map(
              (c) => `<tr class="${c.activo ? "" : "fila-inactiva"}">
                <td data-titulo="Cliente"><div class="celda-producto">
                  <span class="admin-avatar claro" aria-hidden="true">${esc(c.nombre.trim()[0]?.toUpperCase() || "?")}</span>
                  <span><strong>${esc(c.nombre)}</strong><small>${esc(c.correo)}</small></span></div></td>
                <td data-titulo="Registro">${esc(c.registro)}</td>
                <td data-titulo="Pedidos" class="num">${c.pedidos}${c.ultimoPedido ? `<small class="bloque">último ${esc(c.ultimoPedido)}</small>` : ""}</td>
                <td data-titulo="Total comprado" class="num">${pesos(c.gastado)}</td>
                <td data-titulo="Estado">${c.activo ? `<span class="insignia insignia-entregado">Activo</span>` : `<span class="insignia insignia-cancelado">Bloqueado</span>`}</td>
                <td class="acciones"><button type="button" class="btn-admin secundario pequeno" data-ver="${c.id}">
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
    lista.querySelectorAll("[data-ver]").forEach((b) => b.addEventListener("click", () => verDetalle(Number(b.dataset.ver))));
  }

  async function verDetalle(id) {
    Admin.abrirDialogo("Cliente", Admin.cargando());
    let c;
    try {
      const r = await Admin.api(`/admin/clientes/${id}`);
      if (!r.ok) throw new Error(r.datos?.mensaje || "Cliente no encontrado.");
      c = r.datos.datos;
    } catch (error) {
      Admin.cerrarDialogo();
      if (error.message !== "Sin permiso") Admin.aviso(error.message, "error");
      return;
    }

    const cuerpo = Admin.abrirDialogo(
      c.nombre,
      `<div class="cliente-cabecera">
        <span class="admin-avatar grande" aria-hidden="true">${esc(c.nombre.trim()[0]?.toUpperCase() || "?")}</span>
        <div><p><strong>${esc(c.correo)}</strong></p><p class="form-ayuda">Registrado el ${esc(c.registro)}</p></div>
        ${c.activo ? `<span class="insignia insignia-entregado">Activo</span>` : `<span class="insignia insignia-cancelado">Bloqueado</span>`}
      </div>
      <div class="kpis compactos">
        <div class="kpi"><span class="kpi-texto"><span class="kpi-titulo">Pedidos</span><strong class="kpi-cifra">${c.pedidos}</strong></span></div>
        <div class="kpi"><span class="kpi-texto"><span class="kpi-titulo">Total comprado</span><strong class="kpi-cifra">${pesos(c.gastado)}</strong></span></div>
      </div>
      <h3>Historial de pedidos</h3>
      ${
        c.historial.length
          ? `<ul class="lista-admin">${c.historial
              .map((p) => `<li><span class="codigo">${esc(p.numero)}<small class="bloque">${esc(p.fecha)}</small></span>${insignia(p.estado)}<strong>${pesos(p.total)}</strong></li>`)
              .join("")}</ul>`
          : Admin.vacio("Este cliente todavía no ha comprado.")
      }
      <p class="admin-nota"><i class="bi bi-lock" aria-hidden="true"></i> La contraseña está cifrada y nunca se muestra en el panel.</p>
      <div class="admin-form-acciones">
        <button type="button" class="btn-admin ${c.activo ? "peligro" : "primario"}" id="cambiar-cliente">
          <i class="bi ${c.activo ? "bi-person-x" : "bi-person-check"}" aria-hidden="true"></i> ${c.activo ? "Bloquear cliente" : "Desbloquear cliente"}</button>
      </div>`,
    );
    cuerpo.querySelector("#cambiar-cliente").addEventListener("click", () => cambiarEstado(c));
  }

  async function cambiarEstado(c) {
    const activo = !c.activo;
    const seguro = await Admin.confirmar(
      activo ? "Desbloquear cliente" : "Bloquear cliente",
      activo
        ? `${c.nombre} podrá volver a iniciar sesión y comprar.`
        : `${c.nombre} no podrá iniciar sesión y su sesión abierta se cerrará. Sus pedidos se conservan.`,
      { boton: activo ? "Desbloquear" : "Bloquear", peligro: !activo },
    );
    if (!seguro) return verDetalle(c.id);
    try {
      const r = await Admin.api(`/admin/clientes/${c.id}/estado`, { metodo: "PATCH", datos: { activo } });
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudo cambiar.");
      Admin.aviso(r.datos.mensaje);
      cargarLista();
      verDetalle(c.id);
    } catch (error) {
      if (error.message !== "Sin permiso") Admin.aviso(error.message, "error");
    }
  }

  Admin.registrar("clientes", { titulo: "Clientes", iniciar });
})();
