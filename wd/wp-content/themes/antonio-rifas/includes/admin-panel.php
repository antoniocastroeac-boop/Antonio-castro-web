<?php

// 1. Agregar Menú de Administración
function antonio_admin_menu()
{
    add_menu_page(
        'Configuración Rifas', // Título Pagina
        'Rifas Config',        // Título Menú
        'manage_options',      // Capability
        'antonio-rifas-config',// Slug
        'antonio_render_admin_page', // Función Render
        'dashicons-tickets-alt', // Icono
        2
    );
}
add_action('admin_menu', 'antonio_admin_menu');

// 2. Renderizar la Página de Configuración
function antonio_render_admin_page()
{
    // Guardar cambios si hay POST
    if (isset($_POST['antonio_save_settings'])) {
        check_admin_referer('antonio_save_settings_verify');

        $config = array(
            'price_unit' => intval($_POST['price_unit']),
            'pack_qty' => intval($_POST['pack_qty']),
            'pack_price' => intval($_POST['pack_price']),
            'pack_unit_price' => intval($_POST['pack_unit_price']),
            'contact_phone' => sanitize_text_field($_POST['contact_phone']),
            'contact_email' => sanitize_email($_POST['contact_email']),
            'maintenance_mode' => isset($_POST['maintenance_mode']) ? 1 : 0
        );

        update_option('antonio_rifas_config', $config);
        echo '<div class="notice notice-success is-dismissible"><p>Configuración guardada.</p></div>';
    }

    // Obtener valores actuales
    $config = get_option('antonio_rifas_config', array(
        'price_unit' => 3000,
        'pack_qty' => 4,
        'pack_price' => 10000,
        'pack_unit_price' => 2500,
        'contact_phone' => '9 4960 3283',
        'contact_email' => 'edmilsoncastro5516@gmail.com',
        'maintenance_mode' => 0
    ));
    ?>
    <div class="wrap">
        <h1>Configuración del Sistema de Rifas</h1>
        <form method="post">
            <?php wp_nonce_field('antonio_save_settings_verify'); ?>

            <div class="card"
                style="max-width: 600px; padding: 20px; background: #fff; border: 1px solid #ccd0d4; margin-top: 20px;">
                <h2>💵 Precios y Ofertas</h2>
                <table class="form-table">
                    <tr>
                        <th>Precio Unitario ($)</th>
                        <td><input type="number" name="price_unit" value="<?php echo esc_attr($config['price_unit']); ?>"
                                class="regular-text"></td>
                    </tr>
                    <tr>
                        <th>Cantidad Pack Promo</th>
                        <td><input type="number" name="pack_qty" value="<?php echo esc_attr($config['pack_qty']); ?>"
                                class="regular-text"></td>
                    </tr>
                    <tr>
                        <th>Precio Total Pack ($)</th>
                        <td><input type="number" name="pack_price" value="<?php echo esc_attr($config['pack_price']); ?>"
                                class="regular-text"></td>
                    </tr>
                    <tr>
                        <th>Precio Unitario en Pack ($)</th>
                        <td><input type="number" name="pack_unit_price"
                                value="<?php echo esc_attr($config['pack_unit_price']); ?>" class="regular-text"></td>
                    </tr>
                </table>
            </div>

            <div class="card"
                style="max-width: 600px; padding: 20px; background: #fff; border: 1px solid #ccd0d4; margin-top: 20px;">
                <h2>📞 Contacto</h2>
                <table class="form-table">
                    <tr>
                        <th>Teléfono</th>
                        <td><input type="text" name="contact_phone"
                                value="<?php echo esc_attr($config['contact_phone']); ?>" class="regular-text"></td>
                    </tr>
                    <tr>
                        <th>Email Contacto</th>
                        <td><input type="email" name="contact_email"
                                value="<?php echo esc_attr($config['contact_email']); ?>" class="regular-text"></td>
                    </tr>
                </table>
            </div>

            <div class="card"
                style="max-width: 600px; padding: 20px; background: #fff; border: 1px solid #ccd0d4; margin-top: 20px; border-left: 4px solid #d63638;">
                <h2>🚧 Mantenimiento</h2>
                <p>Activa esta opción para cerrar el sitio temporalmente.</p>
                <label>
                    <input type="checkbox" name="maintenance_mode" value="1" <?php checked($config['maintenance_mode'], 1); ?>>
                    <strong>Activar Modo Mantenimiento</strong> (Redirige a portada de espera)
                </label>
            </div>

            <p class="submit">
                <input type="submit" name="antonio_save_settings" id="submit" class="button button-primary"
                    value="Guardar Cambios">
            </p>
        </form>
    </div>
    <?php
}

// 3. Modificar Columnas en Listado de Ordenes (CPT)
add_filter('manage_rifa_order_posts_columns', function ($columns) {
    $columns = array(
        'cb' => $columns['cb'],
        'title' => 'ID Orden (CommerceOrder)',
        'rifa_status' => 'Estado',
        'rifa_amount' => 'Monto',
        'rifa_email' => 'Cliente',
        'rifa_tickets' => 'Tickets Asignados',
        'date' => 'Fecha'
    );
    return $columns;
});

add_action('manage_rifa_order_posts_custom_column', function ($column, $post_id) {
    switch ($column) {
        case 'rifa_status':
            $status = get_post_meta($post_id, 'rifa_status', true);
            $color = ($status === 'PAGADO') ? 'green' : 'gray';
            echo "<strong style='color: $color;'>$status</strong>";
            break;
        case 'rifa_amount':
            $amount = get_post_meta($post_id, 'rifa_amount', true);
            echo '$' . number_format((int) $amount, 0, ',', '.');
            break;
        case 'rifa_email':
            echo get_post_meta($post_id, 'rifa_email', true);
            break;
        case 'rifa_tickets':
            echo get_post_meta($post_id, 'rifa_tickets', true);
            break;
    }
}, 10, 2);
