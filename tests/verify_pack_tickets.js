const axios = require('axios');

async function testPackPayment() {
    try {
        console.log("Iniciando prueba de compra de PACK ($10.000 -> 4 Tickets)...");

        // 1. Crear Orden
        const createResponse = await axios.post('http://localhost:3000/api/create_payment', {
            amount: 10000,
            email: 'test_pack@cliente.cl',
            name: 'Cliente Pack Test',
            subject: 'Compra Pack Rifas'
        });

        console.log("Orden Creada:", createResponse.data);
        const { token, url } = createResponse.data;

        if (!token) {
            console.error("Error: No se recibió token");
            return;
        }

        // 2. Verificar Status (Simulando pago exitoso)
        console.log(`Verificando status para token: ${token}...`);
        const statusResponse = await axios.get(`http://localhost:3000/api/check_status/${token}`);

        console.log("Respuesta de Status:", statusResponse.data);
        console.log("Prueba Finalizada. Revisa la consola del servidor para ver el email simulado con MÚLTIPLES tickets.");

    } catch (error) {
        console.error("Error en el test:", error.message);
        if (error.response) console.error("Detalle:", error.response.data);
    }
}

testPackPayment();
