// src/middleware/auth.js
const jwt = require('jsonwebtoken');
const { SECRETO } = require('../config');
// ¿Quién eres? → 401
function verificarToken(req, res, next) {
    const encabezado = req.headers.authorization || '';
    const [tipo, token] = encabezado.split(' ');
    if (tipo !== 'Bearer' || !token) {
        return res.status(401).json({
            mensaje: 'Debe iniciar sesión'
        });
    }
    try {
        req.usuario = jwt.verify(token, SECRETO);
        next();
    } catch (error) {
        return res.status(401).json({
            mensaje: 'Token inválido o expirado'
        });
    }
}
// ¿Qué puedes hacer? → 403
function permitirRoles(...roles) {
    return (req, res, next) => {
        if (!roles.includes(req.usuario.rol)) {
            return res.status(403).json({
                mensaje: 'No tiene permisos'
            });
        }
        next();
    };
}
module.exports = { verificarToken, permitirRoles };