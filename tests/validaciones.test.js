const { validarProducto } = require('../src/validaciones');
describe('validarProducto', () => {
  test('acepta producto correcto', () => {
    expect(validarProducto({ nombre: 'Sombrero', precio: 45 })).toEqual([]);
  });
  test('rechaza precio negativo', () => {
    expect(validarProducto({ nombre: 'Sombrero', precio: -5 })).toHaveLength(1);
  });
  test('rechaza nombre demasiado corto', () => {
    expect(validarProducto({ nombre: 'X', precio: 10 })).toHaveLength(1);
  });
});
