const axios = require('axios');

async function testQuantityFix() {
    console.log("Iniciando prueba (49 Tickets por $122.500)...");

    // Generar Token con monto incrustado
    const amount = 122500;
    const mockToken = `MOCK_TOKEN_AMT_${amount}_ORD-${Date.now()}`;

    const url = `http://localhost:3000/api/check_status/${mockToken}`;

    console.log(`Verificando status en: ${url}`);

    try {
        const response = await axios.get(url);
        const data = response.data;

        console.log("Respuesta Servidor:");
        console.log(`Monto: ${data.amount}`);
        // Nota: el endpoint retorna mockData, pero la cantidad de tickets calculada se ve en CONSOLA del servidor
        // o en el HTML del correo si pudiéramos interceptarlo.
        // Pero, como el servidor hace console.log, lo veremos en la salida del comando.

        console.log("Prueba enviada. Revisa la consola del servidor para ver: 'Total Tickets: 49'");
    } catch (e) {
        console.error("Error:", e.message);
    }
}

testQuantityFix();
