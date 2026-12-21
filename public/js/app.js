// Direcciones de la API
const API_PRODUCTOS = '/api/productos';
const API_AUTH = '/api/auth';
const TOKEN_KEY = 'token';
const USUARIO_KEY = 'usuario';

// Elementos de la interfaz
const formulario = document.querySelector('#form-producto');
const campoId = document.querySelector('#producto-id');
const estado = document.querySelector('#estado');
const lista = document.querySelector('#lista-productos');
const permisoAdmin = document.querySelector('#permiso-admin');
const sesionUsuario = document.querySelector('#sesion-usuario');

const vistas = {
  inicio: document.querySelector('#vista-inicio'),
  login: document.querySelector('#vista-login'),
  registro: document.querySelector('#vista-registro'),
  catalogo: document.querySelector('#vista-catalogo')
};

function obtenerToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function obtenerUsuario() {
  try {
    return JSON.parse(localStorage.getItem(USUARIO_KEY) || 'null');
  } catch {
    return null;
  }
}

function esAdmin() {
  const usuario = obtenerUsuario();
  return Boolean(obtenerToken() && usuario && usuario.rol === 'admin');
}

function mostrarVista(nombre) {
  Object.entries(vistas).forEach(([clave, elemento]) => {
    elemento.classList.toggle('oculto', clave !== nombre);
  });
  if (nombre === 'catalogo') cargarProductos();
}

function actualizarSesion() {
  const usuario = obtenerUsuario();
  const conectado = Boolean(obtenerToken() && usuario);

  document.querySelector('#btn-login').classList.toggle('oculto', conectado);
  document.querySelector('#btn-registro').classList.toggle('oculto', conectado);
  document.querySelector('#btn-logout').classList.toggle('oculto', !conectado);
  sesionUsuario.textContent = conectado
    ? `Sesión iniciada: ${usuario.nombre} (${usuario.rol}).`
    : 'No has iniciado sesión.';

  formulario.classList.toggle('oculto', !esAdmin());
  permisoAdmin.classList.toggle('oculto', esAdmin());
  permisoAdmin.textContent = 'Inicia sesión con una cuenta de administrador para agregar, editar o eliminar productos.';
  pintarProductosControles();
}

function encabezadosConToken(incluirJson = false) {
  const headers = {};
  if (incluirJson) headers['Content-Type'] = 'application/json';
  const token = obtenerToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function leerRespuesta(respuesta) {
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    if (respuesta.status === 401) cerrarSesion(false);
    throw new Error(datos.mensaje || 'Ocurrió un error al comunicarse con el servidor.');
  }
  return datos;
}

// Registro: la API crea la cuenta con rol usuario por defecto.
document.querySelector('#form-registro').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const mensaje = document.querySelector('#estado-registro');
  const datos = {
    nombre: form.nombre.value.trim(),
    correo: form.correo.value.trim(),
    password: form.password.value
  };

  try {
    const respuesta = await fetch(`${API_AUTH}/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
    await leerRespuesta(respuesta);
    form.reset();
    mensaje.textContent = 'Cuenta creada correctamente. Ahora puedes iniciar sesión.';
    document.querySelector('#login-correo').value = datos.correo;
    mostrarVista('login');
    document.querySelector('#estado-login').textContent = 'Registro exitoso. Ingresa con tu correo y contraseña.';
  } catch (error) {
    mensaje.textContent = error.message;
  }
});

// Inicio de sesión: guarda el JWT y los datos públicos del usuario.
document.querySelector('#form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const mensaje = document.querySelector('#estado-login');

  try {
    const respuesta = await fetch(`${API_AUTH}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        correo: form.correo.value.trim(),
        password: form.password.value
      })
    });
    const datos = await leerRespuesta(respuesta);
    localStorage.setItem(TOKEN_KEY, datos.token);
    localStorage.setItem(USUARIO_KEY, JSON.stringify(datos.usuario));
    form.reset();
    mensaje.textContent = '';
    actualizarSesion();
    mostrarVista('catalogo');
    estado.textContent = esAdmin()
      ? 'Bienvenido. Ya puedes administrar los productos.'
      : 'Sesión iniciada. Puedes consultar el catálogo.';
  } catch (error) {
    mensaje.textContent = error.message;
  }
});

function cerrarSesion(mostrarMensaje = true) {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USUARIO_KEY);
  actualizarSesion();
  if (mostrarMensaje) estado.textContent = 'Has cerrado sesión.';
  mostrarVista('inicio');
}

// Navegación
const irA = (vista) => (e) => {
  if (e) e.preventDefault();
  mostrarVista(vista);
};
document.querySelector('#btn-inicio').addEventListener('click', irA('inicio'));
document.querySelector('#btn-login').addEventListener('click', irA('login'));
document.querySelector('#btn-registro').addEventListener('click', irA('registro'));
document.querySelector('#btn-logout').addEventListener('click', () => cerrarSesion());
document.querySelector('#inicio-login').addEventListener('click', irA('login'));
document.querySelector('#inicio-registro').addEventListener('click', irA('registro'));
document.querySelector('#inicio-catalogo').addEventListener('click', irA('catalogo'));
document.querySelector('#link-registro').addEventListener('click', irA('registro'));
document.querySelector('#link-login').addEventListener('click', irA('login'));

// CRUD de productos
async function listarProductos() {
  const respuesta = await fetch(API_PRODUCTOS);
  return leerRespuesta(respuesta);
}

async function guardarProducto(producto, id) {
  const respuesta = await fetch(id ? `${API_PRODUCTOS}/${id}` : API_PRODUCTOS, {
    method: id ? 'PUT' : 'POST',
    headers: encabezadosConToken(true),
    body: JSON.stringify(producto)
  });
  return leerRespuesta(respuesta);
}

async function eliminarProducto(id) {
  const respuesta = await fetch(`${API_PRODUCTOS}/${id}`, {
    method: 'DELETE',
    headers: encabezadosConToken()
  });
  return leerRespuesta(respuesta);
}

let productosActuales = [];

async function cargarProductos() {
  try {
    productosActuales = await listarProductos();
    pintarProductosControles();
    if (!productosActuales.length) {
      lista.innerHTML = '<li>No hay productos registrados todavía.</li>';
    }
  } catch (error) {
    lista.replaceChildren();
    estado.textContent = error.message;
  }
}

function crearBoton(texto, accion, id, clase = '') {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.textContent = texto;
  boton.dataset.accion = accion;
  boton.dataset.id = id;
  if (clase) boton.className = clase;
  return boton;
}

function pintarProductosControles() {
  if (!lista) return;
  lista.replaceChildren();
  productosActuales.forEach((producto) => {
    const item = document.createElement('li');
    const info = document.createElement('div');
    info.className = 'producto-info';
    const nombre = document.createElement('strong');
    nombre.textContent = producto.nombre;
    const detalle = document.createElement('div');
    detalle.textContent = `${producto.descripcion || 'Sin descripción'} · $${Number(producto.precio).toFixed(2)}`;
    info.append(nombre, detalle);
    item.append(info);

    if (esAdmin()) {
      item.append(
        crearBoton('Editar', 'editar', producto.id, 'secundario'),
        crearBoton('Eliminar', 'eliminar', producto.id)
      );
    }
    lista.append(item);
  });
}

formulario.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!esAdmin()) {
    estado.textContent = 'Debes iniciar sesión como administrador.';
    return;
  }

  const id = campoId.value;
  const producto = {
    nombre: formulario.nombre.value.trim(),
    descripcion: formulario.descripcion.value.trim(),
    precio: Number(formulario.precio.value)
  };

  if (!producto.nombre || !Number.isFinite(producto.precio) || producto.precio < 0) {
    estado.textContent = 'Revisa el nombre y el precio del producto.';
    return;
  }

  try {
    await guardarProducto(producto, id);
    estado.textContent = id ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.';
    limpiarFormulario();
    await cargarProductos();
  } catch (error) {
    estado.textContent = error.message;
  }
});

function limpiarFormulario() {
  formulario.reset();
  campoId.value = '';
}

document.querySelector('#btn-cancelar').addEventListener('click', limpiarFormulario);

lista.addEventListener('click', async (e) => {
  const boton = e.target.closest('button[data-accion]');
  if (!boton) return;
  if (!esAdmin()) {
    estado.textContent = 'No tienes permisos para realizar esa acción.';
    return;
  }

  const id = boton.dataset.id;
  try {
    if (boton.dataset.accion === 'eliminar') {
      if (!confirm('¿Eliminar este producto?')) return;
      await eliminarProducto(id);
      estado.textContent = 'Producto eliminado correctamente.';
      await cargarProductos();
    } else {
      const respuesta = await fetch(`${API_PRODUCTOS}/${id}`);
      const producto = await leerRespuesta(respuesta);
      formulario.nombre.value = producto.nombre;
      formulario.descripcion.value = producto.descripcion || '';
      formulario.precio.value = producto.precio;
      campoId.value = producto.id;
      formulario.nombre.focus();
      estado.textContent = 'Editando producto. Modifica los datos y pulsa Guardar.';
    }
  } catch (error) {
    estado.textContent = error.message;
  }
});

// Al abrir la página, recupera la sesión guardada y carga el catálogo.
actualizarSesion();
cargarProductos();
