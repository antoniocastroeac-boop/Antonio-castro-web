const { transporter, EMAIL_USER } = require('../modularized_app/src/server/config/email');

const TARGET_EMAIL = 'derek.ducassou.m@gmail.com';

async function sendTest() {
    console.log("🚀 Iniciando Prueba de Envío de Correo Real...");
    console.log(`   Remitente (Configurado): ${EMAIL_USER}`);
    console.log(`   Destinatario: ${TARGET_EMAIL}`);

    if (EMAIL_USER === 'tu_correo@gmail.com') {
        console.error("❌ ERROR: No has configurado un correo remitente en 'src/server/config/email.js'.");
        console.error("   Por seguridad, Google requiere una cuenta real y una 'Contraseña de Aplicación'.");
        console.error("   El sistema está listo, pero falta tu llave.");
        return;
    }

    const mailOptions = {
        from: EMAIL_USER,
        to: TARGET_EMAIL,
        subject: '🧪 Prueba de Integración: Rifas Antonio Castro',
        html: `
            <div style="font-family: Arial; padding: 20px; border: 2px solid #03045e; border-radius: 10px;">
                <h2 style="color: #03045e;">¡Funciona! 🚀</h2>
                <p>Si estás leyendo esto, el sistema de correos del proyecto <strong>Antonio Castro</strong> está 100% operativo.</p>
                <p>Este es un mensaje de prueba solicitado para verificar la entrega a tu bandeja.</p>
                <hr>
                <small>Enviado automáticamente por el servidor Node.js</small>
            </div>
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log("✅ ¡CORREO ENVIADO CON ÉXITO!");
        console.log("   ID del Mensaje:", info.messageId);
        console.log("   Revisa tu bandeja de entrada (y Spam por si acaso).");
    } catch (error) {
        console.error("❌ ERROR AL ENVIAR:", error.message);
        if (error.code === 'EAUTH') {
            console.error("   (Problema de Autenticación: Revisa tu usuario y contraseña de aplicación)");
        }
    }
}

sendTest();
