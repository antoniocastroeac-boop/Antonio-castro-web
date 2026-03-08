<?php get_header(); ?>

<div class="hero">

    <h1>GANA PREMIOS INCREÍBLES</h1>
    <p style="font-size: 1.2rem; max-width: 600px;">Compra un Sticker Digital y recibe tickets de participación.
        ¡Participa en nuestros sorteos exclusivos!</p>

    <!-- Carrusel de Premios Clickable -->
    <div class="carousel-container" aria-live="polite">
        <div class="slides-wrapper">
            <!-- SLIDES CON IMAGENES (Loop básico de ejemplo) -->
            <!-- Nota: Las rutas de imagenes deben actualizarse en JS o via PHP -->
            <div class="slide" data-index="0">
                <img src="<?php echo get_template_directory_uri(); ?>/assets/images/1.jpg" alt="Premio 1">
            </div>
            <div class="slide" data-index="1">
                <img src="<?php echo get_template_directory_uri(); ?>/assets/images/2.jpg" alt="Premio 2">
            </div>
            <div class="slide" data-index="2">
                <img src="<?php echo get_template_directory_uri(); ?>/assets/images/3.jpg" alt="Premio 3">
            </div>
            <div class="slide" data-index="3">
                <img src="<?php echo get_template_directory_uri(); ?>/assets/images/4.jpg" alt="Premio 4">
            </div>
            <div class="slide" data-index="4">
                <img src="<?php echo get_template_directory_uri(); ?>/assets/images/5.jpg" alt="Premio 5">
            </div>
            <div class="slide" data-index="5">
                <img src="<?php echo get_template_directory_uri(); ?>/assets/images/6.jpg" alt="Premio 6">
            </div>
        </div>

        <!-- Botones de Navegación -->
        <button class="nav-button prev" onclick="moveSlide(-1)" aria-label="Anterior Slide">&#10094;</button>
        <button class="nav-button next" onclick="moveSlide(1)" aria-label="Siguiente Slide">&#10095;</button>

        <!-- Puntos de Navegación (Se generan con JS) -->
        <div class="nav-dots" role="tablist"></div>
    </div>
    <!-- Fin Carrusel -->

    <div class="pricing-grid">
        <!-- Opción 1: Unitaria (Compra unitaria) -->
        <div class="card" data-qty="1">
            <h3>STICKER UNITARIO</h3>
            <div class="price">$3.000</div>
            <div class="sticker-info">
                <i class="fas fa-ticket-alt"></i> 1 Ticket de Sorteo
            </div>
            <button class="btn-buy" onclick="openModal(3000, 1)" aria-controls="userModal">COMPRAR 1 TICKET</button>
        </div>

        <!-- Opción 2: Oferta (4 con descuento) -->
        <div class="card card-featured" data-qty="4">
            <div class="badge">Ahorra $2.000</div>
            <h3>PACK PRO</h3>
            <div class="price">$10.000</div>
            <div class="sticker-info">
                <i class="fas fa-ticket-alt"></i> 4 Tickets de Sorteo
            </div>
            <button class="btn-buy btn-featured" onclick="openModal(10000, 4)" aria-controls="userModal">COMPRAR 4
                TICKETS</button>
        </div>
    </div>
</div>

<!-- Contenido de la sección "Sobre Mí" -->
<section id="sobre-mi" class="about-section">
    <div class="about-container">
        <div class="about-content">
            <div class="about-text">
                <h2>Sobre Mí</h2>
                <p>Hola, soy <strong>Antonio Castro</strong>, un orgulloso padre de cuatro hijos que son mi mayor
                    alegría. Amo a mi familia con todo mi corazón y cada momento que compartimos es un regalo
                    invaluable.</p>
                <p>La vida en dos ruedas me apasiona; las motos son una parte esencial de mi vida y me brindan la
                    libertad que tanto disfruto. Además, tengo una adoración especial por los animales,
                    especialmente por mis fieles compañeros: perros y caballos, que llenan mis días de amor
                    incondicional y aventuras emocionantes.</p>
                <p>Soy un hombre de familia, pero también un soñador y aventurero en cada paseo. Mi vida es un viaje
                    lleno de amor, risas y momentos cálidos que atesoro profundamente. <strong>¡Cada día es una
                        nueva oportunidad para crear memorias inolvidables!</strong></p>
            </div>
        </div>

        <div class="about-gallery">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/1.jpg" alt="Antonio Castro en moto"
                class="about-img">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/2.jpg"
                alt="Antonio Castro con su familia" class="about-img">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/3.jpg"
                alt="Antonio Castro y sus caballos" class="about-img">
        </div>
    </div>
</section>

<?php get_footer(); ?>