# Guía de Despliegue en Webmin / Virtualmin

Esta guía te ayudará a instalar tu nuevo sitio WordPress en tu servidor gestionado por Webmin, reemplazando la aplicación Node.js actual.

## Requisitos Previos
1.  Acceso a tu panel Webmin/Virtualmin.
2.  El archivo `antonio-rifas-theme.zip` (que acabo de generar).

---

## PASO 1: Preparar el Servidor para WordPress
Como actualmente usas Node.js, es probable que necesites habilitar PHP y MySQL para tu dominio.

1.  Ingresa a **Virtualmin**.
2.  Selecciona el dominio `antoniocastro.cl`.
3.  Ve a **Edit Virtual Server** (Editar Servidor Virtual) -> **Enabled Features** (Funciones Habilitadas).
4.  Asegúrate de que estén marcadas:
    *   [x] **MySQL Database enabled**
    *   [x] **PHP script execution mode** (FPM o CGI).
5.  Guarda los cambios.

## PASO 2: Instalar WordPress
La forma más fácil es usar los scripts de instalación de Virtualmin, pero también puedes hacerlo manual.

### Opción A: Install Scripts (Recomendada)
1.  En el menú izquierdo, ve a **Install Scripts**.
2.  Busca **WordPress** y selecciona "Install Now".
3.  En las opciones:
    *   **Install verification:** At top level (en la raíz `public_html`).
    *   **Database:** Create a new database (o usa una existente si sabes cual).
4.  Dale a instalar. Virtualmin configurará todo.

### Opción B: Manual (Si no usas Install Scripts)
1.  Ve a **File Manager**, borra el contenido actual de `public_html` (¡haz backup antes!).
2.  Sube el instalador de WordPress (`wordpress.zip` descargado de wordpress.org) y descomprímelo.
3.  Crea una base de datos en **Edit Databases**.
4.  Accede a `antoniocastro.cl` y sigue el asistente de instalación de WordPress.

---

## PASO 3: Detener Node.js (Importante)
Si tu sitio Node.js sigue corriendo en el puerto 3000 o mediante Proxy, neceistas desactivarlo para que Apache/Nginx sirva el WordPress.

1.  Ve a **Server Configuration** -> **Website Options**.
2.  Asegúrate de que no haya reglas de Proxy apuntando al puerto 3000 (o borra la configuración de Proxy en "Edit Proxy Website").
3.  Si usas **PM2** en la terminal, detenlo: `pm2 stop all` o `pm2 delete antoniocastro`.

---

## PASO 4: Instalar tu Tema "Antonio Rifas"
Ahora instalaremos el diseño que creamos.

1.  Entra al panel de tu nuevo WordPress: `https://antoniocastro.cl/wp-admin`
2.  Ve a **Apariencia** -> **Temas**.
3.  Haz clic en **Añadir nuevo** -> **Subir tema**.
4.  Selecciona el archivo `antonio-rifas-theme.zip` que te he dejado en tu escritorio.
5.  Haz clic en **Instalar ahora** y luego en **Activar**.

## PASO 5: Configuración Final
1.  En el menú de WordPress, verás **"Rifas Config"**. Entra ahí.
2.  Configura tus precios, correos y teléfono (ya vienen por defecto, pero confírmalos).
3.  ¡Tu sitio está listo y funcionando con el nuevo sistema!

---
> **Nota:** Si al entrar al sitio ves un error 403 o la página de Node.js antigua, limpia la caché de tu navegador y revisa que en Webmin, en "Services" -> "Configure Website", el "Document Root" apunte a `public_html`.
