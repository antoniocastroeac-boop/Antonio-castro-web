
let currentPrice = 3000;
let currentQty = 1;
let currentTotal = 3000;
let isProcessing = false;

// --- LÓGICA DEL CARRUSEL ---
const slidesWrapper = document.querySelector('.slides-wrapper');
const slides = document.querySelectorAll('.slide');
const totalSlides = slides.length;
const navDotsContainer = document.querySelector('.nav-dots');
let currentSlide = 0;
let carouselInterval;

function setupDots() {
    slides.forEach((_, index) => {
        const dot = document.createElement('span');
        dot.classList.add('dot');
        dot.setAttribute('data-index', index);
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', `Ir al slide ${index + 1}`);
        dot.onclick = () => showSlide(index);
        navDotsContainer.appendChild(dot);
    });
}

function showSlide(index) {
    if (index >= totalSlides) {
        index = 0;
    } else if (index < 0) {
        index = totalSlides - 1;
    }

    currentSlide = index;
    const offset = -currentSlide * (100 / totalSlides);
    slidesWrapper.style.transform = `translateX(${offset}%)`;

    document.querySelectorAll('.dot').forEach(dot => dot.classList.remove('active'));
    // Verificar si existe el dot antes de añadir la clase (prevención de errores)
    const activeDot = document.querySelector(`.dot[data-index="${currentSlide}"]`);
    if (activeDot) activeDot.classList.add('active');

    resetAutoAdvance();
}

function moveSlide(step) {
    showSlide(currentSlide + step);
}

function startAutoAdvance() {
    carouselInterval = setInterval(() => {
        moveSlide(1);
    }, 5000);
}

function resetAutoAdvance() {
    clearInterval(carouselInterval);
    startAutoAdvance();
}

// --- LÓGICA DE VERIFICACIÓN DE PAGO (Retorno de Flow) ---
async function checkPaymentStatus() {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');

    if (token) {
        // Tuvimos un retorno de pago
        showNotification('Verificando pago...', 'success');

        try {
            // MIGRATION NOTE: Endpoint updated to WP REST API
            const response = await fetch(`${wpData.root}antonio/v1/check_status/${token}`);
            const data = await response.json();

            if (data.status === 2 || data.status === 'PAGADO' || data.commerceOrder) {
                // Status 2 es pagado en Flow. El mock devuelve commerceOrder y status 2
                showPaymentSuccessModal(data);
                // Limpiar la URL para que no verifique de nuevo al recargar
                window.history.replaceState({}, document.title, window.location.pathname);
            } else {
                showNotification('El pago no fue completado o está pendiente.', 'error');
            }
        } catch (error) {
            console.error("Error verificando pago:", error);
            showNotification('Error verificando el estado del pago.', 'error');
        }
    }
}

function showPaymentSuccessModal(data) {
    // Reutilizamos el modal de usuario o creamos uno dinámico
    document.body.insertAdjacentHTML('beforeend', `
        <div id="successModal" class="modal" style="display: flex;">
            <div class="modal-content" style="text-align: center; border-color: var(--wsp-green);">
                <i class="fas fa-check-circle" style="font-size: 4rem; color: var(--wsp-green); margin-bottom: 20px;"></i>
                <h2 style="color: var(--white);">¡Pago Exitoso!</h2>
                <p style="font-size: 1.1rem; margin-bottom: 20px;">Gracias <strong>${data.userName || 'Cliente'}</strong>.</p>
                <p>Hemos enviado un correo a <strong>${data.payer || data.email}</strong> con tu pack de stickers.</p>
                <p style="font-size: 0.9rem; color: #aaa; margin-top: 10px;">ID Orden: ${data.commerceOrder}</p>
                <button onclick="document.getElementById('successModal').remove()" class="btn-buy" style="margin-top: 20px; background: var(--wsp-green); color: white;">ENTENDIDO</button>
            </div>
        </div>
    `);
}

window.addEventListener('load', () => {
    if (slidesWrapper) {
        slidesWrapper.style.width = `${totalSlides * 100}%`;
        slides.forEach(slide => slide.style.width = `${100 / totalSlides}%`);
        setupDots();
        showSlide(0);
        startAutoAdvance();
    }
    // Verificamos si venimos de un pago
    checkPaymentStatus();
});

// --- LÓGICA DE COMPRA Y FLOW (Validación, Modal, Notificaciones) ---

function showNotification(message, type = 'success') {
    const box = document.getElementById('notificationBox');
    if (!box) return;
    box.textContent = message;
    box.classList.remove('notification-success', 'notification-error');

    if (type === 'success') {
        box.classList.add('notification-success');
    } else if (type === 'error') {
        box.classList.add('notification-error');
    }

    box.classList.add('show');
    setTimeout(() => {
        box.classList.remove('show');
    }, 4000);
}

// --- LÓGICA DE ACTUALIZACIÓN DE PRECIOS Y CANTIDAD ---

function updateModalState() {
    const qtyInput = document.getElementById('ticketQty');
    const totalPriceDisplay = document.getElementById('totalPriceDisplay');
    const promoBadge = document.getElementById('promoBadge');
    const modalTitle = document.getElementById('modalTitle');

    if (!qtyInput) return;

    qtyInput.value = currentQty;

    // Lógica de Precios DINÁMICA
    // Valores por defecto si no han cargado (Fallback)
    const prices = window.prices || { unit: 3000, pack_qty: 4, pack_unit_price: 2500 };

    let unitPrice = prices.unit;
    if (currentQty >= prices.pack_qty) {
        unitPrice = prices.pack_unit_price;
        promoBadge.style.display = 'inline-block';
        promoBadge.textContent = '¡OFERTA APLICADA!';
    } else {
        promoBadge.style.display = 'none';
    }

    currentTotal = currentQty * unitPrice;
    totalPriceDisplay.textContent = `$${currentTotal.toLocaleString('es-CL')}`;

    // Actualizar título
    if (currentQty === 1) modalTitle.textContent = 'Comprar Sticker';
    else if (currentQty === prices.pack_qty) modalTitle.textContent = 'Comprar Pack Pro';
    else modalTitle.textContent = `Comprar ${currentQty} Stickers`;
}

function changeQty(delta) {
    let newQty = currentQty + delta;
    if (newQty < 1) newQty = 1; // Mínimo 1
    if (newQty > 100) newQty = 100; // Máximo arbitrario por seguridad

    currentQty = newQty;
    updateModalState();
}

function openModal(priceIgnored, qty = 1) {
    // Reiniciar estado
    currentQty = qty;

    updateModalState();

    document.getElementById('userModal').style.display = 'flex';
    // Enfocar el primer input para accesibilidad
    // Pequeño timeout para asegurar que el display:flex se aplicó
    setTimeout(() => document.getElementById('name').focus(), 50);
}

function closeModal() {
    document.getElementById('userModal').style.display = 'none';
    // Limpiar errores e inputs al cerrar
    document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
    document.getElementById('name').value = '';
    document.getElementById('email').value = '';
    document.getElementById('phone').value = '';
    document.getElementById('legal-check').checked = false;
    document.getElementById('error-legal').textContent = '';

    // Asegurar que el botón de pago esté restaurado
    const payButton = document.getElementById('payButton');
    payButton.innerHTML = 'GENERAR ORDEN DE PAGO (Flow)';
    payButton.disabled = false;
    isProcessing = false;

    // Reset a default por si acaso
    currentQty = 1;
}

function validateInputs(name, email, phone) {
    let isValid = true;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Validación: Usuario ingresa 9 dígitos (ej: 9 1234 5678)
    // El prefijo +56 es visual y se agrega al procesar
    const phoneRegex = /^9\d{8}$/; // Debe empezar con 9 y tener 8 dígitos más (Total 9)

    // Reset errors
    document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');

    if (name.trim().length < 3) {
        document.getElementById('name').classList.add('input-error');
        document.getElementById('error-name').textContent = 'El nombre es muy corto.';
        isValid = false;
    }

    if (!emailRegex.test(email)) {
        document.getElementById('email').classList.add('input-error');
        document.getElementById('error-email').textContent = 'Ingresa un correo válido.';
        isValid = false;
    }

    if (!phoneRegex.test(phone)) {
        document.getElementById('phone').classList.add('input-error');
        document.getElementById('error-phone').textContent = 'Ingresa un celular válido (9 dígitos, empezando con 9).';
        isValid = false;
    }

    // Validar Checkbox Legal
    const legalCheck = document.getElementById('legal-check');
    if (!legalCheck.checked) {
        document.getElementById('error-legal').textContent = 'Debes aceptar las Bases Legales para continuar.';
        isValid = false;
    }

    return isValid;
}

/**
 * FUNCIÓN CLAVE: Procesa el pago, valida y simula la obtención del token de Flow.
 */
async function procesarPago() {
    if (isProcessing) return;

    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const rawPhone = document.getElementById('phone').value;

    // Validamos lo que ingresó el usuario
    if (!validateInputs(name, email, rawPhone)) {
        showNotification("Hay errores en el formulario, revísalos.", 'error');
        return;
    }

    // Agregamos el prefijo para el backend/Flow
    const phone = "+56" + rawPhone;

    isProcessing = true;
    const payButton = document.getElementById('payButton');
    payButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generando...';
    payButton.disabled = true;

    try {
        // 1. Crear Orden de Pago en Backend
        // MIGRATION NOTE: Updated Endpoint
        const response = await fetch(`${wpData.root}antonio/v1/create_payment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-WP-Nonce': wpData.nonce // WordPress Security Nonce
            },
            body: JSON.stringify({
                amount: currentTotal,
                email: email,
                name: name,
                phone: phone,
                tickets: currentQty,
                subject: `Compra de Sticker(s) - ${currentQty} Ticket(s)`
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Error al conectar con el servidor.');
        }

        const data = await response.json();

        // 2. Redirigir a la Pasarela
        showNotification(`¡Orden creada! Redirigiendo a pago...`, 'success');
        payButton.innerHTML = 'REDIRECCIONANDO...';

        setTimeout(() => {
            if (data.url.includes('mock_flow_payment')) {
                window.location.href = `${data.url}?token=${data.token}`;
            } else {
                window.location.href = `${data.url}?token=${data.token}`;
            }
        }, 1000);

    } catch (error) {
        console.error("Error en el proceso de pago:", error);
        showNotification("Error: No se pudo generar el pago. Intenta de nuevo.", 'error');

        // Restaurar el estado del botón
        payButton.innerHTML = 'GENERAR ORDEN DE PAGO (Flow)';
        payButton.disabled = false;
        isProcessing = false;
    }
}

function openLegalModal() {
    document.getElementById('legalModal').style.display = 'flex';
}

function closeLegalModal() {
    document.getElementById('legalModal').style.display = 'none';
}

// Lógica de Scroll Suave para Bases Legales y otros enlaces internos
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const targetId = this.getAttribute('href');
        if (targetId === '#') return; // Ignorar enlaces vacíos

        // Si el enlace apunta a #legal-bases, abrir el modal en lugar de scroll
        if (targetId === '#legal-bases') {
            e.preventDefault();
            openLegalModal();
            return;
        }

        const targetElement = document.querySelector(targetId);

        if (targetElement) {
            e.preventDefault();
            targetElement.scrollIntoView({
                behavior: 'smooth'
            });
        }
    });
});

// SCRIPT DE CONFIGURACIÓN DINÁMICA AVANZADA (CONECTADO A WP ADMIN)
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Usar configuración inyectada desde WordPress
        const wpConfig = (typeof wpData !== 'undefined' && wpData.config) ? wpData.config : {};

        const config = {
            prices: {
                unit: parseInt(wpConfig.price_unit) || 3000,
                pack_qty: parseInt(wpConfig.pack_qty) || 4,
                pack_price: parseInt(wpConfig.pack_price) || 10000,
                pack_unit_price: parseInt(wpConfig.pack_unit_price) || 2500
            },
            maintenance: {
                active: wpConfig.maintenance_mode == "1"
            }
        };

        // 1. LÓGICA DE MANTENIMIENTO
        if (config.maintenance.active) {
            document.body.innerHTML = `
                <div style="display:flex;justify-content:center;align-items:center;height:100vh;background:#03045e;color:white;text-align:center;font-family:sans-serif;">
                    <div>
                        <h1>Sitio en Mantenimiento</h1>
                        <p>Estamos realizando mejoras. Volveremos pronto.</p>
                    </div>
                </div>`;
            return;
        }

        // 2. ACTUALIZAR PRECIOS EN DOM
        const priceUnitDisplay = document.getElementById('priceUnitDisplay');
        if (priceUnitDisplay) priceUnitDisplay.innerText = `$${config.prices.unit.toLocaleString()}`;

        // Actualizar Pack Promo
        const packHeader = document.querySelector('.card[data-qty="4"] h3');
        const packPrice = document.querySelector('.card[data-qty="4"] .price');
        const packBadge = document.querySelector('.card[data-qty="4"] .badge');

        if (packHeader) packHeader.innerText = `PACK ${config.prices.pack_qty} TICKETS`; // Corregido para leer dinamico
        if (packPrice) packPrice.innerText = `$${config.prices.pack_price.toLocaleString()}`;

        const saving = (config.prices.unit * config.prices.pack_qty) - config.prices.pack_price;
        if (packBadge && saving > 0) packBadge.innerText = `Ahorra $${saving.toLocaleString()}`;


        // Global variables for payment logic
        window.prices = config.prices;

    } catch (error) {
        console.error("Error cargando configuración WP:", error);
    }
});
