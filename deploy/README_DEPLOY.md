# Antonio Castro Web - Despliegue en Servidor

Este paquete contiene todo lo necesario para desplegar el sitio web en tu servidor Proxmox.

## 1. Estructura de carpetas
- `src/`: Código fuente del servidor y frontend.
- `data/`: Base de datos JSON (configuración y órdenes).
- `package.json`: Dependencias del proyecto.

## 2. Requisitos Previos
Asegúrate de tener instalado en tu servidor (Ubuntu/Debian):
- **Node.js** (versión 18 o superior)
- **NPM**

## 3. Instalación
1. Sube esta carpeta a tu servidor (ej: `/var/www/antonio-castro`).
2. Abre una terminal en esa carpeta.
3. Ejecuta:
   ```bash
   npm install
   ```

## 4. Configuración (IMPORTANTE)
Antes de iniciar, revisa los archivos en `src/server/config/`:
- **`email.js`**: Ya tiene la contraseña configurada, pero confirma que es correcta.
- **`flow.js`**: **DEBES CAMBIAR** `BASE_URL` por tu dominio real (ej: `https://tuhost.com`).
  - Cambia `http://localhost:3000` por tu dominio público.
  - Si tienes llaves de producción de Flow, actualízalas ahí.

## 5. Iniciar Servidor (Producción)
Recomendamos usar **PM2** para mantener el sitio activo siempre.

1. Instalar PM2 (si no lo tienes):
   ```bash
   npm install -g pm2
   ```

2. Iniciar la aplicación:
   ```bash
   pm2 start src/server/app.js --name "antonio-web"
   ```

3. Guardar para reinicio automático:
   ```bash
   pm2 save
   pm2 startup
   ```

## 6. Cloudflared (Tunnel)
Si usas Cloudflare Tunnel, apunta el servicio a:
`http://localhost:3000`

---
**Nota:** El "Modo Mantenimiento" está ACTIVO por defecto. Para abrir la tienda, ve a `/admin`, inicia sesión y desactiva el mantenimiento.
