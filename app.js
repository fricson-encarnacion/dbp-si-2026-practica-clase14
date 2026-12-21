const express = require('express');
const path = require('path');
const compression = require('compression');
const app = express();

app.use(compression());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1d' }));
app.use('/api/auth', require('./src/rutas/auth'));
app.use('/api/productos', require('./src/rutas/productos'));
app.use('/api', (req, res) => res.status(404).json({ mensaje: 'Recurso no encontrado' }));

module.exports = app;
