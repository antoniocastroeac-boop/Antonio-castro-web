# Antonio Castro Web

Proyecto de rifas y sorteos con integración de pagos Transbank.

## Descripción

Esta aplicación web permite a los usuarios comprar "stickers" digitales para participar en sorteos de premios. Incluye integración con Transbank para pagos seguros y envío de confirmaciones por email.

## Características

- Compra de stickers individuales o packs.
- Integración con Transbank Webpay Plus.
- Envío automático de emails de confirmación.
- Panel de administración para gestionar órdenes.
- Modo mantenimiento configurable.

## Instalación Local

1. Clona el repositorio:
   ```
   git clone https://github.com/antoniocastroeac-boop/Antonio-castro-web.git
   cd Antonio-castro-web
   ```

2. Instala dependencias:
   ```
   npm install
   ```

3. Configura variables de entorno (crea un archivo `.env`):
   ```
   TBK_API_KEY_ID=tu_codigo_comercio
   TBK_API_KEY_SECRET=tu_api_key
   EMAIL_USER=tu_email@gmail.com
   EMAIL_PASS=tu_password_app
   BASE_URL=http://localhost:3000
   ```

4. Inicia el servidor:
   ```
   npm run start-app
   ```

5. Abre en navegador: `http://localhost:3000`

## Despliegue en Producción

- **Railway (recomendado gratuito):** Conecta el repo de GitHub, configura variables de entorno.
- **Heroku:** Usa `Procfile` incluido.
- Asegúrate de usar credenciales de producción de Transbank.

## Tecnologías

- Node.js + Express
- Transbank SDK
- Nodemailer
- Bootstrap + Font Awesome

## Notas

- En modo prueba, usa credenciales de testing de Transbank.
- Los emails están comentados por defecto; descoméntalos en producción.
