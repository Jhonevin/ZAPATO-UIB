/* =========================================================
   ZAPATO UIB – Checkout y confirmación del pedido
   - pages/checkout.html: datos de contacto, dirección, envío y pago
   - pages/confirmacion.html: muestra el pedido confirmado
   ⚠ Pago SIMULADO (punto 3.7 del documento): nunca se piden ni
     se guardan datos de tarjetas. Los pedidos se guardan en el
     navegador; en el Paso 18 se guardarán en MySQL.
   Depende de: catalogo.js y carrito.js
   ========================================================= */
"use strict";

const CLAVE_PEDIDOS = "uib-pedidos";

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

  // En checkout.html los precios se confirman con la API antes de mostrar el resumen
  if (document.getElementById("form-checkout") && Carrito.leer().length > 0) {
    try {
      await cargarCatalogo();
    } catch {
      mostrarErrorCarga(document.getElementById("checkout-contenido"), () => location.reload());
      return;
    }
  }

  iniciarCheckout();
  mostrarConfirmacion();
});

/* ---------- Pedidos guardados ---------- */
function leerPedidos() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_PEDIDOS));
    return Array.isArray(datos) ? datos : [];
  } catch {
    return [];
  }
}

// UIB-20261207-0001: fecha + consecutivo del día
function generarNumeroPedido(pedidos) {
  const hoy = new Date();
  const fecha = `${hoy.getFullYear()}${String(hoy.getMonth() + 1).padStart(2, "0")}${String(hoy.getDate()).padStart(2, "0")}`;
  const delDia = pedidos.filter((p) => p.numero.includes(fecha)).length + 1;
  return `UIB-${fecha}-${String(delDia).padStart(4, "0")}`;
}

/* ---------- 1. Checkout ---------- */
function iniciarCheckout() {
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

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();

    let primeroInvalido = null;
    campos.forEach((campo) => {
      if (!validarCampo(campo) && !primeroInvalido) primeroInvalido = campo;
    });
    if (primeroInvalido) {
      primeroInvalido.focus();
      document.getElementById("aviso-checkout").textContent = "Revisa los campos marcados en rojo.";
      return;
    }

    // Se recalcula con los precios actuales justo antes de confirmar
    const t = Carrito.calcularTotales(tipoEnvio());
    if (t.lineas.length === 0) {
      location.reload();
      return;
    }

    const datos = new FormData(formulario);
    const pedidos = leerPedidos();
    const pedido = {
      numero: generarNumeroPedido(pedidos),
      fecha: new Date().toISOString(),
      estado: "pendiente",
      cliente: {
        nombre: datos.get("nombre").trim(),
        apellido: datos.get("apellido").trim(),
        correo: datos.get("correo").trim(),
        celular: datos.get("celular").trim(),
      },
      direccion: {
        departamento: datos.get("departamento"),
        ciudad: datos.get("ciudad").trim(),
        direccion: datos.get("direccion").trim(),
        barrio: (datos.get("barrio") || "").trim(),
        indicaciones: (datos.get("indicaciones") || "").trim(),
      },
      envio: tipoEnvio(),
      pago: datos.get("pago"),
      // Copia de lo comprado: si mañana cambia el precio, el pedido conserva el original
      productos: t.lineas.map(({ item, producto, unitario, subtotal }) => ({
        id: producto.id,
        nombre: producto.nombre,
        referencia: producto.referencia,
        imagen: producto.imagen,
        talla: item.talla,
        color: item.color,
        cantidad: item.cantidad,
        unitario,
        subtotal,
      })),
      totales: { subtotal: t.subtotal, descuentos: t.descuentos, envio: t.envio, total: t.total },
    };

    try {
      localStorage.setItem(CLAVE_PEDIDOS, JSON.stringify([...pedidos, pedido]));
    } catch {
      document.getElementById("aviso-checkout").textContent =
        "No se pudo guardar el pedido en este navegador. Revisa que no estés en modo privado.";
      return;
    }

    Carrito.vaciar();
    location.href = `confirmacion.html?pedido=${encodeURIComponent(pedido.numero)}`;
  });

  pintarResumen();
}

/* ---------- 2. Confirmación ---------- */
function mostrarConfirmacion() {
  const seccion = document.getElementById("confirmacion");
  if (!seccion) return; // No estamos en confirmacion.html

  const numero = new URLSearchParams(location.search).get("pedido");
  const pedido = leerPedidos().find((p) => p.numero === numero);

  if (!pedido) {
    seccion.hidden = true;
    document.getElementById("pedido-no-encontrado").hidden = false;
    return;
  }

  const $ = (id) => document.getElementById(id);
  const raiz = document.body.dataset.raiz || "";
  const envio = ENVIOS[pedido.envio] || ENVIOS.estandar;
  const d = pedido.direccion;

  $("conf-numero").textContent = pedido.numero;
  $("conf-correo").textContent = pedido.cliente.correo;
  $("conf-nombre").textContent = `${pedido.cliente.nombre} ${pedido.cliente.apellido}`;
  $("conf-direccion").textContent = [d.direccion, d.barrio, `${d.ciudad}, ${d.departamento}`].filter(Boolean).join(" · ");
  $("conf-envio").textContent = `${envio.nombre} (${envio.dias})`;
  $("conf-pago").textContent = METODOS_PAGO[pedido.pago] || pedido.pago;
  $("conf-total").textContent = formatearPrecio(pedido.totales.total);
  $("conf-productos").innerHTML = pedido.productos
    .map(
      (p) => `
      <li>
        <img src="${raiz}assets/productos/${escaparHTML(p.imagen)}.webp" alt="" width="800" height="800" />
        <span>${escaparHTML(p.nombre)} × ${p.cantidad}
          <small>Talla ${p.talla} · ${escaparHTML(NOMBRES.color[p.color] || p.color)}</small></span>
        <span>${formatearPrecio(p.subtotal)}</span>
      </li>`,
    )
    .join("");

  // Instrucciones según el método de pago
  const instrucciones = {
    demo: "Este es un pago de demostración: no se realizó ningún cobro.",
    transferencia: "Te enviaremos al correo los datos de la cuenta para hacer la transferencia.",
    contraentrega: "Pagarás en efectivo cuando recibas el pedido.",
  };
  $("conf-instrucciones").textContent = instrucciones[pedido.pago] || "";
  document.title = `Pedido ${pedido.numero} confirmado | ZAPATO UIB`;
}
