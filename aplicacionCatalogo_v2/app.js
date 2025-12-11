// app.js
import { API } from "./api.js";

let productos = [];

const tablaProductos = document.getElementById("tablaProductos");
const formulario = document.getElementById("formulario");
const aparecerFormulario = document.getElementById("aparecerFormulario");
const cantidadProductos = document.getElementById("cantidadProductos");

aparecerFormulario.addEventListener("click", () => {
  if (formulario.style.display === "block") {
    formulario.style.display = "none";
  } else {
    mostrarFormulario();
  }
});

function mostrarFormulario() {
  formulario.style.display = "block";
  formulario.innerHTML = `
    <form id="productos-form" novalidate>
      <label for="id">ID:</label>
      <input class="input" id="id" type="text" placeholder="opcional (máx 8 chars)">

      <label for="nombre">Nombre:</label>
      <input class="input" id="nombre" type="text" placeholder="máx 10 chars">

      <label for="descripcion">Descripcion:</label>
      <input class="input" id="descripcion" type="text">

      <label for="precio">Precio:</label>
      <input class="input" id="precio" type="number" step="0.01">

      <label for="imagen">Imagen (archivo):</label>
      <input class="input" id="imagen" type="file" accept="image/*">

      <button id="agregar" type="button">Agregar Producto</button>
    </form>
  `;

  const agregar = document.getElementById("agregar");
  agregar.addEventListener("click", onAgregarClick);
}

function onAgregarClick() {
  const id_el = document.getElementById("id");
  const nombre_el = document.getElementById("nombre");
  const descripcion_el = document.getElementById("descripcion");
  const precio_el = document.getElementById("precio");
  const imagen_el = document.getElementById("imagen");
  const agregar = document.getElementById("agregar");

  [id_el, nombre_el, descripcion_el, precio_el, imagen_el].forEach(el => {
    if (el) el.classList.remove("input-error");
  });

  let id = id_el.value.trim();
  const nombre = nombre_el.value.trim();
  const descripcion = descripcion_el.value.trim();
  const precioStr = precio_el.value;
  const archivoImagen = imagen_el.files[0];

  if (!id) {
    id = `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  }

  const hayError = comprobarDatos(
    id, id_el, nombre, nombre_el, descripcion, descripcion_el,
    precioStr, precio_el, archivoImagen, imagen_el
  );
  if (hayError) return;

  const precio = Number(precioStr);

  const urlImagen = URL.createObjectURL(archivoImagen);

  validarImagen(urlImagen)
    .then(() => {
      agregar.disabled = true;
      agregar.textContent = "Guardando...";

      const producto = {
        id: String(id),
        nombre,
        descripcion,
        precio,
        imagen: urlImagen
      };

      return API.guardarProducto(producto)
        .then(msg => {
          productos.push(producto);
          mostrarTabla();
          formulario.style.display = "none";
          mostrarMensajeTemporal(msg, 2000);
        })
        .catch(apiErr => {
          if (typeof apiErr === "string" && apiErr.toLowerCase().includes("id")) {
            mostrarError(id_el, apiErr);
          } else {
            alert(apiErr);
          }
        })
        .finally(() => {
          agregar.disabled = false;
          agregar.textContent = "Agregar Producto";
        });
    })
    .catch(imgErr => {
      mostrarError(imagen_el, String(imgErr));
      try { URL.revokeObjectURL(urlImagen); } catch (e) {}
    });
}

function comprobarDatos(id, id_el, nombre, nombre_el, descripcion, descripcion_el,
  precio, precio_el, imagen, imagen_el) {

  let error = false;
  const regexID = /^.{1,8}$/;           
  const regexNombre = /^[\w\s]{1,10}$/;  

  if (id_el.value && !regexID.test(id)) {
    error = true;
    mostrarError(id_el, "La id no puede tener más de 8 caracteres");
  }

  if (!nombre) {
    error = true;
    mostrarError(nombre_el, "Nombre obligatorio");
  } else if (!regexNombre.test(nombre)) {
    error = true;
    mostrarError(nombre_el, "Máx 10 caracteres");
  }

  if (!descripcion) {
    error = true;
    mostrarError(descripcion_el, "Descripción obligatoria");
  }

  if (!precio) {
    error = true;
    mostrarError(precio_el, "Precio obligatorio");
  } else if (Number.isNaN(Number(precio)) || Number(precio) <= 0) {
    error = true;
    mostrarError(precio_el, "Precio debe ser mayor que 0");
  }

  if (!imagen) {
    error = true;
    mostrarError(imagen_el, "Selecciona una imagen");
  }

  return error;
}

function mostrarError(elemento, texto) {
  if (!elemento) return;
  elemento.classList.add("input-error");

  if (elemento.type === "file") {
    elemento.focus();
    alert(texto);
  } else {
    elemento.value = "";
    elemento.placeholder = texto;
    elemento.focus();
  }
}

function validarImagen(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let resolved = false;

    img.onload = () => {
      if (resolved) return;
      resolved = true;
      resolve();
    };
    img.onerror = () => {
      if (resolved) return;
      resolved = true;
      reject("La imagen no se pudo cargar (archivo corrupto o tipo no soportado)");
    };

    img.src = url;

    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        reject("Timeout al validar la imagen");
      }
    }, 6000);
  });
}

function mostrarTabla() {
  tablaProductos.innerHTML = "";
  let tabla = `<div class="grid-productos">`;

  for (const producto of productos) {
    tabla += `
      <div class="producto" data-id="${escapeHtml(producto.id)}">
        <div class="item">
          <img src="${escapeHtml(producto.imagen)}" id="img-${escapeHtml(producto.id)}" alt="${escapeHtml(producto.nombre)}">
        </div>
        <div id="informacion-${escapeHtml(producto.id)}" class="informacion_imagen"></div>
      </div>
    `;
  }

  tabla += `</div>`;
  tablaProductos.innerHTML = tabla;

  cantidadProductos.innerHTML = `Cantidad = ${productos.length}`;

  generarInformacionProductos();
}

function generarInformacionProductos() {
  for (const producto of productos) {
    const img = document.getElementById("img-" + producto.id);
    const informacion = document.getElementById("informacion-" + producto.id);

    if (!img || !informacion) continue;

    img.addEventListener("click", () => {
      if (informacion.style.display === "block") {
        informacion.style.display = "none";
      } else {
        mostrarInformacion(informacion, producto.nombre, producto.id, producto.precio, producto.descripcion);
      }
    });

    img.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      eliminarProductoContext(e, producto.nombre, producto.id);
    });
  }
}

function mostrarInformacion(informacion, nombre, id, precio, descripcion) {
  informacion.style.display = "block";
  informacion.innerHTML = `
    <p>
      <b>ID</b> --> ${escapeHtml(id)}<br>
      <b>Nombre</b> --> ${escapeHtml(nombre)}<br>
      <b>Precio</b> --> ${escapeHtml(precio)}€<br>
    </p>
    <p><b>Descripción:</b> ${escapeHtml(descripcion)}</p>
  `;
}

async function eliminarProductoContext(e, nombre, id) {
  if (!confirm(`¿Eliminar producto "${nombre}"?`)) return;

  const tarjeta = document.querySelector(`.producto[data-id="${CSS.escape(id)}"]`);
  if (!tarjeta) return;

  tarjeta.style.opacity = "0.4";

  try {
    await API.borrarProducto(id);
    productos = productos.filter(p => p.id !== id);
    mostrarTabla();
  } catch (err) {
    alert(err);
    tarjeta.style.opacity = "1";
  }
}

function mostrarMensajeTemporal(texto, ms = 1500) {
  const toast = document.createElement("div");
  toast.textContent = texto;
  toast.style.position = "fixed";
  toast.style.bottom = "20px";
  toast.style.left = "50%";
  toast.style.transform = "translateX(-50%)";
  toast.style.background = "#222";
  toast.style.color = "#fff";
  toast.style.padding = "10px 16px";
  toast.style.borderRadius = "8px";
  toast.style.boxShadow = "0 2px 8px rgba(0,0,0,0.6)";
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), ms);
}

function escapeHtml(str) {
  if (str === null || typeof str === "undefined") return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

mostrarTabla();
