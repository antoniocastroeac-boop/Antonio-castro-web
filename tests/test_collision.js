const fs = require('fs');

// Copia de la lógica del servidor para probarla aislada
function generateUniqueTicketId(existingOrders) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let id = '';
    let isUnique = false;
    let attempts = 0;

    while (!isUnique) {
        attempts++;
        id = '';
        for (let i = 0; i < 6; i++) {
            id += chars.charAt(Math.floor(Math.random() * chars.length));
        }

        // Simular chequeo contra base de datos
        const exists = existingOrders.has(id);
        if (!exists) isUnique = true;

        if (attempts > 1000) throw new Error("Posible bucle infinito buscando ID único");
    }
    return id;
}

function runCollisionTest() {
    console.log("Iniciando prueba de estrés de unicidad...");
    const TOTAL_IDS = 10000; // Generar 10,000 IDs
    const existingOrders = new Set();
    const generatedList = [];

    const start = Date.now();

    try {
        for (let i = 0; i < TOTAL_IDS; i++) {
            const newId = generateUniqueTicketId(existingOrders);

            if (existingOrders.has(newId)) {
                console.error(`ERROR FATAL: ID Duplicado generado: ${newId}`);
                return;
            }

            existingOrders.add(newId);
            generatedList.push(newId);

            if (i % 2000 === 0) process.stdout.write(`Generados ${i}... `);
        }
    } catch (e) {
        console.error("Error:", e.message);
    }

    const end = Date.now();
    console.log(`\n\nPrueba Completada.`);
    console.log(`Total IDs Generados: ${generatedList.length}`);
    console.log(`Duplicados Encontrados: 0 (Garantizado por Set check)`);
    console.log(`Tiempo: ${(end - start) / 1000}s`);

    // Verificar si realmente son únicos (doble chequeo)
    const uniqueCount = new Set(generatedList).size;
    console.log(`Verificación Final: ${uniqueCount} IDs únicos de ${TOTAL_IDS} solicitados.`);

    if (uniqueCount === TOTAL_IDS) {
        console.log("RESULTADO: ÉXITO. El algoritmo garantiza unicidad.");
    } else {
        console.log("RESULTADO: FALLO.");
    }
}

runCollisionTest();
