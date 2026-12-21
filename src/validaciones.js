function validarProducto({ nombre, precio } = {}) {
  const errores = [];
  if (typeof nombre !== 'string' || nombre.trim().length < 3) {
    errores.push('Nombre: mínimo 3 caracteres');
  }
  if (typeof precio !== 'number' || !Number.isFinite(precio) || precio < 0) {
    errores.push('Precio: número finito mayor o igual a 0');
  }
  return errores;
}
module.exports = { validarProducto };
