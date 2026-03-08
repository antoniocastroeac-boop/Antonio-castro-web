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
    if (slidesWrapper) {
        slidesWrapper.style.transform = `translateX(${offset}%)`;
    }

    document.querySelectorAll('.dot').forEach(dot => dot.classList.remove('active'));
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

// Make functions global for onclick events
window.moveSlide = moveSlide;
window.changeQty = changeQty;
window.openModal = openModal;
window.closeModal = closeModal;
window.procesarPago = procesarPago;
window.closeLegalModal = closeLegalModal;
window.openLegalModal = openLegalModal;


// --- LÓGICA DE COMPRA Y FLOW (Validación, Modal, Notificaciones) ---

function showNotification(message, type = 'success') {
    const box = document.getElementById('notificationBox');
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
        // En producción, este fetch debe apuntar a tu API Gateway/Backend.
        // Ejemplo de lo que DEBERÍAS usar en producción:
        const response = await fetch('/api/create_payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                quantity: currentQty, // Enviamos cantidad, el backend calcula el precio
                email: email,
                name: name,
                // phone: phone, // Si el backend lo aceptara
                subject: `Compra de Sticker(s) - ${currentQty} Ticket(s)`
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Error al obtener token de Flow.');
        }

        const data = await response.json();

        // data.url debe contener la URL de redirección a Flow
        const flowRedirectUrl = data.url;

        showNotification(`¡Orden de pago creada! Redirigiendo a Flow...`, 'success');

        // Bloquea el botón definitivamente (el usuario será redirigido)
        payButton.innerHTML = 'REDIRECCIONANDO...';

        setTimeout(() => {
            window.location.href = flowRedirectUrl; // REDIRECCIÓN REAL A FLOW
        }, 1000);

    } catch (error) {
        console.error("Error en el proceso de pago:", error.message);
        showNotification("Error: No se pudo conectar con la pasarela de pago. Intenta de nuevo.", 'error');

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

// Inicialización
document.addEventListener('DOMContentLoaded', async () => {
    // Carrusel setup
    if (slidesWrapper) {
        slidesWrapper.style.width = `${totalSlides * 100}%`;
        slides.forEach(slide => slide.style.width = `${100 / totalSlides}%`);
        setupDots();
        showSlide(0);
        startAutoAdvance();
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

    // Cargar Configuración Dinámica
    try {
        const response = await fetch('/api/config');
        const config = await response.json();

        // 1. LÓGICA DE MANTENIMIENTO INTELIGENTE
        let isMaintenance = config.maintenance && config.maintenance.active;
        let endMessage = "";

        if (config.maintenance && config.maintenance.schedule_active) {
            const now = new Date();
            const start = new Date(config.maintenance.start);
            const end = new Date(config.maintenance.end);

            if (now >= start && now <= end) {
                isMaintenance = true;
                if (config.maintenance.end) {
                    endMessage = `Estaremos de vuelta el: ${new Date(config.maintenance.end).toLocaleString()}`;
                }
            }
        }

        // Verificar Programación Diaria (Frontend)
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

            if (isMaintenance) endMessage = `Abrimos nuevamente a las ${config.maintenance.daily_end} hrs.`;
        }

        if (isMaintenance) {
            window.location.href = 'cover.html';
            return;
        }


        // 2. ACTUALIZAR PRECIOS
        const priceUnitDisplay = document.getElementById('priceUnitDisplay');
        if (priceUnitDisplay) priceUnitDisplay.innerText = `$${config.prices.unit.toLocaleString()}`;

        // Pack
        const packQty = document.getElementById('packQtyDisplay');
        const packPrice = document.getElementById('packPriceDisplay');
        const packUnit = document.getElementById('packUnitPriceDisplay');
        const packBadge = document.getElementById('packSavingsDisplay');

        if (packQty) packQty.innerText = config.prices.pack_qty;
        if (packPrice) packPrice.innerText = `$${config.prices.pack_price.toLocaleString()}`;
        if (packUnit) packUnit.innerText = `$${config.prices.pack_unit_price.toLocaleString()}`;
        if (packBadge) packBadge.innerText = config.texts.pack_badge;

        // 3. ACTUALIZAR CONTACTO
        const phoneElements = document.querySelectorAll('.dynamic-phone');
        // Nota: Asegúrate de agregar la clase 'dynamic-phone' a los elementos HTML donde quieras mostrar el teléfono

        // 4. ACTUALIZAR CARRUSEL
        const slideImages = document.querySelectorAll('.slide img');
        config.carousel_images.forEach((src, index) => {
            if (slideImages[index]) slideImages[index].src = src;
        });

        // Global variables for payment logic
        window.prices = config.prices;

    } catch (error) {
        console.error("Error cargando configuración:", error);
    }
});
