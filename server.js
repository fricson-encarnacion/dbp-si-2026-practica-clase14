const app = require('./app');
const bcrypt = require('bcryptjs');
const db = require('./src/db');
const PORT = process.env.PORT || 3000;

async function iniciar() {
  await db.listo;
  const { ADMIN_CORREO, ADMIN_PASSWORD } = process.env;
  if (ADMIN_CORREO && ADMIN_PASSWORD) {
    if (ADMIN_PASSWORD.length < 8) throw new Error('ADMIN_PASSWORD debe tener al menos 8 caracteres');
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await new Promise((resolve, reject) => db.run(
      `INSERT OR IGNORE INTO usuarios (nombre, correo, password, rol)
       VALUES ('Administrador', ?, ?, 'admin')`,
      [ADMIN_CORREO, hash], error => error ? reject(error) : resolve()
    ));
  }
  app.listen(PORT, '0.0.0.0', () => console.log(`Servidor en http://localhost:${PORT}`));
}
iniciar().catch(error => { console.error('Error al iniciar:', error); process.exit(1); });
