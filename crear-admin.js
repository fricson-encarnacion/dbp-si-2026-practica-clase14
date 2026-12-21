// crear-admin.js (en la raíz del proyecto)
// Uso: node crear-admin.js correo@ejemplo.com
const db = require('./src/db');
const correo = process.argv[2];
const sql = "UPDATE usuarios SET rol = 'admin' WHERE correo = ?";
db.run(sql, [correo], function (error) {
    if (error) return console.error(error.message);
    console.log(this.changes
        ? `Ahora ${correo} es admin`
        : 'Correo no encontrado');
});