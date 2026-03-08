let currentConfig = {};

async function login() {
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;
    try {
        const res = await axios.post('/api/login', { username: user, password: pass });
        if (res.data.success) {
            // Guardar token
            localStorage.setItem('adminToken', res.data.token);

            document.getElementById('loginForm').style.display = 'none';
            document.getElementById('adminPanel').style.display = 'block';
            loadConfig();
            loadOrders();
        }
    } catch (e) {
        document.getElementById('loginError').innerText = 'Credenciales Incorrectas';
    }
}

function logout() {
    localStorage.removeItem('adminToken');
    location.reload();
}

async function loadConfig() {
    // Config read is public, no token needed usually, but good practice if we restrict it later
    const res = await axios.get('/api/config');
    currentConfig = res.data;

    // Precios
    document.getElementById('priceUnit').value = currentConfig.prices.unit;
    document.getElementById('packQty').value = currentConfig.prices.pack_qty;
    document.getElementById('packPrice').value = currentConfig.prices.pack_price;
    document.getElementById('packUnitPrice').value = currentConfig.prices.pack_unit_price;

    // Textos
    document.getElementById('contactPhone').value = currentConfig.contact.phone;
    document.getElementById('contactEmail').value = currentConfig.contact.email;
    document.getElementById('headerPack').value = currentConfig.texts.pack_header;
    document.getElementById('badgePack').value = currentConfig.texts.pack_badge;

    // Mantenimiento
    if (currentConfig.maintenance) {
        document.getElementById('maintActive').checked = currentConfig.maintenance.active;
        document.getElementById('maintScheduleActive').checked = currentConfig.maintenance.schedule_active;
        document.getElementById('maintStart').value = currentConfig.maintenance.start || '';
        document.getElementById('maintEnd').value = currentConfig.maintenance.end || '';

        document.getElementById('maintDailyActive').checked = currentConfig.maintenance.daily_active || false;
        document.getElementById('dailyStart').value = currentConfig.maintenance.daily_start || '00:00';
        document.getElementById('dailyEnd').value = currentConfig.maintenance.daily_end || '00:00';

        toggleScheduleInputs();
        toggleDailyInputs();
    }

    // Imágenes
    const container = document.getElementById('carouselContainer');
    container.innerHTML = '';
    currentConfig.carousel_images.forEach((img, index) => {
        const col = document.createElement('div');
        col.className = 'col-md-2 mb-3 text-center';
        col.innerHTML = `
            <img src="${img}" class="img-preview mb-2">
            <input type="file" class="form-control form-control-sm" onchange="uploadImage(this, ${index})">
        `;
        container.appendChild(col);
    });
}

function toggleScheduleInputs() {
    const isActive = document.getElementById('maintScheduleActive').checked;
    document.getElementById('scheduleInputs').style.display = isActive ? 'block' : 'none';
}

function toggleDailyInputs() {
    const isActive = document.getElementById('maintDailyActive').checked;
    document.getElementById('dailyInputs').style.display = isActive ? 'block' : 'none';
}

function getAuthHeader() {
    const token = localStorage.getItem('adminToken');
    return { headers: { 'Authorization': `Bearer ${token}` } };
}

async function loadOrders() {
    try {
        const res = await axios.get('/api/orders', getAuthHeader());
        const orders = res.data.reverse(); // Más recientes primero
        const tbody = document.getElementById('ordersTableBody');
        tbody.innerHTML = '';
        orders.forEach(order => {
            const row = `<tr>
                <td>${order.id}</td>
                <td>${new Date(order.date).toLocaleString()}</td>
                <td>${escapeHtml(order.name)}</td>
                <td>${escapeHtml(order.email)}</td>
                <td>$${order.amount.toLocaleString()}</td>
                <td><span class="badge bg-success">${order.status}</span></td>
            </tr>`;
            tbody.innerHTML += row;
        });
    } catch (e) { console.error("Error cargando ordenes (Auth failed?)"); }
}

function escapeHtml(text) {
    if (!text) return text;
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

async function uploadImage(input, index) {
    const file = input.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);
    formData.append('type', 'carousel');

    try {
        // Need to combine headers for formData + Auth
        const token = localStorage.getItem('adminToken');
        const res = await axios.post('/api/upload', formData, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'multipart/form-data'
            }
        });

        if (res.data.success) {
            // Actualizar ruta en config
            currentConfig.carousel_images[index] = res.data.path;
            alert('Imagen subida correctamente. Recuerda GUARDAR CAMBIOS.');
            // Refrescar vista previa
            input.previousElementSibling.src = res.data.path;
        }
    } catch (e) {
        alert('Error subiendo imagen o sesión expirada');
    }
}

async function saveConfig() {
    // Actualizar objeto config con valores de inputs
    currentConfig.prices.unit = parseInt(document.getElementById('priceUnit').value);
    currentConfig.prices.pack_qty = parseInt(document.getElementById('packQty').value);
    currentConfig.prices.pack_price = parseInt(document.getElementById('packPrice').value);
    currentConfig.prices.pack_unit_price = parseInt(document.getElementById('packUnitPrice').value);

    currentConfig.contact.phone = document.getElementById('contactPhone').value;
    currentConfig.contact.email = document.getElementById('contactEmail').value;
    currentConfig.texts.pack_header = document.getElementById('headerPack').value;
    currentConfig.texts.pack_badge = document.getElementById('badgePack').value;

    // Mantenimiento Update
    if (!currentConfig.maintenance) currentConfig.maintenance = {};
    currentConfig.maintenance.active = document.getElementById('maintActive').checked;
    currentConfig.maintenance.schedule_active = document.getElementById('maintScheduleActive').checked;
    currentConfig.maintenance.start = document.getElementById('maintStart').value;
    currentConfig.maintenance.end = document.getElementById('maintEnd').value;

    currentConfig.maintenance.daily_active = document.getElementById('maintDailyActive').checked;
    currentConfig.maintenance.daily_start = document.getElementById('dailyStart').value;
    currentConfig.maintenance.daily_end = document.getElementById('dailyEnd').value;

    try {
        await axios.post('/api/config', currentConfig, getAuthHeader());
        alert('¡Configuración Guardada Exitosamente!');
    } catch (e) {
        alert('Error al guardar o sesión expirada');
    }
}
