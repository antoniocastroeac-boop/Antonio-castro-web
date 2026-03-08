const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const axios = require('axios');
const FormData = require('form-data');

// Import configs
const upload = require('../config/uploads');
const { transporter, EMAIL_USER, DRIVE_LINK } = require('../config/email');
const { WebpayPlus, COMMERCE_CODE, API_KEY, IS_TEST_MODE, BASE_URL } = require('../config/transbank');

// Path to data files (relative to this file: ../../../data/)
const CONFIG_FILE = path.join(__dirname, '../../../data/config.json');
const ORDERS_FILE = path.join(__dirname, '../../../data/orders.json');

// --- RUTAS DE ADMINISTRACIÓN Y CONFIGURACIÓN ---

// Simple Auth Token (In-memory for this simple server)
// En producción reiniciar el servidor invalida los tokens (lo cual es aceptable aquí)
const ADMIN_TOKEN = "ADM-" + crypto.randomBytes(16).toString('hex');

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader === `Bearer ${ADMIN_TOKEN}`) {
        next();
    } else {
        res.status(401).json({ error: "No autorizado" });
    }
};

// 1. Obtener Configuración (Pública para que el frontend sepa precios)
router.get('/config', (req, res) => {
    fs.readFile(CONFIG_FILE, 'utf8', (err, data) => {
        if (err) {
            console.error("Error leyendo config:", err);
            return res.status(500).json({ error: "Error leyendo configuración" });
        }
        res.json(JSON.parse(data));
    });
});

// 2. Guardar Configuración (Admin - PROTEGIDO)
router.post('/config', authMiddleware, (req, res) => {
    const newConfig = req.body;
    fs.writeFile(CONFIG_FILE, JSON.stringify(newConfig, null, 2), 'utf8', (err) => {
        if (err) {
            console.error("Error guardando config:", err);
            return res.status(500).json({ error: "Error guardando configuración" });
        }
        res.json({ success: true, message: "Configuración guardada" });
    });
});

// 3. Subir Imagen (Admin - PROTEGIDO)
router.post('/upload', authMiddleware, upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "No se subió ningún archivo" });
    }
    // Devolvemos ruta relativa para que el frontend la use (ej: "images/foto.jpg")
    // Como public está servido en /, si guardamos en images/, la url es images/
    let relativePath = 'images/' + req.file.filename;
    if (req.body.type === 'sobre_mi') {
        relativePath = 'sobre_mi/' + req.file.filename;
    }

    res.json({ success: true, path: relativePath });
});

// 4. Login Simple (Admin)
// Rate Limit: 5 attempts per 15 minutes per IP
const loginRateLimit = new Map();

router.post('/login', (req, res) => {
    const ip = req.ip;
    const now = Date.now();
    const windowMs = 15 * 60 * 1000;

    let record = loginRateLimit.get(ip);
    if (!record) {
        record = { count: 0, startTime: now };
        loginRateLimit.set(ip, record);
    }

    // Reset window if passed
    if (now - record.startTime > windowMs) {
        record.count = 0;
        record.startTime = now;
    }

    if (record.count >= 5) {
        return res.status(429).json({ success: false, message: "Demasiados intentos. Intenta en 15 min." });
    }

    const { username, password } = req.body;
    // TODO: Mover credenciales a .env o config seguro
    if (username === 'admin' && password === 'admin123') {
        record.count = 0; // Reset on success
        res.json({ success: true, token: ADMIN_TOKEN });
    } else {
        record.count++;
        res.status(401).json({ success: false, message: "Credenciales incorrectas" });
    }
});

// 5. Ver Ordenes (Admin) - PROTEGIDO
router.get('/orders', authMiddleware, (req, res) => {
    fs.readFile(ORDERS_FILE, 'utf8', (err, data) => {
        if (err) return res.json([]);
        try {
            res.json(JSON.parse(data));
        } catch (e) { res.json([]); }
    });
});


// --- RUTAS DE PAGO (FLOW) ---

// 1. Crear Orden de Pago
router.post('/create_payment', async (req, res) => {
    try {
        const { quantity = 1, email, name, subject, isAdmin } = req.body; // quantity default 1
        const commerceOrder = "ORD-" + Date.now() + "-" + crypto.randomBytes(8).toString('hex').toUpperCase();

        // Verificar Mantenimiento
        const configRaw = fs.readFileSync(CONFIG_FILE);
        const config = JSON.parse(configRaw);

        let isMaintenance = config.maintenance && config.maintenance.active;

        if (config.maintenance && config.maintenance.schedule_active) {
            const now = new Date();
            const start = new Date(config.maintenance.start);
            const end = new Date(config.maintenance.end);
            if (now >= start && now <= end) isMaintenance = true;
        }

        if (!isMaintenance && config.maintenance && config.maintenance.daily_active) {
            const now = new Date();
            const currentTime = now.getHours() * 60 + now.getMinutes();
            const [startH, startM] = config.maintenance.daily_start.split(':').map(Number);
            const [endH, endM] = config.maintenance.daily_end.split(':').map(Number);
            const startTime = startH * 60 + startM;
            const endTime = endH * 60 + endM;

            if (startTime < endTime) {
                if (currentTime >= startTime && currentTime < endTime) isMaintenance = true;
            } else {
                if (currentTime >= startTime || currentTime < endTime) isMaintenance = true;
            }
        }

        if (isMaintenance && !isAdmin) {
            return res.status(503).json({ error: "El sitio está en mantenimiento programado." });
        }

        // --- VALIDACIÓN DE PRECIOS (Seguridad) ---
        // Calculamos el monto en el servidor, ignorando cualquier 'amount' enviado por el frontend.
        const prices = config.prices || { unit: 3000, pack_qty: 4, pack_unit_price: 2500 };
        let unitPrice = prices.unit;

        // Aplicar precio mayorista si corresponde
        if (quantity >= prices.pack_qty) {
            unitPrice = prices.pack_unit_price;
        }

        const totalAmount = quantity * unitPrice;
        // ----------------------------------------

        if (IS_TEST_MODE) {
            console.log(`[MOCK] Creando orden simulada: ${commerceOrder} para ${email}, Cantidad: ${quantity}, Total: ${totalAmount}`);
            return res.json({
                url: `${BASE_URL}/mock_flow_payment?token=MOCK_TOKEN_${commerceOrder}`,
                token: `MOCK_TOKEN_${commerceOrder}`
            });
        }

        // Crear transacción con Transbank Webpay Plus
        const createResponse = await WebpayPlus.Transaction.create(
            commerceOrder,
            'session_' + commerceOrder, // sessionId
            totalAmount,
            `${BASE_URL}/api/payment_return`
        );

        // Guardar orden pendiente
        saveOrderLocally({
            commerceOrder: commerceOrder,
            email: email,
            name: name,
            amount: totalAmount
        }, 'PENDIENTE');

        res.json({
            url: createResponse.url,
            token: createResponse.token
        });

    } catch (error) {
        console.error("Error creando pago Flow:", error.response ? error.response.data : error.message);
        res.status(500).json({ error: 'Error al crear el pago' });
    }
});

// 2. Retorno del Usuario
router.post('/payment_return', (req, res) => {
    const token = req.body.token;
    res.redirect(`/?token=${token}`);
});

// 3. Webhook de Confirmación
router.post('/payment_confirm', async (req, res) => {
    res.send("OK");
});

// 4. Verificar Estado y Enviar Correo (Llamado desde frontend tras retorno)
router.get('/check_status/:token', async (req, res) => {
    try {
        const token = req.params.token;

        if (IS_TEST_MODE || token.startsWith('MOCK_TOKEN')) {
            const mockData = {
                status: 2, // PAGADO
                commerceOrder: token.replace('MOCK_TOKEN_', ''),
                amount: 3000,
                payer: 'test@usuario.cl',
                userName: 'Usuario Test'
            };

            // Intentar enviar correo real si hay credenciales
            if (EMAIL_USER !== 'tu_correo@gmail.com') {
                try {
                    const mailOptions = {
                        from: EMAIL_USER,
                        to: mockData.payer,
                        subject: '¡Tu compra de Stickers está lista! (MODO PRUEBA)',
                        html: `<h1>Correo de Prueba</h1><p>Link: ${DRIVE_LINK}</p>`
                    };
                    await transporter.sendMail(mailOptions);
                } catch (e) { console.error("Error enviando email test:", e.message); }
            }
            // Simular guardado
            saveOrderLocally(mockData);

            return res.json(mockData);
        }

        const commitResponse = await WebpayPlus.Transaction.commit(token);

        let order = null;
        try {
            const fileData = fs.readFileSync(ORDERS_FILE, 'utf8');
            const currentOrders = JSON.parse(fileData);
            order = currentOrders.find(o => o.id === commitResponse.buy_order);
        } catch (e) {}

        if (commitResponse.status === 'AUTHORIZED') {
            // Update order status
            saveOrderLocally({ buy_order: commitResponse.buy_order }, 'PAGADO');

            if (false) {
                const ticketNumber = order.ticketNumber;

            // Enviar Correo
            const mailOptions = {
            //     from: EMAIL_USER,
            //     to: order.email,
            //     subject: `¡Ticket #${ticketNumber} Confirmado! - Sorteo Stickers`,
                html: `
                    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #000; color: #fff; max-width: 600px; margin: auto; border: 2px solid #0096c7; border-radius: 15px; overflow: hidden;">
                        
                        <!--Header / Logo Area -->
                        <div style="background-color: #03045e; padding: 30px; text-align: center; border-bottom: 4px solid #0096c7;">
                            <h1 style="color: #0096c7; margin: 0; font-size: 28px; text-transform: uppercase; letter-spacing: 2px;">ANTONIO CASTRO</h1>
                            <p style="color: #ffdd44; margin: 5px 0 0 0; font-size: 14px;">SORTEDOS PREMIUM</p>
                        </div>

                        <div style="padding: 30px; background: linear-gradient(180deg, #023e8a 0%, #000 100%);">
                            
                            <h2 style="color: #ffdd44; text-align: center; margin-top: 0;">¡Ya estás participando!</h2>
                            
                            <p style="font-size: 16px; color: #eee; line-height: 1.5;">Hola <strong>${order.name}</strong>,</p>
                            <p style="font-size: 16px; color: #ccc; line-height: 1.5;">Tu compra ha sido procesada exitosamente. Aquí están los detalles oficiales de tu participación:</p>
                            
                            <!-- Ticket Card -->
                            <div style="background-color: rgba(255, 255, 255, 0.1); border: 1px solid #0096c7; padding: 20px; border-radius: 10px; margin: 25px 0;">
                                <p style="margin: 8px 0; font-size: 18px;"><strong>🎫 N° de Ticket:</strong> <span style="color: #ffdd44; font-size: 1.3em;">#${ticketNumber}</span></p>
                                <p style="margin: 8px 0; font-size: 14px;"><strong>🔑 ID Sorteo:</strong> <code style="background: rgba(0,0,0,0.3); padding: 4px 8px; border-radius: 4px; color: #0096c7; display: block; margin-top: 5px; word-break: break-all;">${commitResponse.buy_order}</code></p>
                                <hr style="border: 0; border-top: 1px dashed rgba(255,255,255,0.2); margin: 15px 0;">
                                <p style="margin: 5px 0; font-size: 14px; color: #aaa;"><strong>📅 Fecha:</strong> ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</p>
                                <p style="margin: 5px 0; font-size: 14px; color: #aaa;"><strong>💰 Monto:</strong> $${commitResponse.amount.toLocaleString()}</p>
                            </div>

                            <hr style="border: 0; border-top: 1px solid #03045e; margin: 30px 0;">
                            
                            <!-- Call to Action -->
                            <div style="text-align: center;">
                                <h3 style="color: #0096c7; margin-bottom: 20px;">¡Aquí están tus Stickers!</h3>
                                <p style="color: #ddd; margin-bottom: 25px; font-size: 15px;">Descarga tu pack digital exclusivo ahora mismo:</p>
                                
                                <a href="${DRIVE_LINK}" style="background-color: #ffdd44; color: #03045e; padding: 16px 35px; text-decoration: none; font-weight: bold; border-radius: 50px; display: inline-block; font-size: 18px; box-shadow: 0 4px 15px rgba(255, 221, 68, 0.4); text-transform: uppercase; letter-spacing: 1px;">
                                    VER STICKERS
                                </a>
                            </div>

                        </div>
                        
                        <!--Footer -->
                <div style="background-color: #000; padding: 20px; text-align: center; font-size: 12px; color: #666; border-top: 1px solid #222;">
                    <p>Guarda este correo como tu comprobante oficial.</p>
                    <p>&copy; ${new Date().getFullYear()} Antonio Castro. Todos los derechos reservados.</p>
                </div>
                    </div>
                `
            };
            await transporter.sendMail(mailOptions);
        }

        res.json({ status: 2 });

    } catch (error) {
        console.error("Error verificando status:", error);
        res.status(500).json({ error: 'Error verificando pago' });
    }
});


// Helper to save order
function saveOrderLocally(data, status = 'PAGADO') {
    let currentOrders = [];
    try {
        const fileData = fs.readFileSync(ORDERS_FILE, 'utf8');
        currentOrders = JSON.parse(fileData);
    } catch (e) { currentOrders = []; }

    // Check if already exists
    const existing = currentOrders.find(o => o.id === data.commerceOrder || o.id === data.buy_order);
    if (!existing) {
        const ticketNumber = currentOrders.length + 1;
        const newOrder = {
            id: data.commerceOrder || data.buy_order,
            ticketNumber: ticketNumber,
            date: new Date().toISOString(),
            name: data.userName || data.name || 'Desconocido',
            email: data.payer || data.email,
            amount: data.amount,
            status: status
        };
        currentOrders.push(newOrder);
        fs.writeFileSync(ORDERS_FILE, JSON.stringify(currentOrders, null, 2));
        return ticketNumber;
    } else {
        // Update status if exists
        existing.status = status;
        fs.writeFileSync(ORDERS_FILE, JSON.stringify(currentOrders, null, 2));
        return existing.ticketNumber;
    }
}


module.exports = router;
