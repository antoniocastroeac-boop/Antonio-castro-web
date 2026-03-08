<?php

// 1. Endpoint: Crear Intención de Pago
add_action('rest_api_init', function () {
    register_rest_route('antonio/v1', '/create_payment', array(
        'methods' => 'POST',
        'callback' => 'antonio_api_create_payment',
        'permission_callback' => '__return_true'
    ));
});

function antonio_api_create_payment($request)
{
    $params = $request->get_json_params();

    $amount = isset($params['amount']) ? intval($params['amount']) : 0;
    $email = sanitize_email($params['email']);
    $name = sanitize_text_field($params['name']);
    $subject = sanitize_text_field($params['subject']);

    if ($amount <= 0 || empty($email)) {
        return new WP_Error('invalid_data', 'Datos inválidos', array('status' => 400));
    }

    // ID Único de Orden
    $commerceOrder = "ORD-" . time() . "-" . substr(md5(uniqid(rand(), true)), 0, 6);

    // MOCK MODE (Si está activo en config)
    if (defined('RIFA_IS_TEST_MODE') && RIFA_IS_TEST_MODE) {
        $mockToken = "MOCK_TOKEN_AMT_{$amount}_EMAIL_{$email}_{$commerceOrder}";
        return array(
            'url' => home_url('/?mock_payment=1'), // Redirige al mismo sitio con flag mock
            'token' => $mockToken
        );
    }

    // FLOW REAL
    $flow = new Antonio_Flow_Client();
    $response = $flow->createPayment($commerceOrder, $amount, $email, $subject);

    if (isset($response['url']) && isset($response['token'])) {
        return array(
            'url' => $response['url'],
            'token' => $response['token']
        );
    } else {
        return new WP_Error('flow_error', 'Error creando pago en Flow', array('status' => 500));
    }
}

// 2. Endpoint: Verificar Estado (Check Status)
add_action('rest_api_init', function () {
    register_rest_route('antonio/v1', '/check_status/(?P<token>[a-zA-Z0-9_\-]+)', array(
        'methods' => 'GET',
        'callback' => 'antonio_api_check_status',
        'permission_callback' => '__return_true'
    ));
});

function antonio_api_check_status($data)
{
    $token = $data['token'];

    // --- MOCK LOGIC ---
    if (strpos($token, 'MOCK_TOKEN') === 0) {
        // Extraer datos del token mock
        preg_match('/AMT_(\d+)_EMAIL_/', $token, $matchesA);
        preg_match('/_EMAIL_([^_]+)_/', $token, $matchesE);

        $amount = isset($matchesA[1]) ? intval($matchesA[1]) : 10000;
        $email = isset($matchesE[1]) ? $matchesE[1] : 'test@mock.cl';

        $statusData = array(
            'status' => 2,
            'commerceOrder' => str_replace('MOCK_TOKEN_', '', $token), // Simplificado
            'amount' => $amount,
            'payer' => $email,
            'userName' => 'Usuario Mock'
        );
    } else {
        // --- REAL FLOW LOGIC ---
        $flow = new Antonio_Flow_Client();
        $statusData = $flow->getStatus($token);
    }

    // Procesar si está pagado
    if (isset($statusData['status']) && $statusData['status'] == 2) {

        // Calcular Tickets
        $qtyTickets = Antonio_Ticket_Manager::calculateTickets($statusData['amount']);

        // Generar Tickets
        $tickets = array();
        for ($i = 0; $i < $qtyTickets; $i++) {
            $tickets[] = Antonio_Ticket_Manager::generateUniqueTicketId();
        }

        // Guardar Orden
        Antonio_Ticket_Manager::saveOrder($statusData, $tickets);

        // Enviar Correo
        $sent = antonio_send_confirmation_email($statusData['payer'], $statusData['userName'], $tickets, $statusData);

        return $statusData;
    }

    return array('status' => 'pending', 'message' => 'No pagado aún');
}


// Función de Envío de Correo (Template HTML)
function antonio_send_confirmation_email($to, $name, $tickets, $orderData)
{

    $subject = "¡Tickets Confirmados! - Sorteo Stickers";
    $ticketListString = implode(" - ", array_map(function ($t) {
        return "<span style='font-size: 1.2em; color: #d62828;'>#$t</span>";
    }, $tickets));

    $driveLink = RIFA_DRIVE_LINK;
    $date = current_time('d/m/Y H:i');

    $message = "
    <div style='font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: auto; border: 1px solid #ddd; padding: 20px; border-radius: 10px;'>
        <h1 style='color: #03045e; text-align: center;'>¡Ya estás participando!</h1>
        <p>Hola <strong>$name</strong>,</p>
        <p>Tu compra ha sido procesada exitosamente. Tienes <strong>" . count($tickets) . " tickets</strong> asignados:</p>

        <div style='background-color: #f0f8ff; padding: 15px; border-radius: 5px; margin: 20px 0; text-align: center;'>
            <p style='margin: 5px 0;'><strong>🎫 Tus IDs de Ticket:</strong></p>
            <div style='margin: 15px 0; padding: 10px; border: 1px dashed #0096c7; background: #fff;'>
                $ticketListString
            </div>
            <p style='margin: 5px 0;'><strong>🔑 ID Compra:</strong> <code style='background: #eee; padding: 2px 5px;'>{$orderData['commerceOrder']}</code></p>
            <p style='margin: 5px 0;'><strong>📅 Fecha:</strong> $date</p>
            <p style='margin: 5px 0;'><strong>💰 Monto Total:</strong> $" . number_format($orderData['amount'], 0, ',', '.') . "</p>
        </div>

        <hr style='border: 0; border-top: 1px solid #eee; margin: 20px 0;'>
        
        <h3 style='color: #0096c7;'>¡Aquí están tus Stickers!</h3>
        <p>Como prometimos, descarga tu pack digital exclusivo aquí:</p>
        <div style='text-align: center; margin: 30px 0;'>
            <a href='$driveLink' style='background-color: #ffdd44; color: #03045e; padding: 15px 30px; text-decoration: none; font-weight: bold; border-radius: 50px; display: inline-block;'>ACCEDER A CARPETA DRIVE</a>
        </div>
        
        <p style='font-size: 0.9em; color: #777; text-align: center;'>Guarda este correo como comprobante. ¡Mucha suerte!</p>
    </div>
    ";

    $headers = array('Content-Type: text/html; charset=UTF-8');
    $headers[] = 'From: ' . RIFA_EMAIL_NAME . ' <' . RIFA_EMAIL_SENDER . '>';

    return wp_mail($to, $subject, $message, $headers);
}
