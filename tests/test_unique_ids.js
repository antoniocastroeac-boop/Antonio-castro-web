const crypto = require('crypto');

console.log("🚀 Iniciando Prueba de Estrés de Unicidad de IDs...");

const ITERATIONS = 100000;
const ids = new Set();
let duplicates = 0;

console.log(`🔹 Generando ${ITERATIONS} IDs (Simulando alta carga)...`);

const startTime = Date.now();

for (let i = 0; i < ITERATIONS; i++) {
    // MISMA LÓGICA QUE EN EL SERVIDOR
    const commerceOrder = "ORD-" + Date.now() + "-" + crypto.randomBytes(8).toString('hex').toUpperCase();

    if (ids.has(commerceOrder)) {
        console.error(`❌ DUPLICADO DETECTADO: ${commerceOrder}`);
        duplicates++;
    }
    ids.add(commerceOrder);
}

const endTime = Date.now();
const duration = (endTime - startTime) / 1000;

console.log("\n---------------------------------------------------");
console.log(`✅ IDs Generados: ${ITERATIONS}`);
console.log(`❌ Duplicados:    ${duplicates}`);
console.log(`⏱️ Tiempo total:  ${duration} segundos`);
console.log("---------------------------------------------------");

if (duplicates === 0) {
    console.log("🏆 RESULTADO: PRUEBA SUPERADA EXITOSAMENTE.");
    console.log("   La probabilidad de colisión es estadísticamente nula.");
} else {
    console.log("⚠️ RESULTADO: PRUEBA FALLIDA. SE ENCONTRARON DUPLICADOS.");
}
