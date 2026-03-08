const transbankSdk = require('transbank-sdk');
const { WebpayPlus } = transbankSdk;

// --- CONFIGURACIÓN TRANSBANK ---
const COMMERCE_CODE = process.env.TBK_API_KEY_ID || '597055555532'; // Código de comercio de prueba
const API_KEY = process.env.TBK_API_KEY_SECRET || '579B532A7440BB0C9079DED94D31EA1615BACEB56610332264630D42D0A26E1DB'; // API Key de prueba
const BASE_URL = process.env.BASE_URL || 'https://antoniocastro.cl'; // Cambia a tu dominio en producción

// Detección automática de Modo Prueba
const IS_TEST_MODE = COMMERCE_CODE === '597055555532';

if (IS_TEST_MODE) {
    console.log("⚠️ AVISO: Corriendo en MODO PRUEBA (Transbank Testing).");
    console.log("   Los pagos serán simulados.");
}

module.exports = {
    WebpayPlus,
    COMMERCE_CODE,
    API_KEY,
    IS_TEST_MODE,
    BASE_URL
};
