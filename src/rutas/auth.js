const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { SECRETO } = require('../config');
const router = express.Router();
// En la tabla queda algo como $2b$10$Nw3...
// un hash irreversible: nadie puede
// "leer" la contraseña original.

router.post('/registro', async (req, res) => {
    const { nombre, correo, password } = req.body;
    if (!nombre || !correo || !password
        || password.length < 8) {
        return res.status(400).json({
            mensaje: 'Datos incompletos o clave < 8'
        });
    }
    const hash = await bcrypt.hash(password, 10);
    const sql = `INSERT INTO usuarios
(nombre, correo, password) VALUES (?, ?, ?)`;
    db.run(sql, [nombre, correo, hash], function (error) {
        if (error && error.message.includes('UNIQUE')) {
            return res.status(409).json({
                mensaje: 'El correo ya está registrado'
            });
        }
        if (error) {
            return res.status(500).json({ mensaje: 'Error' });
        }
        res.status(201).json({ id: this.lastID, nombre, correo });
    });
});
router.post('/login', (req, res) => {
    const { correo, password } = req.body;
    if (!correo || !password) {
        return res.status(400).json({
            mensaje: 'Correo y clave obligatorios'
        });
    }
    const sql = 'SELECT * FROM usuarios WHERE correo = ?';
    db.get(sql, [correo], async (error, usuario) => {
        if (error) {
            return res.status(500).json({ mensaje: 'Error' });
        }
        const valido = usuario &&
            await bcrypt.compare(password, usuario.password);
        if (!valido) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas'
            });
        }
        // (continúa a la derecha →)
        // payload: datos públicos del usuario
        const datos = {
            id: usuario.id,
            nombre: usuario.nombre,
            rol: usuario.rol
        };
        const token = jwt.sign(datos, SECRETO,
            { expiresIn: '2h' });
        res.json({ token, usuario: datos });
    });
});
module.exports = router;
// server.js → montar las rutas:
