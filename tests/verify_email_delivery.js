const axios = require('axios');

async function testEmailDelivery() {
    const email = "derek.ducassou.m@gmail.com"; // Usuario real
    console.log(`Iniciando prueba de envío de correo a: ${email}...`);

    // Generar Token con monto y EMAIL incrustados
    const amount = 3000; // 1 Ticket simple
    const mockToken = `MOCK_TOKEN_AMT_${amount}_EMAIL_${email}_ORD-${Date.now()}`;

    const url = `http://localhost:3000/api/check_status/${mockToken}`;

    console.log(`Verificando status en: ${url}`);

    try {
        const response = await axios.get(url);
        const data = response.data;

        console.log("Respuesta Servidor (Data Mock):");
        console.log(`Monto: ${data.amount}`);
        console.log(`Email Payer: ${data.payer}`);

        console.log("\n✅ Prueba enviada. Por favor verifica tu bandeja de entrada (y spam).");
        console.log(`Deberías recibir un correo en: ${data.payer}`);
    } catch (e) {
        console.error("Error:", e.message);
    }
}

testEmailDelivery();
