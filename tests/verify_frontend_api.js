const axios = require('axios');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';
const API_URL = 'http://localhost:3000/api';

async function runTests() {
    console.log("🚀 Iniciando Verificación de la Página Web (Frontend APIs)...\n");

    let success = true;

    // 1. TEST HOMEPAGE LOADING
    console.log("🔹 [1/4] Probando Carga de Página Principal...");
    try {
        const res = await axios.get(BASE_URL);
        if (res.status === 200 && res.data.includes('<title>Sorteos Premium')) {
            console.log("   ✅ Página de inicio (HTML) servida correctamente.");
        } else {
            throw new Error("El HTML no parece ser el correcto.");
        }
    } catch (error) {
        console.error("   ❌ Falló carga de Homepage:", error.message);
        success = false;
    }

    // 2. TEST CONFIG LOADING (Vital for Frontend)
    console.log("\n🔹 [2/4] Probando API de Configuración...");
    try {
        const res = await axios.get(`${API_URL}/config`);
        if (res.data.prices && res.data.texts) {
            console.log("   ✅ API de Configuración responde datos válidos.");
        } else {
            throw new Error("Datos de configuración incompletos.");
        }
    } catch (error) {
        console.error("   ❌ Falló API Config:", error.message);
        success = false;
    }

    // 3. TEST PAYMENT CREATION FLOW
    console.log("\n🔹 [3/4] Probando Creación de Orden de Pago...");
    let token = null;
    try {
        const payload = {
            amount: 3000,
            email: "test@checker.com",
            name: "Usuario Test Frontend",
            subject: "Prueba Automática"
        };
        const res = await axios.post(`${API_URL}/create_payment`, payload);

        if (res.data.url && res.data.token) {
            console.log("   ✅ Orden de pago creada exitosamente (Flow/Simulación).");
            token = res.data.token;
        } else {
            throw new Error("Respuesta de pago inválida (falta url o token).");
        }
    } catch (error) {
        console.error("   ❌ Falló Creación de Pago:", error.message);
        success = false;
    }

    // 4. TEST PAYMENT STATUS CHECK (Simulated)
    // Sólo si tuvimos token en el paso anterior
    if (token) {
        console.log("\n🔹 [4/4] Probando Verificación de Estado de Pago...");
        try {
            const res = await axios.get(`${API_URL}/check_status/${token}`);
            // En modo simulación o real, debería devolver un status
            if (res.data.status !== undefined) {
                console.log(`   ✅ Verificación de estado operativa. Status: ${res.data.status}`);
            } else {
                throw new Error("Respuesta de status inválida.");
            }
        } catch (error) {
            console.error("   ❌ Falló Verificación de Estado:", error.message);
            success = false;
        }
    } else {
        console.log("\n⚠️ [4/4] Saltando verificación de estado (no hubo token previo).");
    }

    console.log("\n---------------------------------------------------");
    if (success) {
        console.log("✅ RESULTADO FINAL: BACKEND DE FRONTEND OPERATIVO.");
        console.log("   La página web tiene acceso correcto a todos sus servicios vitales.");
    } else {
        console.log("❌ RESULTADO FINAL: SE DETECTARON PROBLEMAS.");
    }
}

runTests();
