<?php
// Configuración General
define('RIFA_IS_TEST_MODE', true); // Cambiar a false en producción

// Credenciales Flow (Usar variables de entorno en producción o un panel de opciones)
define('FLOW_API_KEY', 'test_key_placeholder');
define('FLOW_SECRET_KEY', 'test_secret_placeholder');
define('FLOW_API_URL', RIFA_IS_TEST_MODE ? 'https://www.flow.cl/api' : 'https://www.flow.cl/api'); // Flow usa la misma URL, cambia el token

// Configuración de Precios
define('RIFA_PRICE_UNIT', 3000);
define('RIFA_PACK_QTY', 4);
define('RIFA_PACK_PRICE', 10000);
define('RIFA_PACK_UNIT_PRICE', 2500);

// Configuración de Correo
define('RIFA_EMAIL_SENDER', 'contacto@antoniocastro.cl');
define('RIFA_EMAIL_NAME', 'Sorteos Antonio Castro');
define('RIFA_DRIVE_LINK', '#'); // Link a carpeta drive
