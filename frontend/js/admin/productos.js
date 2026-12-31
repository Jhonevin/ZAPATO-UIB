/* =========================================================
   ZAPATO UIB – Panel: Productos e inventario (Paso 20 · módulos 2 y 6)
   Lista con búsqueda y filtros, crear, editar, mostrar/ocultar
   y stock por talla (inventario).
   Paso 21: galería de fotos (subir varias, principal, ordenar, eliminar).
   API: /api/admin/productos  (GET, POST, PUT /:id, PATCH /:id/estado)
        /api/admin/productos/:id/imagenes  (GET, POST, PUT /orden, DELETE /:imagenId)
   ========================================================= */
"use strict";

(() => {
  const { esc, pesos } = Admin;
  const TALLAS = Array.from({ length: 13 }, (_, i) => 34 + i); // 34 a 46
  const COLORES = [
    ["negro", "Negro", "#0D0D0D"],
    ["blanco", "Blanco", "#FFFFFF"],
    ["marron", "Marrón", "#6B3E26"],
    ["beige", "Beige", "#D9C3A5"],
    ["rosado", "Rosado", "#E8A5B5"],
  ];

  const estado = { q: "", estado: "todos", categoria: "", pagina: 1 };
  let opciones = null; // categorías y fotos disponibles (se piden una vez)

  async function cargarOpciones() {
    if (opciones) return opciones;
    const r = await Admin.api("/admin/productos/opciones");
    if (!r.ok) throw new Error("No se pudieron cargar las categorías.");
    opciones = r.datos.datos;
    return opciones;
  }

  /* ---------- Lista ---------- */
  async function iniciar(zona, acciones) {
    acciones.innerHTML = `<button type="button" class="btn-admin primario" id="nuevo-producto">
      <i class="bi bi-plus-lg" aria-hidden="true"></i> <span>Nuevo producto</span></button>`;
    acciones.querySelector("button").addEventListener("click", () => abrirFormulario(null));

    try {
      await cargarOpciones();
    } catch (error) {
      if (error.message !== "Sin permiso") Admin.errorCarga(zona, error.message, () => iniciar(zona, acciones));
      return;
    }

    zona.innerHTML = `
      <form class="admin-filtros" role="search" aria-label="Filtrar productos">
        <label class="campo-busqueda">
          <i class="bi bi-search" aria-hidden="true"></i>
          <span class="visualmente-oculto">Buscar producto</span>
          <input type="search" name="q" placeholder="Buscar por nombre o referencia" maxlength="60" value="${esc(estado.q)}" />
        </label>
        <label><span class="visualmente-oculto">Estado</span>
          <select name="estado">
            <option value="todos">Todos los estados</option>
            <option value="activos">Visibles en la tienda</option>
            <option value="inactivos">Ocultos</option>
            <option value="stock-bajo">Stock bajo (1 a 5)</option>
            <option value="agotados">Agotados</option>
          </select>
        </label>
        <label><span class="visualmente-oculto">Categoría</span>
          <select name="categoria">
            <option value="">Todas las categorías</option>
            ${opciones.categorias.map((c) => `<option value="${c.id}">${esc(c.nombre)}</option>`).join("")}
          </select>
        </label>
      </form>
      <div id="lista-productos"></div>`;

    const filtros = zona.querySelector(".admin-filtros");
    filtros.elements.estado.value = estado.estado;
    filtros.elements.categoria.value = estado.categoria;
    filtros.addEventListener("submit", (e) => e.preventDefault());
    filtros.elements.q.addEventListener(
      "input",
      Admin.demorar(() => {
        estado.q = filtros.elements.q.value.trim();
        estado.pagina = 1;
        cargarLista();
      }),
    );
    filtros.addEventListener("change", (e) => {
      if (e.target.name === "q") return;
      estado[e.target.name] = e.target.value;
      estado.pagina = 1;
      cargarLista();
    });

    await cargarLista();

    // Atajo desde el dashboard ("stock bajo" → editar)
    const pendiente = Admin.recado("abrir-producto");
    if (pendiente) abrirFormulario(Number(pendiente));
  }

  async function cargarLista() {
    const lista = document.getElementById("lista-productos");
    if (!lista) return;
    lista.innerHTML = Admin.cargando("Cargando productos…");

    const params = new URLSearchParams({ estado: estado.estado, pagina: estado.pagina, limite: 10 });
    if (estado.q) params.set("q", estado.q);
    if (estado.categoria) params.set("categoria", estado.categoria);

    let datos;
    try {
      const r = await Admin.api(`/admin/productos?${params}`);
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudo cargar la lista.");
      datos = r.datos.datos;
    } catch (error) {
      if (error.message !== "Sin permiso") Admin.errorCarga(lista, error.message, cargarLista);
      return;
    }

    if (datos.items.length === 0) {
      lista.innerHTML = Admin.vacio("No hay productos con esos filtros.", "bi-search");
      return;
    }

    lista.innerHTML = `
      <div class="tabla-envoltura">
        <table class="tabla-admin">
          <thead><tr>
            <th scope="col">Producto</th><th scope="col">Categoría</th><th scope="col" class="num">Precio</th>
            <th scope="col" class="num">Inventario</th><th scope="col">En tienda</th><th scope="col"><span class="visualmente-oculto">Acciones</span></th>
          </tr></thead>
          <tbody>${datos.items.map(fila).join("")}</tbody>
        </table>
      </div>`;
    lista.append(
      Admin.paginacion(datos, (p) => {
        estado.pagina = p;
        cargarLista();
      }),
    );

    lista.querySelectorAll("[data-editar]").forEach((b) => b.addEventListener("click", () => abrirFormulario(Number(b.dataset.editar))));
    lista.querySelectorAll("[data-visible]").forEach((c) => c.addEventListener("change", () => cambiarVisible(c)));
  }

  function fila(p) {
    const stock =
      p.inventario === 0
        ? `<span class="insignia insignia-cancelado">Agotado</span>`
        : p.inventario <= 5
          ? `<span class="insignia insignia-pendiente">${p.inventario} und.</span>`
          : `${p.inventario} und.`;
    return `<tr class="${p.activo ? "" : "fila-inactiva"}">
      <td data-titulo="Producto">
        <div class="celda-producto">
          <img src="${Admin.imagen(p.imagen)}" alt="" width="48" height="48" loading="lazy" />
          <span><strong>${esc(p.nombre)}</strong><small>${esc(p.referencia)}</small></span>
        </div>
      </td>
      <td data-titulo="Categoría">${esc(p.categoria)}<small class="bloque">${p.genero === "hombre" ? "Hombre" : "Mujer"}</small></td>
      <td data-titulo="Precio" class="num">
        ${p.precioOferta ? `<strong>${pesos(p.precioOferta)}</strong><small class="tachado bloque">${pesos(p.precio)}</small>` : pesos(p.precio)}
      </td>
      <td data-titulo="Inventario" class="num">${stock}</td>
      <td data-titulo="En tienda">
        <label class="interruptor">
          <input type="checkbox" data-visible="${p.id}" ${p.activo ? "checked" : ""} aria-label="Mostrar ${esc(p.nombre)} en la tienda" />
          <span aria-hidden="true"></span>
        </label>
      </td>
      <td class="acciones"><button type="button" class="btn-admin secundario pequeno" data-editar="${p.id}">
        <i class="bi bi-pencil" aria-hidden="true"></i> Editar</button></td>
    </tr>`;
  }

  async function cambiarVisible(casilla) {
    casilla.disabled = true;
    const activo = casilla.checked;
    try {
      const r = await Admin.api(`/admin/productos/${casilla.dataset.visible}/estado`, { metodo: "PATCH", datos: { activo } });
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudo cambiar.");
      Admin.aviso(r.datos.mensaje);
      casilla.closest("tr").classList.toggle("fila-inactiva", !activo);
    } catch (error) {
      casilla.checked = !activo;
      if (error.message !== "Sin permiso") Admin.aviso(error.message, "error");
    } finally {
      casilla.disabled = false;
    }
  }

  /* ---------- Formulario (crear / editar) ---------- */
  async function abrirFormulario(id) {
    let p = {
      referencia: "",
      nombre: "",
      descripcion: "",
      genero: "hombre",
      categoriaId: opciones?.categorias[0]?.id,
      precio: "",
      precioOferta: "",
      nuevo: true,
      destacado: false,
      activo: true,
      tallas: [],
      colores: [],
      imagen: "",
    };
    if (id) {
      Admin.abrirDialogo("Editar producto", Admin.cargando(), { ancho: "ancho" });
      try {
        const r = await Admin.api(`/admin/productos/${id}`);
        if (!r.ok) throw new Error(r.datos?.mensaje || "No se encontró el producto.");
        p = r.datos.datos;
      } catch (error) {
        Admin.cerrarDialogo();
        if (error.message !== "Sin permiso") Admin.aviso(error.message, "error");
        return;
      }
    }

    const stock = Object.fromEntries(p.tallas.map((t) => [t.talla, t.stock]));
    const extra = p.tallas.filter((t) => !TALLAS.includes(t.talla)); // tallas fuera de 34–46
    const coloresElegidos = new Set(p.colores.map((c) => c.color || c));

    const cuerpo = Admin.abrirDialogo(
      id ? `Editar: ${p.nombre}` : "Nuevo producto",
      `<form class="form-admin" novalidate>
        <div class="form-columnas">
          <fieldset>
            <legend>Datos básicos</legend>
            <div class="form-fila dos">
              ${campo("referencia", "Referencia", `<input name="referencia" maxlength="20" required value="${esc(p.referencia)}" placeholder="UIB-H005" autocomplete="off" />`)}
              ${campo("nombre", "Nombre", `<input name="nombre" maxlength="80" required value="${esc(p.nombre)}" placeholder="UIB Trail Black" />`)}
            </div>
            ${campo("descripcion", "Descripción", `<textarea name="descripcion" rows="3" maxlength="1000" required>${esc(p.descripcion)}</textarea>`)}
            <div class="form-fila dos">
              ${campo("genero", "Género", `<select name="genero"><option value="hombre">Hombre</option><option value="mujer">Mujer</option></select>`)}
              ${campo(
                "categoriaId",
                "Categoría",
                `<select name="categoriaId">${opciones.categorias
                  .map((c) => `<option value="${c.id}">${esc(c.nombre)}${c.activo ? "" : " (desactivada)"}</option>`)
                  .join("")}</select>`,
              )}
            </div>
            <div class="form-fila dos">
              ${campo("precio", "Precio normal (COP)", `<input name="precio" type="number" min="1000" step="100" required value="${esc(p.precio)}" placeholder="219900" />`)}
              ${campo("precioOferta", "Precio de oferta (opcional)", `<input name="precioOferta" type="number" min="1000" step="100" value="${esc(p.precioOferta || "")}" placeholder="Vacío = sin oferta" />`)}
            </div>
            <div class="form-casillas">
              <label><input type="checkbox" name="activo" ${p.activo ? "checked" : ""} /> Visible en la tienda</label>
              <label><input type="checkbox" name="nuevo" ${p.nuevo ? "checked" : ""} /> Marcar como "Nuevo"</label>
              <label><input type="checkbox" name="destacado" ${p.destacado ? "checked" : ""} /> Destacado en el inicio</label>
            </div>
          </fieldset>

          <fieldset>
            ${
              id
                ? `<legend>Fotos</legend><div id="galeria-fotos" class="galeria-admin">${Admin.cargando("Cargando fotos…")}</div>`
                : `<legend>Foto principal</legend>
            <div class="form-foto">
              <img src="${Admin.imagen(p.imagen)}" alt="Vista previa" width="96" height="96" id="vista-foto" />
              ${campo(
                "imagen",
                "Elige una foto",
                `<select name="imagen"><option value="">Selecciona…</option>${opciones.imagenes
                  .map((u) => `<option value="${esc(u)}">${esc(u.split("/").pop())}</option>`)
                  .join("")}</select>`,
              )}
            </div>
            <p class="form-ayuda"><i class="bi bi-info-circle" aria-hidden="true"></i> Al crear el producto podrás subir tus propias fotos.</p>`
            }

            <h3 class="legend-interno">Colores</h3>
            <div class="form-colores" data-error-grupo="colores">
              ${COLORES.map(
                ([clave, nombre, hex]) => `<label class="opcion-color">
                  <input type="checkbox" name="colores" value="${clave}" ${coloresElegidos.has(clave) ? "checked" : ""} />
                  <span class="muestra" style="background:${hex}" aria-hidden="true"></span> ${nombre}</label>`,
              ).join("")}
            </div>
            <p class="campo-error" data-error="colores"></p>
          </fieldset>
        </div>

        <fieldset>
          <legend>Inventario por talla</legend>
          <p class="form-ayuda">Escribe las unidades de cada talla. Deja vacío si no se vende esa talla; 0 = agotada.</p>
          <div class="form-tallas">
            ${TALLAS.map(
              (t) => `<label class="talla-stock"><span>${t}</span>
                <input type="number" min="0" max="9999" inputmode="numeric" name="stock-${t}" value="${stock[t] ?? ""}" aria-label="Stock talla ${t}" /></label>`,
            ).join("")}
          </div>
          ${extra.length ? `<p class="form-ayuda">Se conservan también: ${extra.map((t) => `talla ${t.talla} (${t.stock})`).join(", ")}</p>` : ""}
          <p class="form-total" id="total-stock"></p>
          <p class="campo-error" data-error="tallas"></p>
        </fieldset>

        <p class="campo-error general" data-error="general" role="alert"></p>
        <div class="admin-form-acciones">
          <button type="button" class="btn-admin secundario" data-cancelar>Cancelar</button>
          <button type="submit" class="btn-admin primario"><i class="bi bi-check-lg" aria-hidden="true"></i> ${id ? "Guardar cambios" : "Crear producto"}</button>
        </div>
      </form>`,
      { ancho: "ancho" },
    );

    const form = cuerpo.querySelector("form");
    form.elements.genero.value = p.genero;
    form.elements.categoriaId.value = p.categoriaId;
    if (id) {
      iniciarGaleria(id, document.getElementById("galeria-fotos"));
    } else {
      form.elements.imagen.value = p.imagen || "";
      form.elements.imagen.addEventListener("change", () => {
        document.getElementById("vista-foto").src = Admin.imagen(form.elements.imagen.value);
      });
    }
    const totalStock = () => {
      const total = TALLAS.reduce((s, t) => s + (Number(form.elements[`stock-${t}`].value) || 0), 0) + extra.reduce((s, t) => s + t.stock, 0);
      document.getElementById("total-stock").textContent = `Total en inventario: ${total} unidades`;
    };
    form.addEventListener("input", (e) => e.target.name?.startsWith("stock-") && totalStock());
    totalStock();
    form.querySelector("[data-cancelar]").addEventListener("click", Admin.cerrarDialogo);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      guardar(form, id, extra);
    });
    form.elements.referencia.focus();
  }

  function campo(nombre, etiqueta, control) {
    return `<label class="campo"><span>${etiqueta}</span>${control.replace(/^<(\w+)/, `<$1 id="f-${nombre}"`)}
      <small class="campo-error" data-error="${nombre}"></small></label>`;
  }

  async function guardar(form, id, extra) {
    Admin.limpiarErrores(form);
    const el = form.elements;
    const datos = {
      referencia: el.referencia.value.trim().toUpperCase(),
      nombre: el.nombre.value.trim(),
      descripcion: el.descripcion.value.trim(),
      genero: el.genero.value,
      categoriaId: Number(el.categoriaId.value),
      precio: Number(el.precio.value),
      precioOferta: el.precioOferta.value ? Number(el.precioOferta.value) : null,
      nuevo: el.nuevo.checked,
      destacado: el.destacado.checked,
      activo: el.activo.checked,
      colores: [...form.querySelectorAll('[name="colores"]:checked')].map((c) => c.value),
      tallas: [
        ...TALLAS.filter((t) => el[`stock-${t}`].value !== "").map((t) => ({ talla: t, stock: Number(el[`stock-${t}`].value) })),
        ...extra,
      ],
      imagen: el.imagen?.value || undefined, // Solo al crear (al editar se usa la galería)
    };

    // Revisión rápida en el navegador (el servidor revisa todo otra vez)
    const errores = [];
    if (!/^[A-Z0-9-]{3,20}$/.test(datos.referencia)) errores.push({ campo: "referencia", mensaje: "Usa 3 a 20 letras, números o guiones." });
    if (datos.nombre.length < 3) errores.push({ campo: "nombre", mensaje: "Escribe el nombre (mínimo 3 letras)." });
    if (datos.descripcion.length < 10) errores.push({ campo: "descripcion", mensaje: "Escribe una descripción (mínimo 10 caracteres)." });
    if (!(datos.precio >= 1000)) errores.push({ campo: "precio", mensaje: "Escribe el precio, sin puntos." });
    if (datos.precioOferta && datos.precioOferta >= datos.precio) errores.push({ campo: "precioOferta", mensaje: "Debe ser menor que el precio normal." });
    if (!datos.colores.length) errores.push({ campo: "colores", mensaje: "Elige al menos un color." });
    if (!datos.tallas.length) errores.push({ campo: "tallas", mensaje: "Escribe el stock de al menos una talla." });
    if (!id && !datos.imagen) errores.push({ campo: "imagen", mensaje: "Elige una foto." });
    if (errores.length) return Admin.mostrarErrores(form, errores);

    const boton = form.querySelector('[type="submit"]');
    boton.disabled = true;
    try {
      const r = await Admin.api(id ? `/admin/productos/${id}` : "/admin/productos", { metodo: id ? "PUT" : "POST", datos });
      if (!r.ok) {
        if (r.datos?.errores) Admin.mostrarErrores(form, r.datos.errores);
        form.querySelector('[data-error="general"]').textContent = r.datos?.mensaje || "No se pudo guardar.";
        return;
      }
      Admin.cerrarDialogo();
      Admin.aviso(id ? r.datos.mensaje : `${r.datos.mensaje} Ahora puedes subir sus fotos.`);
      opciones = null; // por si cambió el conteo de categorías
      await cargarOpciones();
      cargarLista();
      if (!id) abrirFormulario(r.datos.datos.id); // Recién creado: se abre para subir fotos
    } catch (error) {
      if (error.message !== "Sin permiso") form.querySelector('[data-error="general"]').textContent = error.message;
    } finally {
      boton.disabled = false;
    }
  }

  /* ---------- Galería de fotos (Paso 21) ---------- */
  const TIPOS = ["image/jpeg", "image/png", "image/webp"];
  const MAX_MB = 3;
  const MAX_FOTOS = 6;

  async function iniciarGaleria(productoId, caja) {
    try {
      const r = await Admin.api(`/admin/productos/${productoId}/imagenes`);
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudieron cargar las fotos.");
      pintarGaleria(productoId, caja, r.datos.datos);
    } catch (error) {
      if (error.message !== "Sin permiso") Admin.errorCarga(caja, error.message, () => iniciarGaleria(productoId, caja));
    }
  }

  function pintarGaleria(productoId, caja, fotos) {
    const libres = MAX_FOTOS - fotos.length;
    caja.innerHTML = `
      <ul class="galeria-fotos" aria-label="Fotos del producto (la primera es la principal)">
        ${fotos
          .map(
            (f, i) => `<li class="${i === 0 ? "principal" : ""}">
              <img src="${Admin.imagen(f.miniatura)}" alt="Foto ${i + 1}" width="120" height="120" />
              ${i === 0 ? `<span class="etiqueta-principal"><i class="bi bi-star-fill" aria-hidden="true"></i> Principal</span>` : ""}
              <div class="galeria-botones">
                ${i > 0 ? `<button type="button" class="admin-icono" data-principal="${f.id}" title="Usar como principal" aria-label="Usar foto ${i + 1} como principal"><i class="bi bi-star" aria-hidden="true"></i></button>` : ""}
                ${i > 0 ? `<button type="button" class="admin-icono" data-mover="${i}" data-dir="-1" title="Mover a la izquierda" aria-label="Mover foto ${i + 1} antes"><i class="bi bi-arrow-left" aria-hidden="true"></i></button>` : ""}
                ${i < fotos.length - 1 ? `<button type="button" class="admin-icono" data-mover="${i}" data-dir="1" title="Mover a la derecha" aria-label="Mover foto ${i + 1} después"><i class="bi bi-arrow-right" aria-hidden="true"></i></button>` : ""}
                <button type="button" class="admin-icono peligro" data-borrar="${f.id}" title="Eliminar" aria-label="Eliminar foto ${i + 1}"><i class="bi bi-trash" aria-hidden="true"></i></button>
              </div>
            </li>`,
          )
          .join("")}
      </ul>
      ${
        libres > 0
          ? `<label class="zona-subida" tabindex="-1">
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple class="visualmente-oculto" />
              <i class="bi bi-cloud-arrow-up" aria-hidden="true"></i>
              <span><strong>Elige fotos</strong> o arrástralas aquí</span>
              <small>JPG, PNG o WebP · máximo ${MAX_MB} MB cada una · puedes agregar ${libres} más</small>
            </label>
            <div class="subida-previa" hidden></div>`
          : `<p class="form-ayuda">Este producto ya tiene el máximo de ${MAX_FOTOS} fotos.</p>`
      }
      <p class="campo-error" data-error="fotos" role="alert"></p>`;

    const orden = fotos.map((f) => f.id);
    caja.querySelectorAll("[data-principal]").forEach((b) =>
      b.addEventListener("click", () => guardarOrden(productoId, caja, [Number(b.dataset.principal), ...orden.filter((x) => x !== Number(b.dataset.principal))])),
    );
    caja.querySelectorAll("[data-mover]").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.dataset.mover);
        const j = i + Number(b.dataset.dir);
        const nuevo = [...orden];
        [nuevo[i], nuevo[j]] = [nuevo[j], nuevo[i]];
        guardarOrden(productoId, caja, nuevo);
      }),
    );
    caja.querySelectorAll("[data-borrar]").forEach((b) => b.addEventListener("click", () => borrarFoto(productoId, caja, Number(b.dataset.borrar), fotos.length)));

    const zona = caja.querySelector(".zona-subida");
    if (!zona) return;
    const input = zona.querySelector("input");
    input.addEventListener("change", () => prepararSubida(productoId, caja, [...input.files], libres));
    ["dragenter", "dragover"].forEach((t) =>
      zona.addEventListener(t, (e) => {
        e.preventDefault();
        zona.classList.add("arrastrando");
      }),
    );
    ["dragleave", "drop"].forEach((t) => zona.addEventListener(t, () => zona.classList.remove("arrastrando")));
    zona.addEventListener("drop", (e) => {
      e.preventDefault();
      prepararSubida(productoId, caja, [...e.dataTransfer.files], libres);
    });
  }

  // Revisa las fotos en el navegador y muestra las vistas previas antes de subir
  function prepararSubida(productoId, caja, archivos, libres) {
    const error = caja.querySelector('[data-error="fotos"]');
    error.textContent = "";
    if (!archivos.length) return;

    const problemas = [];
    const validos = archivos.filter((a) => {
      if (!TIPOS.includes(a.type)) return problemas.push(`"${a.name}" no es JPG, PNG ni WebP.`) && false;
      if (a.size > MAX_MB * 1024 * 1024) return problemas.push(`"${a.name}" pesa más de ${MAX_MB} MB.`) && false;
      return true;
    });
    if (validos.length > libres) {
      problemas.push(`Solo puedes agregar ${libres} foto(s) más: se tomarán las primeras.`);
      validos.length = libres;
    }
    error.textContent = problemas.join(" ");
    if (!validos.length) return;

    const previa = caja.querySelector(".subida-previa");
    const urls = validos.map((a) => URL.createObjectURL(a));
    previa.hidden = false;
    previa.innerHTML = `
      <ul class="galeria-fotos previa">${validos
        .map((a, i) => `<li><img src="${urls[i]}" alt="Vista previa de ${esc(a.name)}" width="120" height="120" />
          <small>${esc(a.name)} · ${(a.size / 1024 / 1024).toFixed(1)} MB</small></li>`)
        .join("")}</ul>
      <div class="barra-progreso" hidden><span></span></div>
      <div class="admin-form-acciones">
        <button type="button" class="btn-admin secundario pequeno" data-descartar>Descartar</button>
        <button type="button" class="btn-admin primario pequeno" data-subir><i class="bi bi-upload" aria-hidden="true"></i>
          Subir ${validos.length} foto${validos.length === 1 ? "" : "s"}</button>
      </div>`;
    const limpiar = () => urls.forEach((u) => URL.revokeObjectURL(u));
    previa.querySelector("[data-descartar]").addEventListener("click", () => {
      limpiar();
      previa.hidden = true;
      previa.innerHTML = "";
      caja.querySelector(".zona-subida input").value = "";
    });
    previa.querySelector("[data-subir]").addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      previa.querySelector("[data-descartar]").disabled = true;
      const fotos = await subir(productoId, validos, previa.querySelector(".barra-progreso"), error);
      limpiar();
      if (fotos) pintarGaleria(productoId, caja, fotos);
      else {
        previa.querySelector("[data-subir]").disabled = false;
        previa.querySelector("[data-descartar]").disabled = false;
      }
    });
  }

  // XMLHttpRequest permite mostrar el avance de la subida (fetch todavía no)
  function subir(productoId, archivos, barra, error) {
    return new Promise((resolver) => {
      const datos = new FormData();
      archivos.forEach((a) => datos.append("imagenes", a));
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${window.apiUIB.base}/admin/productos/${productoId}/imagenes`);
      xhr.withCredentials = true; // Envía la cookie de sesión
      xhr.setRequestHeader("X-Solicitud-UIB", "1"); // Protección CSRF (Paso 23)
      xhr.responseType = "json";
      barra.hidden = false;
      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable) barra.firstElementChild.style.width = `${Math.round((e.loaded / e.total) * 100)}%`;
      });
      xhr.addEventListener("load", () => {
        const r = xhr.response || {};
        if (xhr.status === 401 || xhr.status === 403) return Admin.api(`/admin/productos/${productoId}/imagenes`).catch(() => resolver(null));
        if (xhr.status >= 200 && xhr.status < 300 && r.ok) {
          Admin.aviso(r.mensaje);
          cargarLista();
          return resolver(r.datos);
        }
        error.textContent = r.mensaje || "No se pudieron subir las fotos.";
        barra.hidden = true;
        resolver(null);
      });
      xhr.addEventListener("error", () => {
        error.textContent = "No pudimos conectar con el servidor. Intenta de nuevo.";
        barra.hidden = true;
        resolver(null);
      });
      xhr.send(datos);
    });
  }

  async function guardarOrden(productoId, caja, ids) {
    caja.classList.add("ocupada");
    try {
      const r = await Admin.api(`/admin/productos/${productoId}/imagenes/orden`, { metodo: "PUT", datos: { ids } });
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudo guardar el orden.");
      Admin.aviso(r.datos.mensaje);
      pintarGaleria(productoId, caja, r.datos.datos);
      cargarLista();
    } catch (error) {
      if (error.message !== "Sin permiso") caja.querySelector('[data-error="fotos"]').textContent = error.message;
    } finally {
      caja.classList.remove("ocupada");
    }
  }

  async function borrarFoto(productoId, caja, imagenId, total) {
    const error = caja.querySelector('[data-error="fotos"]');
    if (total === 1) {
      error.textContent = "El producto debe tener al menos una foto. Sube otra antes de borrar esta.";
      return;
    }
    // Confirmación dentro de la galería (la ventana ya está ocupada por el formulario)
    const boton = caja.querySelector(`[data-borrar="${imagenId}"]`);
    if (boton.dataset.confirmar !== "si") {
      boton.dataset.confirmar = "si";
      boton.classList.add("confirmando");
      boton.setAttribute("aria-label", "Toca otra vez para confirmar");
      boton.title = "Toca otra vez para eliminar";
      error.textContent = "Toca otra vez la papelera para eliminar la foto.";
      setTimeout(() => {
        if (!boton.isConnected) return;
        boton.dataset.confirmar = "";
        boton.classList.remove("confirmando");
      }, 4000);
      return;
    }
    caja.classList.add("ocupada");
    try {
      const r = await Admin.api(`/admin/productos/${productoId}/imagenes/${imagenId}`, { metodo: "DELETE" });
      if (!r.ok) throw new Error(r.datos?.mensaje || "No se pudo eliminar la foto.");
      Admin.aviso(r.datos.mensaje);
      pintarGaleria(productoId, caja, r.datos.datos);
      cargarLista();
    } catch (e) {
      if (e.message !== "Sin permiso") error.textContent = e.message;
    } finally {
      caja.classList.remove("ocupada");
    }
  }

  Admin.registrar("productos", { titulo: "Productos e inventario", iniciar });
})();
