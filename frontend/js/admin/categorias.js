/* =========================================================
   ZAPATO UIB – Panel: Categorías (Paso 20 · módulo 3)
   Crear, renombrar, ordenar y activar/desactivar.
   Al desactivar una categoría, sus productos dejan de verse en la tienda.
   API: /api/admin/categorias  (GET, POST, PUT /:id, PATCH /:id/estado)
   ========================================================= */
"use strict";

(() => {
  const { esc } = Admin;
  let categorias = [];

  async function iniciar(zona, acciones) {
    acciones.innerHTML = `<button type="button" class="btn-admin primario" id="nueva-categoria">
      <i class="bi bi-plus-lg" aria-hidden="true"></i> <span>Nueva categoría</span></button>`;
    acciones.querySelector("button").addEventListener("click", () => abrirFormulario(null));

    try {
      const r = await Admin.api("/admin/categorias");
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudieron cargar las categorías.");
      categorias = r.datos.datos;
    } catch (error) {
      if (error.message !== "Sin permiso") Admin.errorCarga(zona, error.message, () => iniciar(zona, acciones));
      return;
    }
    pintar(zona);
  }

  function pintar(zona = document.getElementById("admin-contenido")) {
    zona.innerHTML = `
      <p class="admin-nota"><i class="bi bi-info-circle" aria-hidden="true"></i>
        La <strong>clave</strong> se crea con el nombre y no cambia, porque la usan las direcciones de la tienda.
        El <strong>orden</strong> define cómo aparecen en los filtros.</p>
      <div class="tabla-envoltura">
        <table class="tabla-admin">
          <thead><tr>
            <th scope="col" class="num">Orden</th><th scope="col">Nombre</th><th scope="col">Clave</th>
            <th scope="col" class="num">Productos</th><th scope="col">Activa</th><th scope="col"><span class="visualmente-oculto">Acciones</span></th>
          </tr></thead>
          <tbody>${categorias
            .map(
              (c) => `<tr class="${c.activo ? "" : "fila-inactiva"}">
                <td data-titulo="Orden" class="num">${c.orden}</td>
                <td data-titulo="Nombre"><strong>${esc(c.nombre)}</strong></td>
                <td data-titulo="Clave"><code>${esc(c.slug)}</code></td>
                <td data-titulo="Productos" class="num">${c.activos} visibles · ${c.productos} en total</td>
                <td data-titulo="Activa">
                  <label class="interruptor">
                    <input type="checkbox" data-activa="${c.id}" ${c.activo ? "checked" : ""} aria-label="Categoría ${esc(c.nombre)} activa" />
                    <span aria-hidden="true"></span>
                  </label>
                </td>
                <td class="acciones"><button type="button" class="btn-admin secundario pequeno" data-editar="${c.id}">
                  <i class="bi bi-pencil" aria-hidden="true"></i> Editar</button></td>
              </tr>`,
            )
            .join("")}</tbody>
        </table>
      </div>`;

    zona.querySelectorAll("[data-editar]").forEach((b) =>
      b.addEventListener("click", () => abrirFormulario(categorias.find((c) => c.id === Number(b.dataset.editar)))),
    );
    zona.querySelectorAll("[data-activa]").forEach((c) => c.addEventListener("change", () => cambiarEstado(c)));
  }

  async function cambiarEstado(casilla) {
    const activo = casilla.checked;
    const categoria = categorias.find((c) => c.id === Number(casilla.dataset.activa));
    if (!activo && categoria.activos > 0) {
      const seguro = await Admin.confirmar(
        "Desactivar categoría",
        `"${categoria.nombre}" tiene ${categoria.activos} producto(s) visibles. Dejarán de verse en la tienda hasta que la vuelvas a activar.`,
        { boton: "Desactivar", peligro: true },
      );
      if (!seguro) {
        casilla.checked = true;
        return;
      }
    }
    casilla.disabled = true;
    try {
      const r = await Admin.api(`/admin/categorias/${categoria.id}/estado`, { metodo: "PATCH", datos: { activo } });
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudo cambiar.");
      categorias = r.datos.datos;
      Admin.aviso(r.datos.mensaje);
      pintar();
    } catch (error) {
      casilla.checked = !activo;
      casilla.disabled = false;
      if (error.message !== "Sin permiso") Admin.aviso(error.message, "error");
    }
  }

  function abrirFormulario(c) {
    const siguiente = Math.max(0, ...categorias.map((x) => x.orden)) + 1;
    const cuerpo = Admin.abrirDialogo(
      c ? `Editar categoría: ${c.nombre}` : "Nueva categoría",
      `<form class="form-admin" novalidate>
        <label class="campo"><span>Nombre</span>
          <input name="nombre" id="f-cat-nombre" maxlength="40" required value="${esc(c?.nombre || "")}" placeholder="Botas" />
          <small class="campo-error" data-error="nombre"></small></label>
        <label class="campo"><span>Orden (0 a 99)</span>
          <input name="orden" type="number" min="0" max="99" value="${c ? c.orden : siguiente}" />
          <small class="campo-error" data-error="orden"></small></label>
        ${c ? `<p class="form-ayuda">Clave: <code>${esc(c.slug)}</code> (no cambia)</p>` : `<p class="form-ayuda">La clave se crea sola a partir del nombre.</p>`}
        <p class="campo-error general" data-error="general" role="alert"></p>
        <div class="admin-form-acciones">
          <button type="button" class="btn-admin secundario" data-cancelar>Cancelar</button>
          <button type="submit" class="btn-admin primario"><i class="bi bi-check-lg" aria-hidden="true"></i> ${c ? "Guardar" : "Crear categoría"}</button>
        </div>
      </form>`,
      { ancho: "estrecho" },
    );
    const form = cuerpo.querySelector("form");
    form.querySelector("[data-cancelar]").addEventListener("click", Admin.cerrarDialogo);
    form.elements.nombre.focus();
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      Admin.limpiarErrores(form);
      const datos = { nombre: form.elements.nombre.value.trim(), orden: Number(form.elements.orden.value) || 0 };
      if (datos.nombre.length < 3) return Admin.mostrarErrores(form, [{ campo: "nombre", mensaje: "Escribe el nombre (mínimo 3 letras)." }]);

      const boton = form.querySelector('[type="submit"]');
      boton.disabled = true;
      try {
        const r = await Admin.api(c ? `/admin/categorias/${c.id}` : "/admin/categorias", { metodo: c ? "PUT" : "POST", datos });
        if (!r.ok) {
          if (r.datos?.errores) Admin.mostrarErrores(form, r.datos.errores);
          form.querySelector('[data-error="general"]').textContent = r.datos?.mensaje || "No se pudo guardar.";
          return;
        }
        categorias = r.datos.datos;
        Admin.cerrarDialogo();
        Admin.aviso(r.datos.mensaje);
        pintar();
      } catch (error) {
        if (error.message !== "Sin permiso") form.querySelector('[data-error="general"]').textContent = error.message;
      } finally {
        boton.disabled = false;
      }
    });
  }

  Admin.registrar("categorias", { titulo: "Categorías", iniciar });
})();
