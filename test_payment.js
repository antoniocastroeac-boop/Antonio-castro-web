const axios = require('axios');

async function testPayment() {
    try {
        const payload = {
            amount: 3000,
            email: 'test@example.com',
            name: 'Test Tester',
            phone: '+56912345678',
            tickets: 1,
            subject: 'Test Payment'
        };

        console.log("Sending payment request...", payload);
        const response = await axios.post('http://localhost:3000/api/create_payment', payload);

        console.log("Success! Response:", response.data);
    } catch (error) {
        console.error("Payment Failed!", error.message);
        if (error.response) {
            console.error("Status:", error.response.status);
            console.error("Data:", error.response.data);
        }
    }
}

testPayment();
