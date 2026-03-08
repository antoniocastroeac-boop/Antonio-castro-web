const axios = require('axios');

async function testFullFlow() {
    try {
        console.log("1. CREANDO ORDEN DE PAGO (SIMULADA)...");
        const payload = {
            amount: 5000,
            email: 'derek.ducassou.m@gmail.com', // User's email
            name: 'Derek User Pro',
            subject: 'Compra Real Test'
        };

        const createRes = await axios.post('http://localhost:3000/api/create_payment', payload);
        const { token } = createRes.data;

        console.log("   -> Token Recibido:", token);
        if (!token) return;

        console.log("\n2. VERIFICANDO ESTADO (Disparando Email Real)...");
        const statusRes = await axios.get(`http://localhost:3000/api/check_status/${token}`);

        console.log("   -> Estado:", statusRes.data.status === 2 ? "PAGADO" : "PENDIENTE");
        console.log("   -> Email:", statusRes.data.payer);
        console.log("\n[EXITO] El servidor ha intentado enviar el correo real.");

    } catch (error) {
        console.error("Test Failed!", error.message);
    }
}

testFullFlow();
