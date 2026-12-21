const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const archivo = process.env.NODE_ENV === 'test'
  ? ':memory:'
  : (process.env.DB_RUTA || path.join(__dirname, '..', 'datos.db'));
if (archivo !== ':memory:') fs.mkdirSync(path.dirname(archivo), { recursive: true });
const db = new sqlite3.Database(archivo);

// Los comandos de la inicialización se ejecutan en orden.
db.listo = new Promise((resolve, reject) => {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS productos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      descripcion TEXT,
      precio REAL NOT NULL CHECK (precio >= 0),
      creado_en DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    db.run(`CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      correo TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      rol TEXT NOT NULL DEFAULT 'usuario' CHECK (rol IN ('usuario', 'admin'))
    )`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_productos_nombre ON productos(nombre)`);
    db.get('SELECT 1 AS ok', [], error => error ? reject(error) : resolve());
  });
});
module.exports = db;
