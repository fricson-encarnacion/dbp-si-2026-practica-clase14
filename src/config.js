// Configuración de seguridad de la aplicación
const esProduccion = process.env.NODE_ENV === 'production';

const secreto = process.env.JWT_SECRET;

// En producción es obligatorio configurar una clave JWT.
if (esProduccion && !secreto) {
    throw new Error(
        'La variable de entorno JWT_SECRET es obligatoria en producción.'
    );
}

// Exportar la configuración de autenticación.
module.exports = {
    SECRETO: secreto || 'secreto-solo-para-desarrollo'
};