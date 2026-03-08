<?php
class Antonio_Flow_Client
{

    private $apiKey;
    private $secretKey;
    private $apiUrl;

    public function __construct()
    {
        $this->apiKey = FLOW_API_KEY;
        $this->secretKey = FLOW_SECRET_KEY;
        $this->apiUrl = FLOW_API_URL;
    }

    /**
     * Firma los parámetros para Flow
     */
    private function sign($params)
    {
        // Ordenar claves alfabéticamente
        ksort($params);
        $toSign = "";
        foreach ($params as $key => $value) {
            $toSign .= $key . $value;
        }
        return hash_hmac('sha256', $toSign, $this->secretKey);
    }

    /**
     * Crea una orden de pago en Flow
     */
    public function createPayment($commerceOrder, $amount, $email, $subject)
    {

        $params = array(
            'apiKey' => $this->apiKey,
            'commerceOrder' => $commerceOrder,
            'subject' => $subject,
            'currency' => 'CLP',
            'amount' => $amount,
            'email' => $email,
            'paymentMethod' => 9, // Todos los medios
            'urlConfirmation' => get_rest_url(null, 'antonio/v1/payment_confirm'),
            'urlReturn' => home_url('/?token_flow=return'), // Flow redirige aquí, el JS captura el token
        );

        $params['s'] = $this->sign($params);

        // Enviar POST a Flow
        $response = wp_remote_post($this->apiUrl . '/payment/create', array(
            'body' => $params,
            'timeout' => 45
        ));

        if (is_wp_error($response)) {
            return array('error' => $response->get_error_message());
        }

        $body = wp_remote_retrieve_body($response);
        return json_decode($body, true);
    }

    /**
     * Obtiene el estado del pago
     */
    public function getStatus($token)
    {
        $params = array(
            'apiKey' => $this->apiKey,
            'token' => $token
        );
        $params['s'] = $this->sign($params);

        $url = $this->apiUrl . '/payment/getStatus?' . http_build_query($params);

        $response = wp_remote_get($url);

        if (is_wp_error($response)) {
            return array('error' => $response->get_error_message());
        }

        $body = wp_remote_retrieve_body($response);
        return json_decode($body, true);
    }
}
