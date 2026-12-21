const request = require('supertest');
const app = require('../app');
const db = require('../src/db');
let tokenAdmin, tokenUsuario;

beforeAll(async () => {
  await db.listo;
  const r1 = await request(app).post('/api/auth/registro')
    .send({ nombre: 'Admin', correo: 'admin@test.com', password: 'admin12345' });
  if (r1.status !== 201) throw new Error(`Registro admin falló: ${r1.status}`);
  await new Promise((resolve, reject) => db.run(
    "UPDATE usuarios SET rol = 'admin' WHERE correo = ?", ['admin@test.com'],
    error => error ? reject(error) : resolve()
  ));
  const r2 = await request(app).post('/api/auth/registro')
    .send({ nombre: 'Ana', correo: 'ana@test.com', password: 'ana123456' });
  if (r2.status !== 201) throw new Error(`Registro usuario falló: ${r2.status}`);
  tokenAdmin = (await request(app).post('/api/auth/login')
    .send({ correo: 'admin@test.com', password: 'admin12345' })).body.token;
  tokenUsuario = (await request(app).post('/api/auth/login')
    .send({ correo: 'ana@test.com', password: 'ana123456' })).body.token;
});

// Cerrar la conexión con SQLite al finalizar las pruebas
afterAll((done) => {
  db.close(done);
});

describe('GET /api/productos', () => {
  test('responde 200 y un arreglo', async () => {
    const res = await request(app).get('/api/productos');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe('POST /api/productos', () => {
  test('sin token responde 401', async () => {
    const res = await request(app).post('/api/productos').send({ nombre: 'Gorra', precio: 1 });
    expect(res.status).toBe(401);
  });
  test('rol usuario responde 403', async () => {
    const res = await request(app).post('/api/productos')
      .set('Authorization', `Bearer ${tokenUsuario}`).send({ nombre: 'Gorra', precio: 1 });
    expect(res.status).toBe(403);
  });
  test('admin crea producto válido (201)', async () => {
    const res = await request(app).post('/api/productos')
      .set('Authorization', `Bearer ${tokenAdmin}`).send({ nombre: 'Sombrero', precio: 45 });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
  });
  test('datos incompletos responden 400', async () => {
    const res = await request(app).post('/api/productos')
      .set('Authorization', `Bearer ${tokenAdmin}`).send({ precio: 10 });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/productos/:id', () => {
  test('id inexistente responde 404', async () => {
    const res = await request(app).delete('/api/productos/9999')
      .set('Authorization', `Bearer ${tokenAdmin}`);
    expect(res.status).toBe(404);
  });
});

describe('API y seguridad', () => {
  test('ruta desconocida devuelve 404', async () => {
    expect((await request(app).get('/api/desconocida')).status).toBe(404);
  });
  test('correo duplicado devuelve 409', async () => {
    const res = await request(app).post('/api/auth/registro')
      .send({ nombre: 'Ana 2', correo: 'ana@test.com', password: 'ana123456' });
    expect(res.status).toBe(409);
  });
});
