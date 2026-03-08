<?php
// Configuración básica del tema
function antonio_setup()
{
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
}
add_action('after_setup_theme', 'antonio_setup');

// Cargar Scripts y Estilos
function antonio_scripts()
{
    // Estilos
    wp_enqueue_style('google-inter', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;700;800&display=swap', array(), null);
    wp_enqueue_style('font-awesome', 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css', array(), '6.0.0');
    wp_enqueue_style('main-style', get_template_directory_uri() . '/assets/css/main.css', array(), '1.0.0');

    // Obtener configuración de BD
    $config = get_option('antonio_rifas_config', array(
        'price_unit' => 3000,
        'pack_qty' => 4,
        'pack_price' => 10000,
        'pack_unit_price' => 2500,
        'contact_phone' => '9 4960 3283',
        'contact_email' => 'edmilsoncastro5516@gmail.com',
        'maintenance_mode' => 0
    ));

    // Pasar variables a JS
    wp_localize_script('main-js', 'wpData', array(
        'root' => esc_url_raw(rest_url()),
        'nonce' => wp_create_nonce('wp_rest'),
        'config' => $config // Pasar toda la config al frontend
    ));
}
add_action('wp_enqueue_scripts', 'antonio_scripts');


// --- INCLUDES DE BACKEND ---
require_once get_template_directory() . '/includes/config.php';
require_once get_template_directory() . '/includes/flow-client.php';
require_once get_template_directory() . '/includes/ticket-manager.php';
require_once get_template_directory() . '/includes/api-endpoints.php';
require_once get_template_directory() . '/includes/admin-panel.php';

// Registrar Custom Post Type para Ordenes
function antonio_register_order_cpt()
{
    register_post_type('rifa_order', array(
        'labels' => array(
            'name' => 'Ordenes Rifa',
            'singular_name' => 'Orden'
        ),
        'public' => false,
        'show_ui' => true,
        'supports' => array('title', 'custom-fields'),
        'menu_icon' => 'dashicons-tickets'
    ));
}
add_action('init', 'antonio_register_order_cpt');
?>