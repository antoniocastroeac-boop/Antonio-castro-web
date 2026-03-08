const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

// Importar rutas y configuraciones
const apiRoutes = require('./routes/api');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// Servir archivos estáticos del Frontend (public)
// Subimos dos niveles desde /src/server/ a /src/ y entramos a /public/
const publicPath = path.join(__dirname, '../public');
app.use(express.static(publicPath));

// Servir imágenes desde la carpeta public/images y public/sobre_mi del nuevo proyecto
// Asumimos que se copiarán allí.
// Si no se copian, usaríamos path.join(__dirname, '../../../Images')
// Pero para modularización correcta, servimos desde local.
app.use('/images', express.static(path.join(publicPath, 'images')));
app.use('/sobre_mi', express.static(path.join(publicPath, 'sobre_mi')));

// Rutas API
app.use('/api', apiRoutes);

// Mock Payment Route (Solo para pruebas)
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

// Ruta Raíz (SPA / Landing)
app.get('/', (req, res) => {
    res.sendFile(path.join(publicPath, 'index.html'));
});

// Ruta Admin
app.get('/admin', (req, res) => {
    res.sendFile(path.join(publicPath, 'admin.html'));
});

// Iniciar Servidor
app.listen(PORT, () => {
    console.log(`Servidor Modularizado corriendo en http://localhost:${PORT}`);
    console.log(`Ruta del proyecto: ${__dirname}`);
});

module.exports = app;
