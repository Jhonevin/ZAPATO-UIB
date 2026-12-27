/* =========================================================
   ZAPATO UIB – Checkout y confirmación del pedido
   - pages/checkout.html: datos de contacto, dirección, envío y pago
   - pages/confirmacion.html: muestra el pedido confirmado
   ⚠ Pago SIMULADO (punto 3.7 del documento): nunca se piden ni
     se guardan datos de tarjetas.
   Paso 18: el pedido se crea en MySQL (POST /api/pedidos). Se necesita
   sesión iniciada; el servidor recalcula precios, envío, total y stock.
   Depende de: componentes.js, catalogo.js y carrito.js
   ========================================================= */
"use strict";

const METODOS_PAGO = {
  demo: "Pago de demostración",
  transferencia: "Transferencia bancaria",
  contraentrega: "Pago contra entrega",
};

const DEPARTAMENTOS = [
  "Amazonas", "Antioquia", "Arauca", "Atlántico", "Bogotá D.C.", "Bolívar", "Boyacá", "Caldas",
  "Caquetá", "Casanare", "Cauca", "Cesar", "Chocó", "Córdoba", "Cundinamarca", "Guainía",
  "Guaviare", "Huila", "La Guajira", "Magdalena", "Meta", "Nariño", "Norte de Santander",
  "Putumayo", "Quindío", "Risaralda", "San Andrés y Providencia", "Santander", "Sucre",
  "Tolima", "Valle del Cauca", "Vaupés", "Vichada",
];

const ERRORES_CHECKOUT = {
  nombre: "Escribe tu nombre (mínimo 2 letras).",
  apellido: "Escribe tu apellido (mínimo 2 letras).",
  correo: "Escribe un correo válido, por ejemplo nombre@correo.com.",
  celular: "Escribe un celular de 10 dígitos que empiece por 3.",
  departamento: "Selecciona el departamento.",
  ciudad: "Escribe la ciudad o municipio.",
  direccion: "Escribe la dirección completa (mínimo 5 caracteres).",
};

document.addEventListener("DOMContentLoaded", async () => {
  if (typeof Carrito === "undefined") {
    console.error("ZAPATO UIB: falta js/carrito.js antes de js/checkout.js");
    return;
  }

  if (document.getElementById("form-checkout")) {
    // Para comprar hay que iniciar sesión (el pedido queda en tu cuenta)
    let usuario;
    try {
      usuario = await Carrito.iniciar();
      if (Carrito.leer().length > 0) await cargarCatalogo();
    } catch {
      mostrarErrorCarga(document.getElementById("checkout-contenido"), () => location.reload());
      return;
    }
    if (!usuario) {
      window.dejarAvisoUIB?.("Inicia sesión para finalizar tu compra. Tu carrito se guardará en tu cuenta.");
      location.href = new URL("login.html", location.href).href;
      return;
    }
    iniciarCheckout(usuario);
  }

  mostrarConfirmacion();
});

/* ---------- 1. Checkout ---------- */
function iniciarCheckout(usuario) {
  const formulario = document.getElementById("form-checkout");
  if (!formulario) return; // No estamos en checkout.html

  // Carrito vacío: no hay nada que pagar
  if (Carrito.calcularTotales().lineas.length === 0) {
    document.getElementById("checkout-contenido").hidden = true;
    document.getElementById("checkout-vacio").hidden = false;
    return;
  }

  // Lista de departamentos
  const selector = document.getElementById("ck-departamento");
  selector.insertAdjacentHTML(
    "beforeend",
    DEPARTAMENTOS.map((d) => `<option value="${d}">${d}</option>`).join(""),
  );

  // Datos de la cuenta: se llenan solos (se pueden cambiar)
  const partes = usuario.nombre.trim().split(/\s+/);
  const llenar = (nombre, valor) => {
    const campo = formulario.elements[nombre];
    if (campo && !campo.value && valor) campo.value = valor;
  };
  const mitad = Math.ceil(partes.length / 2); // "Jhon Evin Palacios" → "Jhon Evin" + "Palacios"
  llenar("nombre", partes.slice(0, mitad).join(" "));
  llenar("apellido", partes.slice(mitad).join(" "));
  llenar("correo", usuario.correo);

  const tipoEnvio = () => formulario.querySelector('input[name="envio"]:checked')?.value || "estandar";

  function pintarResumen() {
    const t = Carrito.calcularTotales(tipoEnvio());
    document.getElementById("resumen-lineas").innerHTML = t.lineas
      .map(
        ({ item, producto, subtotal }) => `
        <li>
          <span>${escaparHTML(producto.nombre)} × ${item.cantidad}
            <small>Talla ${item.talla} · ${escaparHTML(NOMBRES.color[item.color] || item.color)}</small></span>
          <span>${formatearPrecio(subtotal)}</span>
        </li>`,
      )
      .join("");
    // Igual que en el carrito: subtotal a precio normal − descuentos + envío = total
    document.getElementById("ck-subtotal").textContent = formatearPrecio(t.subtotalNormal);
    document.getElementById("ck-descuentos").textContent = `−${formatearPrecio(t.descuentos)}`;
    document.getElementById("ck-fila-descuentos").hidden = t.descuentos === 0;
    document.getElementById("ck-envio").textContent = t.envio === 0 ? "Gratis" : formatearPrecio(t.envio);
    document.getElementById("ck-envio").classList.toggle("gratis", t.envio === 0);
    document.getElementById("ck-total").textContent = formatearPrecio(t.total);

    // Precio de cada opción de envío según el total actual
    Object.keys(ENVIOS).forEach((tipo) => {
      const precio = Carrito.calcularTotales(tipo).envio;
      document.getElementById(`precio-envio-${tipo}`).textContent = precio === 0 ? "Gratis" : formatearPrecio(precio);
    });
    return t;
  }

  // Validación campo por campo (igual que en contacto)
  const campos = formulario.querySelectorAll("input:not([type=radio]), select, textarea");

  function validarCampo(campo) {
    const error = document.getElementById(`error-${campo.name}`);
    // Un campo obligatorio con solo espacios también es inválido
    const valido = campo.checkValidity() && (!campo.required || campo.value.trim() !== "");
    if (!error) return valido;
    campo.setAttribute("aria-invalid", String(!valido));
    campo.setAttribute("aria-describedby", error.id);
    error.textContent = valido ? "" : ERRORES_CHECKOUT[campo.name] || "Revisa este campo.";

    // Cuando ya no queda ningún campo en rojo, se borra el aviso general
    if (!formulario.querySelector('[aria-invalid="true"]')) {
      document.getElementById("aviso-checkout").textContent = "";
    }
    return valido;
  }

  campos.forEach((campo) => {
    campo.addEventListener("blur", () => validarCampo(campo));
    campo.addEventListener("input", () => {
      if (campo.getAttribute("aria-invalid") === "true") validarCampo(campo);
    });
  });

  formulario.addEventListener("change", (evento) => {
    if (evento.target.name === "envio") pintarResumen();
  });

  const aviso = document.getElementById("aviso-checkout");
  const botonConfirmar = formulario.querySelector('button[type="submit"]');

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (botonConfirmar.disabled) return; // Evita pedidos dobles

    let primeroInvalido = null;
    campos.forEach((campo) => {
      if (!validarCampo(campo) && !primeroInvalido) primeroInvalido = campo;
    });
    if (primeroInvalido) {
      primeroInvalido.focus();
      aviso.textContent = "Revisa los campos marcados en rojo.";
      return;
    }

    if (Carrito.calcularTotales(tipoEnvio()).lineas.length === 0) {
      location.reload();
      return;
    }

    // Solo se envían los datos del cliente: productos y precios los pone el servidor
    const datos = new FormData(formulario);
    const texto = (campo) => String(datos.get(campo) || "").trim();
    const pedido = {
      nombre: texto("nombre"),
      apellido: texto("apellido"),
      correo: texto("correo"),
      celular: texto("celular"),
      departamento: texto("departamento"),
      ciudad: texto("ciudad"),
      direccion: texto("direccion"),
      barrio: texto("barrio"),
      indicaciones: texto("indicaciones"),
      envio: tipoEnvio(),
      pago: texto("pago"),
    };

    const textoBoton = botonConfirmar.innerHTML;
    botonConfirmar.disabled = true;
    botonConfirmar.textContent = "Confirmando pedido...";
    aviso.textContent = "";

    let r;
    try {
      r = await window.apiUIB("/pedidos", { metodo: "POST", datos: pedido });
    } catch {
      r = null;
    }

    if (r?.ok) {
      Carrito.olvidar(); // El servidor ya vació el carrito
      location.href = `confirmacion.html?pedido=${encodeURIComponent(r.datos.datos.numero)}`;
      return;
    }

    botonConfirmar.disabled = false;
    botonConfirmar.innerHTML = textoBoton;

    if (!r) {
      aviso.textContent = "No pudimos conectar con el servidor. Tu carrito sigue guardado; intenta de nuevo.";
    } else if (r.estado === 401) {
      window.dejarAvisoUIB?.("Tu sesión terminó. Inicia sesión de nuevo para finalizar la compra.");
      location.href = new URL("login.html", location.href).href;
    } else if (r.estado === 409) {
      // Alguien compró las últimas unidades: se muestra el carrito actualizado
      aviso.innerHTML = `${escaparHTML(r.datos?.mensaje || "Cambió la disponibilidad de un producto.")}
        <a href="carrito.html">Ir al carrito</a>`;
      try {
        await Carrito.recargar();
      } catch {
        // Se queda el resumen anterior
      }
      pintarResumen();
    } else if (r.estado === 400 && Array.isArray(r.datos?.errores)) {
      // Errores del servidor: se marcan en el campo correspondiente
      let primero = null;
      r.datos.errores.forEach(({ campo, mensaje }) => {
        const input = formulario.elements[campo];
        const error = document.getElementById(`error-${campo}`);
        if (input && error && !input.length) {
          input.setAttribute("aria-invalid", "true");
          error.textContent = mensaje;
          primero ??= input;
        }
      });
      primero?.focus();
      aviso.textContent = r.datos.mensaje || "Revisa los campos marcados en rojo.";
    } else if (r.estado === 429) {
      aviso.textContent = r.datos?.mensaje || "Demasiados intentos. Espera un momento.";
    } else {
      aviso.textContent = r.datos?.mensaje || "No se pudo crear el pedido. Intenta de nuevo.";
    }
  });

  pintarResumen();
}

/* ---------- 2. Confirmación ----------
   El pedido se pide a la API: solo lo ve su dueño (o un administrador). */
async function mostrarConfirmacion() {
  const seccion = document.getElementById("confirmacion");
  if (!seccion) return; // No estamos en confirmacion.html

  const noEncontrado = () => {
    seccion.hidden = true;
    document.getElementById("pedido-no-encontrado").hidden = false;
  };

  const numero = new URLSearchParams(location.search).get("pedido") || "";
  if (!/^UIB-\d{8}-\d{4,}$/.test(numero)) return noEncontrado();

  seccion.setAttribute("aria-busy", "true");
  let r;
  try {
    r = await window.apiUIB(`/pedidos/${encodeURIComponent(numero)}`);
  } catch {
    seccion.removeAttribute("aria-busy");
    mostrarErrorCarga(seccion, () => location.reload());
    return;
  }
  seccion.removeAttribute("aria-busy");
  if (!r.ok || !r.datos?.datos) return noEncontrado();
  const pedido = r.datos.datos;

  const $ = (id) => document.getElementById(id);
  const raiz = document.body.dataset.raiz || "";
  const envio = ENVIOS[pedido.envio] || ENVIOS.estandar;
  const d = pedido.direccion;

  $("conf-numero").textContent = pedido.numero;
  $("conf-correo").textContent = pedido.cliente.correo;
  $("conf-nombre").textContent = pedido.cliente.nombre;
  $("conf-direccion").textContent = [d.direccion, d.barrio, `${d.ciudad}, ${d.departamento}`].filter(Boolean).join(" · ");
  $("conf-envio").textContent = `${envio.nombre} (${envio.dias})`;
  $("conf-pago").textContent = METODOS_PAGO[pedido.pago] || pedido.pago;
  $("conf-total").textContent = formatearPrecio(pedido.totales.total);
  $("conf-productos").innerHTML = pedido.productos
    .map(
      (p) => `
      <li>
        <img src="${raiz}assets/productos/${escaparHTML(nombreImagen(p.imagen))}.webp" alt="" width="800" height="800" />
        <span>${escaparHTML(p.nombre)} × ${p.cantidad}
          <small>Talla ${p.talla} · ${escaparHTML(NOMBRES.color[p.color] || p.color)}</small></span>
        <span>${formatearPrecio(p.subtotal)}</span>
      </li>`,
    )
    .join("");

  // Instrucciones según el método de pago
  const instrucciones = {
    demo: "Pago de demostración aprobado: no se realizó ningún cobro real.",
    transferencia: "Pedido pendiente de pago: te enviaremos al correo los datos de la cuenta para hacer la transferencia.",
    contraentrega: "Pagarás en efectivo cuando recibas el pedido.",
  };
  $("conf-instrucciones").textContent = instrucciones[pedido.pago] || "";
  document.title = `Pedido ${pedido.numero} confirmado | ZAPATO UIB`;
}
