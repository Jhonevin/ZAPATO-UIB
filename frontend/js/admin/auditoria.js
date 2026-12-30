/* =========================================================
   ZAPATO UIB – Panel: Auditoría (Paso 20 · módulo 16)
   Registro de solo lectura: quién hizo qué y cuándo.
   API: GET /api/admin/auditoria?entidad=&pagina=
   ========================================================= */
"use strict";

(() => {
  const { esc } = Admin;
  const estado = { entidad: "todas", pagina: 1 };
  const ENTIDADES = { todas: "Todo", producto: "Productos", categoria: "Categorías", pedido: "Pedidos", cliente: "Clientes" };
  const ICONOS = { producto: "bi-box-seam", categoria: "bi-tags", pedido: "bi-receipt", cliente: "bi-person" };
  const ACCIONES = {
    crear: "creó",
    editar: "editó",
    activar: "activó",
    desactivar: "desactivó",
    estado: "cambió el estado de",
    bloquear: "bloqueó a",
    desbloquear: "desbloqueó a",
    "subir-foto": "subió fotos de",
    "ordenar-fotos": "ordenó las fotos de",
    "eliminar-foto": "eliminó una foto de",
  };

  async function iniciar(zona) {
    zona.innerHTML = `
      <p class="admin-nota"><i class="bi bi-shield-check" aria-hidden="true"></i>
        Cada cambio hecho en el panel queda registrado aquí automáticamente. Este registro no se puede editar ni borrar.</p>
      <div class="chips-estado" role="group" aria-label="Filtrar por tipo">${Object.entries(ENTIDADES)
        .map(([k, v]) => `<button type="button" class="chip" data-entidad="${k}">${v}</button>`)
        .join("")}</div>
      <div id="lista-auditoria"></div>`;
    zona.querySelector(".chips-estado").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-entidad]");
      if (!chip) return;
      estado.entidad = chip.dataset.entidad;
      estado.pagina = 1;
      cargarLista();
    });
    cargarLista();
  }

  async function cargarLista() {
    const lista = document.getElementById("lista-auditoria");
    if (!lista) return;
    document.querySelectorAll("[data-entidad]").forEach((c) => {
      c.classList.toggle("activo", c.dataset.entidad === estado.entidad);
      c.setAttribute("aria-pressed", c.dataset.entidad === estado.entidad);
    });
    lista.innerHTML = Admin.cargando("Cargando registro…");

    let datos;
    try {
      const r = await Admin.api(`/admin/auditoria?${new URLSearchParams({ entidad: estado.entidad, pagina: estado.pagina, limite: 15 })}`);
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudo cargar el registro.");
      datos = r.datos.datos;
    } catch (error) {
      if (error.message !== "Sin permiso") Admin.errorCarga(lista, error.message, cargarLista);
      return;
    }

    if (datos.items.length === 0) {
      lista.innerHTML = Admin.vacio("Todavía no hay acciones registradas.", "bi-journal");
      return;
    }

    lista.innerHTML = `<ol class="auditoria-lista">${datos.items
      .map(
        (a) => `<li>
          <span class="auditoria-icono"><i class="bi ${ICONOS[a.entidad] || "bi-dot"}" aria-hidden="true"></i></span>
          <div>
            <p><strong>${esc(a.usuario)}</strong> ${esc(ACCIONES[a.accion] || a.accion)} ${esc(a.entidad)} <span class="codigo">#${esc(a.entidadId)}</span></p>
            ${a.detalle ? `<p class="auditoria-detalle">${esc(a.detalle)}</p>` : ""}
          </div>
          <time>${esc(a.fecha)}</time>
        </li>`,
      )
      .join("")}</ol>`;
    lista.append(
      Admin.paginacion(datos, (p) => {
        estado.pagina = p;
        cargarLista();
      }),
    );
  }

  Admin.registrar("auditoria", { titulo: "Auditoría", iniciar });
})();
