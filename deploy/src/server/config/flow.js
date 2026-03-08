const crypto = require('crypto');

// --- CONFIGURACIÓN FLOW (SANDBOX POR DEFECTO) ---
const FLOW_API_URL = 'https://www.flow.cl/api';
const FLOW_API_KEY = 'YOUR_API_KEY_HERE';
const FLOW_SECRET_KEY = 'YOUR_SECRET_KEY_HERE';
const BASE_URL = 'http://localhost:3000';

// Detección automática de Modo Prueba
const IS_TEST_MODE = FLOW_API_KEY === 'YOUR_API_KEY_HERE';

if (IS_TEST_MODE) {
    console.log("⚠️ AVISO: Corriendo en MODO PRUEBA (Sin llaves de Flow reales).");
    console.log("   Los pagos serán simulados localmente.");
}

function sign(params) {
    const keys = Object.keys(params).sort();
    let toSign = "";
    keys.forEach(key => {
        toSign += key + params[key];
    });
    const signature = crypto.createHmac('sha256', FLOW_SECRET_KEY)
        .update(toSign)
        .digest('hex');
    return signature;
}

module.exports = {
    FLOW_API_URL,
    FLOW_API_KEY,
    IS_TEST_MODE,
    BASE_URL,
    sign
};
