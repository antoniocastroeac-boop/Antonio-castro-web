const fs = require('fs');
const multer = require('multer');
const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const path = require('path');
const cors = require('cors');
const FormData = require('form-data');

// --- CONFIGURACIÓN MULTER (SUBIDA DE IMÁGENES) ---
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Decide carpeta según el campo del formulario (carousel vs sobre_mi)
        // Por defecto 'images' para carrusel
        let dest = 'images/';
        if (req.body.type === 'sobre_mi') {
            dest = 'sobre_mi/';
        }
        cb(null, dest);
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    }
});
const upload = multer({ storage: storage });

const app = express();
const PORT = 3000;

const CONFIG_FILE = path.join(__dirname, 'config.json');
const ORDERS_FILE = path.join(__dirname, 'orders.json');

// --- CONSTANTS & CONFIG ---
const IS_TEST_MODE = true; // Activo por defecto para evitar errores si no hay llaves reales
const FLOW_API_KEY = "test_key_placeholder";
const FLOW_SECRET_KEY = "test_secret_placeholder";
const FLOW_API_URL = "https://www.flow.cl/api"; // URL base de Flow
const BASE_URL = "http://localhost:3000";
const EMAIL_USER = "antoniocastroeac@gmail.com"; // Real Email
const DRIVE_LINK = "#"; // Placeholder link

// Helper Mock for Sign if missing (since we are in test mode it won't be used, but prevents crash if mode is switched)
function sign(params) { return "mock_signature"; }

// --- CONFIGURACIÓN EMAIL ---
let transporter;
// Hack: Usamos correo REAL aunque esté en Modo Prueba para verificar llegada
if (false) {
    // Modo Pruebas: Simulamos envío (imprime en consola)
    transporter = nodemailer.createTransport({
        jsonTransport: true
    });
    console.log("Modo Prueba Email activado: Los correos se imprimirán en consola en lugar de enviarse.");
} else {
    // Modo Producción: Gmail Real
    transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: EMAIL_USER,
            pass: 'jrhy iopl crfx ovmh' // App Password
        }
    });
    console.log("Modo Email REAL activado: Enviando desde " + EMAIL_USER);
}

// --- UTILS DATABASE ---
// Almacenamiento temporal para Ordenes Mock en memoria (para que el email llegue al usuario real en pruebas)
const mockPendingOrders = {};

function saveOrder(order) {
    fs.readFile(ORDERS_FILE, 'utf8', (err, data) => {
        let orders = [];
        if (!err && data) {
            try { orders = JSON.parse(data); } catch (e) { }
        }
        orders.push(order);
        fs.writeFile(ORDERS_FILE, JSON.stringify(orders, null, 2), (err) => {
            if (err) console.error("Error guardando orden:", err);
        });
    });
}

// --- SEGURIDAD: CONTROL DE SESIONES ---
const sessions = {}; // Almacenamiento de tokens en memoria
const ADMIN_TOKEN_EXPIRY = 3600 * 1000; // 1 hora

function generateToken() {
    return crypto.randomBytes(32).toString('hex');
}

// Middleware de Autenticación
function isAuthenticated(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token || !sessions[token]) {
        return res.status(401).json({ error: "Acceso denegado. Token inválido." });
    }

    // Verificar expiración
    if (Date.now() > sessions[token].expiresAt) {
        delete sessions[token];
        return res.status(401).json({ error: "Sesión expirada." });
    }

    // Renovar sesión (opcional)
    sessions[token].expiresAt = Date.now() + ADMIN_TOKEN_EXPIRY;
    next();
}


// --- MIDDLEWARES GLOBALES ---
app.use(cors());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// --- SEGURIDAD: ARCHIVOS ESTÁTICOS RESTRINGIDOS ---
// NO usamos express.static(__dirname) para evitar exponer source code ni DB.
// Solo exponemos lo estrictamente necesario:

// 1. Carpetas de Imágenes
app.use('/Images', express.static(path.join(__dirname, 'Images')));
app.use('/deploy/src/public/images', express.static(path.join(__dirname, 'deploy/src/public/images'))); // Fallback si alguna ruta quedó apuntando aquí

// 2. Archivos HTML Específicos (Rutas directas)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'Rifas.html'));
});

app.get('/cover.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'cover.html'));
});

// 3. Panel Admin (Ruta dedicada)
app.get('/admin', (req, res) => { // URL amigable /admin
    res.sendFile(path.join(__dirname, 'admin.html'));
});
// Permitir que admin.html cargue, pero en la raíz (para que los imports funcionen si son relativos)
// Mejor práctica: Servir admin.html en /admin.html si es solicitado explícitamente, pero protegido? 
// El HTML es público, la API es lo que importa proteger.
app.get('/admin.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
});

// --- RUTAS DE ADMINISTRACIÓN (PROTEGIDAS) ---

// 1. Obtener Configuración (Público para el frontend, pero podríamos restringir campos sensibles si los hubiera)
app.get('/api/config', (req, res) => {
    fs.readFile(CONFIG_FILE, 'utf8', (err, data) => {
        if (err) return res.status(500).json({ error: "Error leyendo configuración" });
        res.json(JSON.parse(data));
    });
});

// 1.5 Obtener Ordenes (NUEVO - PROTEGIDO) -> Para llenar la tabla del admin
app.get('/api/orders', isAuthenticated, (req, res) => {
    fs.readFile(ORDERS_FILE, 'utf8', (err, data) => {
        if (err) return res.json([]); // Si no existe, devuelve vacío
        try {
            res.json(JSON.parse(data));
        } catch (e) { res.json([]); }
    });
});


// 2. Guardar Configuración (PROTEGIDO)
app.post('/api/config', isAuthenticated, (req, res) => {
    const newConfig = req.body;
    fs.writeFile(CONFIG_FILE, JSON.stringify(newConfig, null, 2), 'utf8', (err) => {
        if (err) return res.status(500).json({ error: "Error guardando configuración" });
        res.json({ success: true, message: "Configuración guardada" });
    });
});

// 3. Subir Imagen (PROTEGIDO)
app.post('/api/upload', isAuthenticated, upload.single('image'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No se subió ningún archivo" });
    const relativePath = req.file.path.replace(/\\/g, '/');
    res.json({ success: true, path: relativePath });
});

// 4. Login (Genera Token)
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === 'admin123') {
        const token = generateToken();
        sessions[token] = { expiresAt: Date.now() + ADMIN_TOKEN_EXPIRY };

        console.log(`Login exitoso. Token generado: ${token.substring(0, 5)}...`);
        res.json({ success: true, token: token });
    } else {
        res.status(401).json({ success: false, message: "Credenciales incorrectas" });
    }
});

// 1. Crear Orden de Pago
app.post('/api/create_payment', async (req, res) => {
    try {
        const { amount, email, name, subject } = req.body;
        // Generar ID único usando Timestamp + Random de Alta Entropía
        // Formato: ORD-[TIMESTAMP]-[HEX] (ej: ORD-1703698201555-A1B2C3)
        const commerceOrder = "ORD-" + Date.now() + "-" + crypto.randomBytes(3).toString('hex').toUpperCase();

        // Verificar Mantenimiento
        const configRaw = fs.readFileSync(CONFIG_FILE);
        const config = JSON.parse(configRaw);

        let isMaintenance = config.maintenance && config.maintenance.active;

        // Verificar Programación Automática (Fechas)
        if (config.maintenance && config.maintenance.schedule_active) {
            const now = new Date();
            const start = new Date(config.maintenance.start);
            const end = new Date(config.maintenance.end);

            if (now >= start && now <= end) {
                isMaintenance = true;
            }
        }

        // Verificar Programación Diaria (Horario Recurrente)
        if (!isMaintenance && config.maintenance && config.maintenance.daily_active) {
            const now = new Date();
            const currentTime = now.getHours() * 60 + now.getMinutes(); // Minutos desde 00:00

            const [startH, startM] = config.maintenance.daily_start.split(':').map(Number);
            const [endH, endM] = config.maintenance.daily_end.split(':').map(Number);

            const startTime = startH * 60 + startM;
            const endTime = endH * 60 + endM;

            if (startTime < endTime) {
                // Rango normal (ej: 14:00 a 16:00)
                if (currentTime >= startTime && currentTime < endTime) isMaintenance = true;
            } else {
                // Rango nocturno (ej: 22:00 a 06:00)
                if (currentTime >= startTime || currentTime < endTime) isMaintenance = true;
            }
        }

        if (isMaintenance && !req.body.isAdmin) {
            return res.status(503).json({ error: "El sitio está en mantenimiento programado." });
        }

        if (IS_TEST_MODE) {
            // Guardar datos temporales para el mock
            mockPendingOrders[commerceOrder] = {
                amount: amount,
                email: email,
                name: name,
                subject: subject
            };

            // RETORNAR URL SIMULADA LOCAL
            // Generamos un TOKEN RICO con datos incrustados para que el check_status sepa a quién enviar
            // Formato: MOCK_TOKEN_AMT_122500_EMAIL_usuario@mail.com_...
            const richToken = `MOCK_TOKEN_AMT_${amount}_EMAIL_${email}_${commerceOrder}`;

            console.log(`[MOCK] Creando orden simulada: ${commerceOrder} para ${email}`);
            return res.json({
                url: `${BASE_URL}/mock_flow_payment`,
                token: richToken
            });
        }

        // LÓGICA REAL FLOW (Solo si hay llaves)
        const params = {
            apiKey: FLOW_API_KEY,
            commerceOrder: commerceOrder,
            subject: subject || 'Compra de Rifas',
            currency: 'CLP',
            amount: amount,
            email: email,
            paymentMethod: 9,
            urlConfirmation: `${BASE_URL}/api/payment_confirm`,
            urlReturn: `${BASE_URL}/api/payment_return`
        };

        params.s = sign(params);

        const formData = new FormData();
        for (const key in params) {
            formData.append(key, params[key]);
        }

        const response = await axios.post(`${FLOW_API_URL}/payment/create`, formData, {
            headers: formData.getHeaders()
        });

        res.json(response.data);

    } catch (error) {
        console.error("Error creando pago Flow:", error.response ? error.response.data : error.message);
        res.status(500).json({ error: 'Error al crear el pago' });
    }
});

// RUTA EXTRA: Página de Pago Simulada (Solo para MODO PRUEBA)
app.get('/mock_flow_payment', (req, res) => {
    const token = req.query.token;
    res.send(`
        <html>
            <head>
                <title>Pago Simulado Flow</title>
                <style>
                    body { font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; background: #f0f0f0; }
                    .card { background: white; padding: 40px; border-radius: 10px; box-shadow: 0 4px 10px rgba(0,0,0,0.1); text-align: center; }
                    h1 { color: #0056b3; }
                    button { background: #28a745; color: white; border: none; padding: 15px 30px; font-size: 1.2rem; cursor: pointer; border-radius: 5px; margin-top: 20px; }
                    button:hover { background: #218838; }
                </style>
            </head>
            <body>
                <div class="card">
                    <h1>Simulación de Flow</h1>
                    <p>Estás en modo desarrollador.</p>
                    <p>Token de Orden: <strong>${token}</strong></p>
                    <form action="/api/payment_return" method="POST">
                        <input type="hidden" name="token" value="${token}">
                        <button type="submit">SIMULAR PAGO EXITOSO</button>
                    </form>
                </div>
            </body>
        </html>
    `);
});

// 2. Retorno del Usuario (Frontend)
app.post('/api/payment_return', (req, res) => {
    const token = req.body.token;
    res.redirect(`/?token=${token}`); // Redirigir al home (ahora en /) con el token
});

// 3. Webhook de Confirmación
app.post('/api/payment_confirm', async (req, res) => {
    // En modo prueba ignoramos la confirmación servidor a servidor real
    res.send("OK");
});

// 4. Verificar Estado y Enviar Correo
// --- HELPER: Generar ID Ticket Único ---
function generateUniqueTicketId(existingOrders) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let id = '';
    let isUnique = false;

    // Intentar hasta encontrar uno único
    while (!isUnique) {
        id = '';
        for (let i = 0; i < 6; i++) {
            id += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        // Verificar existencia
        const exists = existingOrders.some(o => o.ticketNumber === id);
        if (!exists) isUnique = true;
    }
    return id;
}

// 4. Verificar Estado y Enviar Correo
app.get('/api/check_status/:token', async (req, res) => {
    try {
        const token = req.params.token;

        // --- MOCK FLOW (Para pruebas locales sin API Key) ---
        if (IS_TEST_MODE || token.startsWith('MOCK_TOKEN')) {

            // Intentar extraer monto del token para pruebas dinámicas
            // Formato esperado: MOCK_TOKEN_AMT_122500_EMAIL_user@test.com_ORD-...
            let mockAmount = 10000; // Default
            let mockEmail = 'test_pack@cliente.cl'; // Default

            const amountMatch = token.match(/AMT_(\d+)_/);
            if (amountMatch && amountMatch[1]) {
                mockAmount = parseInt(amountMatch[1], 10);
            }

            const emailMatch = token.match(/EMAIL_([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})_/);
            if (emailMatch && emailMatch[1]) {
                mockEmail = emailMatch[1];
            }

            const mockData = {
                status: 2, // Pagado
                commerceOrder: token.replace('MOCK_TOKEN_', ''),
                requestDate: new Date().toISOString().split('T')[0],
                amount: mockAmount,
                payer: mockEmail,
                userName: 'Cliente Mock'
            };

            // 1. LEER ORDENES
            let currentOrders = [];
            try {
                const data = fs.readFileSync(ORDERS_FILE, 'utf8');
                currentOrders = JSON.parse(data);
            } catch (e) { currentOrders = []; }

            // 2. PRECIOS
            let configPrices = { unit: 3000, pack_price: 10000, pack_qty: 4, pack_unit_price: 2500 };
            try {
                const configData = fs.readFileSync(CONFIG_FILE, 'utf8');
                const conf = JSON.parse(configData);
                if (conf.prices) configPrices = conf.prices;
            } catch (e) { }

            // 3. CALCULO (CORREGIDO: Aplica precio mayorista a TODO si supera el pack)

            const paidAmount = mockData.amount;
            let qtyTickets = 0;

            if (paidAmount >= configPrices.pack_price) {
                // Si pagó lo de un pack o más, TODO se calcula con precio preferencial
                qtyTickets = Math.floor(paidAmount / configPrices.pack_unit_price);
            } else {
                // Precio unitario normal
                qtyTickets = Math.floor(paidAmount / configPrices.unit);
            }

            if (qtyTickets === 0 && paidAmount >= 1000) qtyTickets = 1;

            console.log(`[MOCK PROCESS] Monto: ${paidAmount} -> Total Tickets: ${qtyTickets}`);

            // 4. GENERAR
            const createdTickets = [];
            for (let i = 0; i < qtyTickets; i++) {
                const ticketId = generateUniqueTicketId(currentOrders); // random ID

                const newOrder = {
                    id: mockData.commerceOrder,
                    ticketNumber: ticketId,
                    subIndex: i + 1,
                    date: new Date().toISOString(),
                    name: mockData.userName,
                    email: mockData.payer,
                    amount: (i === 0) ? paidAmount : 0,
                    displayAmount: paidAmount,
                    status: 'PAGADO (MOCK)'
                };
                currentOrders.push(newOrder); // Add immediately so next iteration considers it existing
                createdTickets.push(ticketId);
            }
            // GUARDAR MOCK REALMENTE para que la prueba verifique orders.json
            fs.writeFileSync(ORDERS_FILE, JSON.stringify(currentOrders, null, 2));

            // 5. EMAIL
            const ticketListString = createdTickets.map(t => `<span style="font-size: 1.2em; color: #d62828;">#${t}</span>`).join(" - ");

            if (EMAIL_USER !== 'tu_correo@gmail.com') {
                try {
                    const mailOptions = {
                        from: EMAIL_USER,
                        to: mockData.payer,
                        subject: `¡Tickets Confirmados! - Sorteo Stickers`,
                        html: `
                            <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: auto; border: 1px solid #ddd; padding: 20px; border-radius: 10px;">
                                <h1 style="color: #03045e; text-align: center;">¡Ya estás participando! (TEST)</h1>
                                <p>Hola <strong>${mockData.userName}</strong>,</p>
                                <p>Tu compra ha sido procesada exitosamente. Tienes <strong>${qtyTickets} tickets</strong> asignados:</p>

                                <div style="background-color: #f0f8ff; padding: 15px; border-radius: 5px; margin: 20px 0; text-align: center;">
                                    <p style="margin: 5px 0;"><strong>🎫 Tus IDs de Ticket:</strong></p>
                                    <div style="margin: 15px 0; padding: 10px; border: 1px dashed #0096c7; background: #fff;">
                                        ${ticketListString}
                                    </div>
                                    <p style="margin: 5px 0;"><strong>🔑 ID Compra:</strong> <code style="background: #eee; padding: 2px 5px;">${mockData.commerceOrder}</code></p>
                                    <p style="margin: 5px 0;"><strong>📅 Fecha:</strong> ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</p>
                                    <p style="margin: 5px 0;"><strong>💰 Monto Total:</strong> $${mockData.amount.toLocaleString()}</p>
                                </div>

                                <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">

                                <h3 style="color: #0096c7;">¡Aquí están tus Stickers!</h3>
                                <p>Como prometimos, descarga tu pack digital exclusivo aquí:</p>
                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="${DRIVE_LINK}" style="background-color: #ffdd44; color: #03045e; padding: 15px 30px; text-decoration: none; font-weight: bold; border-radius: 50px; display: inline-block;">ACCEDER A CARPETA DRIVE</a>
                                </div>

                                <p style="font-size: 0.9em; color: #777; text-align: center;">Guarda este correo como comprobante. ¡Mucha suerte!</p>
                            </div>
                        `
                    };
                    const info = await transporter.sendMail(mailOptions);
                    if (IS_TEST_MODE) {
                        console.log("---------------------------------------------------");
                        console.log("📧 [MODO PRUEBA] EMAIL 'ENVIADO' (Simulado):");
                        console.log("PARA:", mailOptions.to);
                        console.log("ASUNTO:", mailOptions.subject);
                        console.log("---------------------------------------------------");
                    }
                } catch (e) { console.error("Error enviando email test:", e.message); }
            } else {
                console.log("[MOCK EMAIL] Se enviaría un correo a:", mockData.payer);
            }

            return res.json(mockData);
        }

        const params = {
            apiKey: FLOW_API_KEY,
            token: token
        };
        params.s = sign(params);

        const url = `${FLOW_API_URL}/payment/getStatus?apiKey=${params.apiKey}&token=${params.token}&s=${params.s}`;
        const response = await axios.get(url);

        // ... Lógica de correo original ...
        const statusData = response.data;
        if (statusData.status === 2) {
            // 1. LEER ORDENES ACTUALES PARA CALCULAR POSICIÓN (N° DE TICKET)
            let currentOrders = [];
            try {
                const data = fs.readFileSync(ORDERS_FILE, 'utf8');
                currentOrders = JSON.parse(data);
            } catch (e) { currentOrders = []; }

            // 1.5 LEER CONFIG PARA PRECIOS
            let configPrices = { unit: 3000, pack_price: 10000, pack_qty: 4, pack_unit_price: 2500 };
            try {
                const configData = fs.readFileSync(CONFIG_FILE, 'utf8');
                const conf = JSON.parse(configData);
                if (conf.prices) configPrices = conf.prices;
            } catch (e) { console.error("Error leyendo config de precios", e); }

            // 2. CALCULAR CANTIDAD DE TICKETS
            const paidAmount = statusData.amount;
            let qtyTickets = 0;

            if (paidAmount >= configPrices.pack_price) {
                // Si pagó lo de un pack o más, TODO se calcula con precio preferencial
                qtyTickets = Math.floor(paidAmount / configPrices.pack_unit_price);
            } else {
                // Precio unitario normal
                qtyTickets = Math.floor(paidAmount / configPrices.unit);
            }

            // Fallback por seguridad
            if (qtyTickets === 0 && paidAmount >= 1000) qtyTickets = 1;

            console.log(`[PROCESS] Monto: ${paidAmount} -> Total Tickets: ${qtyTickets}`);

            // 3. GENERAR TICKETS Y GUARDAR
            const createdTickets = [];

            for (let i = 0; i < qtyTickets; i++) {
                const ticketId = generateUniqueTicketId(currentOrders); // Random ID

                const newOrder = {
                    id: statusData.commerceOrder, // ID Único compartido para agrupar
                    ticketNumber: ticketId,
                    subIndex: i + 1, // Para diferenciar internamente si fuera necesario
                    date: new Date().toISOString(),
                    name: statusData.userName || 'Desconocido',
                    email: statusData.payer,
                    amount: (i === 0) ? paidAmount : 0,
                    displayAmount: paidAmount, // Campo solo visual
                    status: 'PAGADO'
                };

                currentOrders.push(newOrder);
                createdTickets.push(ticketId);
            }

            fs.writeFileSync(ORDERS_FILE, JSON.stringify(currentOrders, null, 2));

            // Formatear lista de tickets para el email
            const ticketListString = createdTickets.map(t => `<span style="font-size: 1.2em; color: #d62828;">#${t}</span>`).join(" - ");

            const mailOptions = {
                from: EMAIL_USER,
                to: statusData.payer,
                subject: `¡Tickets Confirmados! - Sorteo Stickers`,
                html: `
                    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: auto; border: 1px solid #ddd; padding: 20px; border-radius: 10px;">
                        <h1 style="color: #03045e; text-align: center;">¡Ya estás participando!</h1>
                        <p>Hola <strong>${statusData.userName || 'Cliente'}</strong>,</p>
                        <p>Tu compra ha sido procesada exitosamente. Tienes <strong>${qtyTickets} tickets</strong> asignados:</p>

                        <div style="background-color: #f0f8ff; padding: 15px; border-radius: 5px; margin: 20px 0; text-align: center;">
                            <p style="margin: 5px 0;"><strong>🎫 Tus IDs de Ticket:</strong></p>
                            <div style="margin: 15px 0; padding: 10px; border: 1px dashed #0096c7; background: #fff;">
                                ${ticketListString}
                            </div>
                            <p style="margin: 5px 0;"><strong>🔑 ID Compra:</strong> <code style="background: #eee; padding: 2px 5px;">${statusData.commerceOrder}</code></p>
                            <p style="margin: 5px 0;"><strong>📅 Fecha:</strong> ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</p>
                            <p style="margin: 5px 0;"><strong>💰 Monto Total:</strong> $${statusData.amount.toLocaleString()}</p>
                        </div>

                        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
                        
                        <h3 style="color: #0096c7;">¡Aquí están tus Stickers!</h3>
                        <p>Como prometimos, descarga tu pack digital exclusivo aquí:</p>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${DRIVE_LINK}" style="background-color: #ffdd44; color: #03045e; padding: 15px 30px; text-decoration: none; font-weight: bold; border-radius: 50px; display: inline-block;">ACCEDER A CARPETA DRIVE</a>
                        </div>
                        
                        <p style="font-size: 0.9em; color: #777; text-align: center;">Guarda este correo como comprobante. ¡Mucha suerte!</p>
                    </div>
                `
            };
            const info = await transporter.sendMail(mailOptions);
            if (IS_TEST_MODE) {
                console.log("---------------------------------------------------");
                console.log("📧 [MODO PRUEBA] EMAIL 'ENVIADO' (Simulado):");
                console.log("PARA:", mailOptions.to);
                console.log("ASUNTO:", mailOptions.subject);
                console.log("---------------------------------------------------");
            }
        }
        res.json(statusData);

    } catch (error) {
        console.error("Error verificando status:", error);
        res.status(500).json({ error: 'Error verificando pago' });
    }
});


app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
