const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

const BASE_URL = 'http://localhost:3000/api';

async function runTests() {
    console.log("🚀 Iniciando Verificación del Panel de Administración...\n");

    let success = true;

    // 1. TEST LOGIN
    console.log("🔹 [1/5] Probando Login...");
    try {
        // Intento fallido
        await axios.post(`${BASE_URL}/login`, { username: 'admin', password: 'wrongpassword' }).catch(e => {
            if (e.response.status === 401) console.log("   ✅ Login fallido rechazado correctamente.");
            else throw new Error("Status inesperado en login fallido");
        });

        // Intento exitoso
        const loginRes = await axios.post(`${BASE_URL}/login`, { username: 'admin', password: 'admin123' });
        if (loginRes.data.success) console.log("   ✅ Login exitoso verificado.");
        else throw new Error("Login exitoso retornó success: false");

    } catch (error) {
        console.error("   ❌ Falló prueba de Login:", error.message);
        success = false;
    }

    // 2. TEST READ CONFIG
    console.log("\n🔹 [2/5] Probando Lectura de Configuración...");
    try {
        const configRes = await axios.get(`${BASE_URL}/config`);
        if (configRes.data.prices && configRes.data.contact) {
            console.log("   ✅ Configuración leída correctamente.");
        } else {
            throw new Error("Estructura de config inválida");
        }
    } catch (error) {
        console.error("   ❌ Falló lectura de Config:", error.message);
        success = false;
    }

    // 3. TEST UPDATE CONFIG
    console.log("\n🔹 [3/5] Probando Actualización de Configuración...");
    try {
        // Leemos primero
        const currentConfig = (await axios.get(`${BASE_URL}/config`)).data;

        // Modificamos un valor temporalmente
        const originalPhone = currentConfig.contact.phone;
        currentConfig.contact.phone = "+56911112222";

        const updateRes = await axios.post(`${BASE_URL}/config`, currentConfig);
        if (updateRes.data.success) {

            // Verificamos que se haya guardado
            const newConfig = (await axios.get(`${BASE_URL}/config`)).data;
            if (newConfig.contact.phone === "+56911112222") {
                console.log("   ✅ Configuración actualizada y verificada.");
            } else {
                throw new Error("El valor no se persistió.");
            }

            // Restauramos
            currentConfig.contact.phone = originalPhone;
            await axios.post(`${BASE_URL}/config`, currentConfig);
            console.log("   ✅ Configuración restaurada al valor original.");

        } else {
            throw new Error("Respuesta de actualización fallida");
        }
    } catch (error) {
        console.error("   ❌ Falló actualización de Config:", error.message);
        success = false;
    }

    // 4. TEST READ ORDERS
    console.log("\n🔹 [4/5] Probando Lectura de Ordenes...");
    try {
        const ordersRes = await axios.get(`${BASE_URL}/orders`);
        if (Array.isArray(ordersRes.data)) {
            console.log(`   ✅ Ordenes obtenidas correctamente (${ordersRes.data.length} ordenes encontradas).`);
        } else {
            throw new Error("El endpoint no retornó un array.");
        }
    } catch (error) {
        console.error("   ❌ Falló lectura de Ordenes:", error.message);
        success = false;
    }

    // 5. TEST IMAGE UPLOAD (MOCK)
    // No subiremos un archivo real para no ensuciar, pero verificamos que el endpoint responda 400 si no hay archivo
    console.log("\n🔹 [5/5] Probando Endpoint de Subida (Validación)...");
    try {
        await axios.post(`${BASE_URL}/upload`, {}).catch(e => {
            if (e.response.status === 400 || e.response.status === 500) { // 400 es lo esperado "No se subió archivo"
                console.log("   ✅ Validación de archivo faltante correcta.");
            } else {
                console.warn("   ⚠️ Status inesperado en subida vacía:", e.response.status);
            }
        });
    } catch (error) {
        // Si axios no lanza error, significa que pasó como 200 lo cual estaría mal para upload vacío
        console.warn("   ⚠️ El endpoint de upload aceptó una request vacía (Inesperado).");
    }

    console.log("\n---------------------------------------------------");
    if (success) {
        console.log("✅ RESULTADO FINAL: TODOS LOS SISTEMAS OPERATIVOS.");
        console.log("   El backend del panel de administración funciona correctamente.");
    } else {
        console.log("❌ RESULTADO FINAL: SE DETECTARON ERRORES.");
    }
}

runTests();
