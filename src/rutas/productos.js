const express = require('express');
const db = require('../db');
const { verificarToken, permitirRoles } = require('../middleware/auth');
const { validarProducto } = require('../validaciones');
const router = express.Router();
const soloAdmin = [verificarToken, permitirRoles('admin')];

// Catálogo público: búsqueda y paginación. Sigue devolviendo un arreglo.
router.get('/', (req, res) => {
  const pagina = Math.max(parseInt(req.query.pagina, 10) || 1, 1);
  const limite = Math.max(1, Math.min(parseInt(req.query.limite, 10) || 50, 100));
  const buscar = `%${String(req.query.buscar || '')}%`;
  const desde = (pagina - 1) * limite;
  db.all(`SELECT * FROM productos WHERE nombre LIKE ? ORDER BY id DESC LIMIT ? OFFSET ?`,
    [buscar, limite, desde], (error, filas) => {
      if (error) return res.status(500).json({ mensaje: 'Error al consultar' });
      res.json(filas);
    });
});

router.get('/:id', (req, res) => {
  db.get('SELECT * FROM productos WHERE id = ?', [req.params.id], (error, fila) => {
    if (error) return res.status(500).json({ mensaje: 'Error al consultar' });
    if (!fila) return res.status(404).json({ mensaje: 'No encontrado' });
    res.json(fila);
  });
});

router.post('/', soloAdmin, (req, res) => {
  const errores = validarProducto(req.body);
  if (errores.length) return res.status(400).json({ mensaje: 'Datos inválidos', errores });
  const { nombre, descripcion = '', precio } = req.body;
  db.run('INSERT INTO productos (nombre, descripcion, precio) VALUES (?, ?, ?)',
    [nombre.trim(), descripcion, precio], function(error) {
      if (error) return res.status(500).json({ mensaje: 'Error al guardar' });
      res.status(201).json({ id: this.lastID, nombre: nombre.trim(), precio });
    });
});

router.put('/:id', soloAdmin, (req, res) => {
  const errores = validarProducto(req.body);
  if (errores.length) return res.status(400).json({ mensaje: 'Datos inválidos', errores });
  const { nombre, descripcion = '', precio } = req.body;
  db.run('UPDATE productos SET nombre = ?, descripcion = ?, precio = ? WHERE id = ?',
    [nombre.trim(), descripcion, precio, req.params.id], function(error) {
      if (error) return res.status(500).json({ mensaje: 'Error al actualizar' });
      if (!this.changes) return res.status(404).json({ mensaje: 'No encontrado' });
      res.json({ mensaje: 'Producto actualizado' });
    });
});

router.delete('/:id', soloAdmin, (req, res) => {
  db.run('DELETE FROM productos WHERE id = ?', [req.params.id], function(error) {
    if (error) return res.status(500).json({ mensaje: 'Error al eliminar' });
    if (!this.changes) return res.status(404).json({ mensaje: 'Producto no encontrado' });
    res.json({ mensaje: 'Producto eliminado correctamente' });
  });
});
module.exports = router;
