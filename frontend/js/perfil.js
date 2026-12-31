/* =========================================================
   ZAPATO UIB – Mi cuenta (Paso 23)
   Página: pages/perfil.html
   1. Sin sesión → va a iniciar sesión (y luego vuelve aquí)
   2. Mis pedidos (GET /api/pedidos)
   3. Cambiar contraseña (PATCH /api/auth/contrasena)
   Usa window.apiUIB y window.sesionUIB (js/componentes.js).
   ========================================================= */
"use strict";

document.addEventListener("DOMContentLoaded", async () => {
  const seccion = document.getElementById("perfil");
  if (!seccion) return;

  const cargando = document.getElementById("perfil-cargando");
  let usuario = null;
  try {
    usuario = await window.sesionUIB;
  } catch {
    usuario = null;
  }

  // 1. Sin sesión: a iniciar sesión (login.html vuelve aquí al entrar)
  if (!usuario) {
    location.replace("login.html");
    return;
  }

  document.getElementById("perfil-nombre").textContent = usuario.nombre;
  document.getElementById("perfil-correo").textContent = usuario.correo;
  document.getElementById("contrasena-usuario").value = usuario.correo;
  cargando.hidden = true;
  seccion.hidden = false;

  iniciarVerContrasena();
  cargarPedidos(document.getElementById("lista-pedidos"));
  iniciarCambioContrasena(document.getElementById("form-contrasena"));
});

const SIN_SERVIDOR = "No pudimos conectar con el servidor. Intenta de nuevo en unos minutos.";
const pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

const ESTADOS = {
  pendiente: "Pendiente",
  pagado: "Pagado",
  enviado: "Enviado",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

/* ---------- 2. Mis pedidos ----------
   Se arma con createElement + textContent: ningún dato se
   interpreta como HTML (protección XSS). */
function crear(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

async function cargarPedidos(contenedor) {
  contenedor.replaceChildren(crear("p", "perfil-vacio", "Cargando pedidos…"));
  let respuesta;
  try {
    respuesta = await window.apiUIB("/pedidos");
  } catch {
    contenedor.replaceChildren(crear("p", "perfil-vacio", SIN_SERVIDOR));
    return;
  }
  if (!respuesta.ok) {
    contenedor.replaceChildren(crear("p", "perfil-vacio", "No pudimos cargar tus pedidos."));
    return;
  }

  const pedidos = respuesta.datos?.datos || [];
  if (!pedidos.length) {
    const vacio = crear("p", "perfil-vacio", "Todavía no tienes pedidos. ");
    const enlace = crear("a", "", "Ver novedades");
    enlace.href = "novedades.html";
    vacio.append(enlace);
    contenedor.replaceChildren(vacio);
    return;
  }

  const lista = crear("ul", "lista-mis-pedidos");
  pedidos.forEach((p) => {
    const item = crear("li", "mi-pedido");
    const enlace = crear("a", "mi-pedido-enlace");
    enlace.href = `confirmacion.html?pedido=${encodeURIComponent(p.numero)}`;

    const fila1 = crear("span", "mi-pedido-fila");
    fila1.append(crear("strong", "", p.numero));
    const estado = ESTADOS[p.estado] ? p.estado : "pendiente";
    fila1.append(crear("span", `estado-pedido estado-${estado}`, ESTADOS[estado]));

    const fila2 = crear("span", "mi-pedido-fila mi-pedido-detalle");
    const unidades = `${p.unidades} ${p.unidades === 1 ? "par" : "pares"}`;
    fila2.append(crear("span", "", `${p.fecha} · ${unidades}`));
    fila2.append(crear("strong", "", pesos.format(Number(p.total) || 0)));

    enlace.append(fila1, fila2);
    item.append(enlace);
    lista.append(item);
  });
  contenedor.replaceChildren(lista);
}

/* ---------- 3. Cambiar contraseña ---------- */
function iniciarVerContrasena() {
  document.querySelectorAll(".ver-contrasena").forEach((boton) => {
    boton.addEventListener("click", () => {
      const campo = document.getElementById(boton.getAttribute("aria-controls"));
      const mostrar = campo.type === "password";
      campo.type = mostrar ? "text" : "password";
      boton.setAttribute("aria-pressed", String(mostrar));
      boton.setAttribute("aria-label", mostrar ? "Ocultar contraseña" : "Mostrar contraseña");
      boton.querySelector("i").className = mostrar ? "bi bi-eye-slash" : "bi bi-eye";
      campo.focus();
    });
  });
}

function marcar(campo, mensaje) {
  const error = document.getElementById(`error-${campo.id}`);
  error.textContent = mensaje;
  campo.setAttribute("aria-invalid", String(Boolean(mensaje)));
  if (mensaje) campo.setAttribute("aria-describedby", error.id);
  else campo.removeAttribute("aria-describedby");
  return !mensaje;
}

function iniciarCambioContrasena(formulario) {
  const { actual, nueva, confirmar } = formulario.elements;
  const boton = formulario.querySelector('button[type="submit"]');
  const alerta = document.getElementById("alerta-contrasena");
  const exito = document.getElementById("exito-contrasena");

  // Mismas reglas que el backend (validators/auth.validator.js)
  const reglas = [
    [actual, (v) => (v ? "" : "Escribe tu contraseña actual.")],
    [
      nueva,
      (v) => {
        if (v.length < 8) return "Mínimo 8 caracteres.";
        if (!/\p{L}/u.test(v) || !/\d/.test(v)) return "Usa letras y números.";
        if (v === actual.value) return "Debe ser distinta de la actual.";
        return "";
      },
    ],
    [confirmar, (v) => (v && v === nueva.value ? "" : "Las contraseñas no coinciden.")],
  ];
  reglas.forEach(([campo, regla]) =>
    campo.addEventListener("input", () => {
      if (campo.hasAttribute("aria-invalid")) marcar(campo, regla(campo.value));
    }),
  );

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    alerta.hidden = true;
    exito.hidden = true;

    let primero = null;
    reglas.forEach(([campo, regla]) => {
      if (!marcar(campo, regla(campo.value)) && !primero) primero = campo;
    });
    if (primero) {
      primero.focus();
      return;
    }

    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      const { ok, estado, datos } = await window.apiUIB("/auth/contrasena", {
        metodo: "PATCH",
        datos: { actual: actual.value, nueva: nueva.value },
      });

      if (ok) {
        formulario.reset();
        reglas.forEach(([campo]) => {
          marcar(campo, "");
          campo.removeAttribute("aria-invalid"); // Sin borde verde en campos vacíos
        });
        exito.textContent = datos?.mensaje || "Contraseña actualizada.";
        exito.hidden = false;
      } else if (estado === 401) {
        location.replace("login.html"); // La sesión venció
        return;
      } else {
        // 400: contraseña actual incorrecta o datos inválidos · 429: demasiados intentos
        const errores = datos?.errores || [];
        errores.forEach(({ campo, mensaje }) => {
          if (formulario.elements[campo]) marcar(formulario.elements[campo], mensaje);
        });
        if (!errores.length) {
          alerta.textContent = datos?.mensaje || "No se pudo cambiar la contraseña.";
          alerta.hidden = false;
        }
        (formulario.elements[errores[0]?.campo] || actual).focus();
      }
    } catch {
      alerta.textContent = SIN_SERVIDOR;
      alerta.hidden = false;
    }
    boton.disabled = false;
    boton.textContent = "Guardar contraseña";
  });
}
