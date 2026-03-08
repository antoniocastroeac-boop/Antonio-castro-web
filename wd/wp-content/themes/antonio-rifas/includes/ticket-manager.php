<?php
class Antonio_Ticket_Manager
{

    /**
     * Genera un ID de ticket único de 6 caracteres
     */
    public static function generateUniqueTicketId()
    {
        $chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        $isUnique = false;
        $id = '';

        while (!$isUnique) {
            $id = '';
            for ($i = 0; $i < 6; $i++) {
                $id .= $chars[rand(0, strlen($chars) - 1)];
            }

            // Verificar si existe en DB (Query WordPress)
            $args = array(
                'post_type' => 'rifa_order',
                'meta_query' => array(
                    array(
                        'key' => 'ticket_number',
                        'value' => $id,
                        'compare' => '='
                    )
                ),
                'fields' => 'ids' // Solo necesitamos saber si existe
            );
            $query = new WP_Query($args);

            if (!$query->have_posts()) {
                $isUnique = true;
            }
        }
        return $id;
    }

    /**
     * Calcula cantidad de tickets según monto
     */
    public static function calculateTickets($amount)
    {
        $qtyTickets = 0;

        if ($amount >= RIFA_PACK_PRICE) {
            // Precio Pack
            $qtyTickets = floor($amount / RIFA_PACK_UNIT_PRICE);
        } else {
            // Precio Unitario
            $qtyTickets = floor($amount / RIFA_PRICE_UNIT);
        }

        if ($qtyTickets === 0 && $amount >= 1000)
            $qtyTickets = 1;

        return $qtyTickets;
    }

    /**
     * Guarda la orden en WordPress como Custom Post Type
     */
    public static function saveOrder($flowData, $tickets)
    {
        // Verificar si ya existe para evitar duplicados
        $existing = get_page_by_title($flowData['commerceOrder'], OBJECT, 'rifa_order');
        if ($existing)
            return false;

        $post_data = array(
            'post_title' => $flowData['commerceOrder'],
            'post_status' => 'publish',
            'post_type' => 'rifa_order',
            'post_author' => 1
        );

        $post_id = wp_insert_post($post_data);

        if ($post_id) {
            update_post_meta($post_id, 'rifa_email', $flowData['payer']);
            update_post_meta($post_id, 'rifa_amount', $flowData['amount']);
            update_post_meta($post_id, 'rifa_tickets', implode(',', $tickets)); // Guardar array separado por comas
            update_post_meta($post_id, 'rifa_status', 'PAGADO');
            update_post_meta($post_id, 'rifa_date', current_time('mysql'));
            return $post_id;
        }
        return false;
    }
}
