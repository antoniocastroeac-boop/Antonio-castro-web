const axios = require('axios');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';

async function runTest() {
    try {
        console.log("1. Login...");
        const loginRes = await axios.post(`${BASE_URL}/api/login`, {
            username: 'admin',
            password: 'admin123'
        });

        if (!loginRes.data.success) {
            console.error("Login failed");
            return;
        }

        const token = loginRes.data.token;
        const config = { headers: { Authorization: `Bearer ${token}` } };
        console.log("Login successful, token obtained.");

        // 2. Read Config
        console.log("2. GET Config...");
        let res = await axios.get(`${BASE_URL}/api/config`, config);
        let currentConfig = res.data;
        console.log("Current Maintenance Active:", currentConfig.maintenance?.active);

        // 3. Set Active = TRUE
        console.log("3. Setting Maintenance Active = TRUE");
        if (!currentConfig.maintenance) currentConfig.maintenance = {};
        currentConfig.maintenance.active = true;

        await axios.post(`${BASE_URL}/api/config`, currentConfig, config);

        // Verify
        res = await axios.get(`${BASE_URL}/api/config`, config);
        if (res.data.maintenance.active === true) {
            console.log("SUCCESS: Maintenance is now TRUE");
        } else {
            console.error("FAILURE: Maintenance is NOT TRUE");
        }

        // 4. Set Active = FALSE (The Reported Issue)
        console.log("4. Setting Maintenance Active = FALSE");
        currentConfig.maintenance.active = false;

        await axios.post(`${BASE_URL}/api/config`, currentConfig, config);

        // Verify
        res = await axios.get(`${BASE_URL}/api/config`, config);
        if (res.data.maintenance.active === false) {
            console.log("SUCCESS: Maintenance is now FALSE");
        } else {
            console.error("FAILURE: Maintenance is still TRUE (Bug Reproduced!)");
            console.log("Actual Config:", JSON.stringify(res.data.maintenance, null, 2));
        }

    } catch (e) {
        console.error("Error running test:", e.message);
        if (e.response) {
            console.error("Response data:", e.response.data);
        }
    }
}

runTest();
