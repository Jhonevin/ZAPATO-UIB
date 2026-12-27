/* =========================================================
   ZAPATO UIB – Inicio de sesión y registro (Paso 14)
   Páginas: pages/login.html y pages/registro.html
   1. Utilidades: validar campos, mostrar/ocultar contraseña
   2. A dónde volver después de entrar
   3. Formulario de inicio de sesión
   4. Formulario de registro (con barra de seguridad)
   Usa window.apiUIB y window.sesionUIB (js/componentes.js).
   ========================================================= */
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const formLogin = document.getElementById("form-login");
  const formRegistro = document.getElementById("form-registro");
  if (!formLogin && !formRegistro) return;

  iniciarVerContrasena();
  redirigirSiYaHaySesion();

  if (formLogin) iniciarLogin(formLogin);
  if (formRegistro) iniciarRegistro(formRegistro);
});

/* ---------- 1. Utilidades ---------- */
const MENSAJE_SIN_SERVIDOR = "No pudimos conectar con el servidor. Intenta de nuevo en unos minutos.";

// Reglas iguales a las del backend (validators/auth.validator.js)
const REGLAS = {
  nombre(valor) {
    if (valor.trim().length < 3) return "Escribe tu nombre (mínimo 3 letras).";
    if (!/^[\p{L} .'-]+$/u.test(valor.trim())) return "El nombre solo puede tener letras y espacios.";
    return "";
  },
  // El navegador acepta "jhon@correo" (sin .com); el servidor no, así que se pide el punto
  correo(valor) {
    const valido = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor.trim());
    return valido ? "" : "Escribe un correo válido, por ejemplo nombre@correo.com.";
  },
  contrasenaLogin(valor) {
    return valor ? "" : "Escribe tu contraseña.";
  },
  contrasenaNueva(valor) {
    if (valor.length < 8) return "La contraseña debe tener mínimo 8 caracteres.";
    if (!/\p{L}/u.test(valor) || !/\d/.test(valor)) return "Usa letras y números.";
    return "";
  },
};

// Revisa un campo con su regla; marca verde/rojo y escribe el error
function validarCampo(campo, regla) {
  const mensaje = regla(campo.value, campo);
  const error = document.getElementById(`error-${campo.id}`);

  campo.setAttribute("aria-invalid", String(Boolean(mensaje)));
  if (error) {
    campo.setAttribute("aria-describedby", error.id);
    error.textContent = mensaje;
  }
  return !mensaje;
}

// Valida al salir del campo y, si ya tenía error, mientras se corrige
function vigilarCampo(campo, regla) {
  campo.addEventListener("blur", () => {
    if (campo.value) validarCampo(campo, regla);
  });
  campo.addEventListener("input", () => {
    if (campo.hasAttribute("aria-invalid")) validarCampo(campo, regla);
  });
}

// Valida todos y pone el foco en el primero con error
function validarTodos(lista) {
  let primero = null;
  lista.forEach(([campo, regla]) => {
    if (!validarCampo(campo, regla) && !primero) primero = campo;
  });
  if (primero) primero.focus();
  return !primero;
}

function mostrarAlerta(alerta, texto) {
  alerta.textContent = texto;
  alerta.hidden = !texto;
}

// Botón ocupado: evita el doble clic mientras responde el servidor
function ocuparBoton(boton, ocupado, textoOcupado) {
  if (!boton.dataset.texto) boton.dataset.texto = boton.textContent;
  boton.disabled = ocupado;
  boton.textContent = ocupado ? textoOcupado : boton.dataset.texto;
}

// Botón 👁: mostrar u ocultar la contraseña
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

/* ---------- 2. A dónde volver después de entrar ----------
   A la página anterior de la tienda (si venía de una), o al inicio.
   Solo se aceptan páginas del MISMO sitio (evita redirecciones a sitios falsos). */
function destinoDespuesDeEntrar() {
  const inicio = new URL("../index.html", location.href).href;
  try {
    const anterior = new URL(document.referrer);
    const esMismoSitio = anterior.origin === location.origin;
    const esPaginaDeCuenta = /\/pages\/(login|registro)\.html$/.test(anterior.pathname);
    return esMismoSitio && !esPaginaDeCuenta ? anterior.href : inicio;
  } catch {
    return inicio; // Sin página anterior
  }
}

// Guardado al cargar: después de un envío fallido el referrer sigue siendo el mismo
let DESTINO = "";

async function redirigirSiYaHaySesion() {
  DESTINO = destinoDespuesDeEntrar();
  const usuario = await window.sesionUIB;
  if (usuario) location.replace(new URL("../index.html", location.href).href);
}

/* ---------- 3. Inicio de sesión ---------- */
function iniciarLogin(formulario) {
  const correo = formulario.elements.correo;
  const contrasena = formulario.elements.contrasena;
  const boton = formulario.querySelector('button[type="submit"]');
  const alerta = document.getElementById("alerta-login");

  const campos = [
    [correo, REGLAS.correo],
    [contrasena, REGLAS.contrasenaLogin],
  ];
  campos.forEach(([campo, regla]) => vigilarCampo(campo, regla));

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mostrarAlerta(alerta, "");
    if (!validarTodos(campos)) return;

    ocuparBoton(boton, true, "Ingresando…");
    try {
      const { ok, datos } = await window.apiUIB("/auth/login", {
        metodo: "POST",
        datos: { correo: correo.value.trim(), contrasena: contrasena.value },
      });

      if (ok) {
        location.href = DESTINO;
        return;
      }
      // 401 credenciales · 429 demasiados intentos · 400 datos inválidos
      mostrarAlerta(alerta, datos?.mensaje || "No se pudo iniciar sesión. Intenta de nuevo.");
      contrasena.value = "";
      contrasena.focus();
    } catch {
      mostrarAlerta(alerta, MENSAJE_SIN_SERVIDOR);
    }
    ocuparBoton(boton, false);
  });
}

/* ---------- 4. Registro ---------- */
const NIVELES_FUERZA = ["Muy débil", "Débil", "Aceptable", "Buena", "Fuerte"];

// 0 a 4 puntos: largo, letras + números, mayúsculas y minúsculas, símbolos o 12+ caracteres
function calcularFuerza(clave) {
  if (!clave) return 0;
  let puntos = 0;
  if (clave.length >= 8) puntos++;
  if (/\p{L}/u.test(clave) && /\d/.test(clave)) puntos++;
  if (/\p{Lu}/u.test(clave) && /\p{Ll}/u.test(clave)) puntos++;
  if (/[^\p{L}\d]/u.test(clave) || clave.length >= 12) puntos++;
  return puntos;
}

function iniciarRegistro(formulario) {
  const { nombre, correo, contrasena, confirmar } = formulario.elements;
  const boton = formulario.querySelector('button[type="submit"]');
  const alerta = document.getElementById("alerta-registro");
  const barra = formulario.querySelector(".fuerza-contrasena");
  const textoFuerza = document.getElementById("fuerza-texto");

  const reglaConfirmar = (valor) => {
    if (!valor) return "Repite tu contraseña.";
    return valor === contrasena.value ? "" : "Las contraseñas no coinciden.";
  };

  const campos = [
    [nombre, REGLAS.nombre],
    [correo, REGLAS.correo],
    [contrasena, REGLAS.contrasenaNueva],
    [confirmar, reglaConfirmar],
  ];
  campos.forEach(([campo, regla]) => vigilarCampo(campo, regla));

  // Barra de seguridad en vivo
  contrasena.addEventListener("input", () => {
    const nivel = calcularFuerza(contrasena.value);
    barra.dataset.nivel = nivel;
    textoFuerza.textContent = contrasena.value
      ? `Seguridad: ${NIVELES_FUERZA[nivel]}`
      : "Mínimo 8 caracteres, con letras y números";
    // Si ya escribió la confirmación, se revisa de nuevo
    if (confirmar.value) validarCampo(confirmar, reglaConfirmar);
  });

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mostrarAlerta(alerta, "");
    if (!validarTodos(campos)) return;

    ocuparBoton(boton, true, "Creando cuenta…");
    try {
      const { ok, datos } = await window.apiUIB("/auth/registro", {
        metodo: "POST",
        datos: { nombre: nombre.value.trim(), correo: correo.value.trim(), contrasena: contrasena.value },
      });

      if (ok) {
        location.href = DESTINO; // La API ya dejó la sesión iniciada
        return;
      }

      // Errores por campo que devuelve el servidor (400 y 409)
      const errores = datos?.errores || [];
      errores.forEach(({ campo, mensaje }) => {
        const input = formulario.elements[campo];
        const error = input && document.getElementById(`error-${input.id}`);
        if (error) {
          input.setAttribute("aria-invalid", "true");
          error.textContent = mensaje;
        }
      });
      if (errores.length) {
        formulario.elements[errores[0].campo]?.focus();
      } else {
        mostrarAlerta(alerta, datos?.mensaje || "No se pudo crear la cuenta. Intenta de nuevo.");
      }
    } catch {
      mostrarAlerta(alerta, MENSAJE_SIN_SERVIDOR);
    }
    ocuparBoton(boton, false);
  });
}
