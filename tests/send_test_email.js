const nodemailer = require('nodemailer');

const EMAIL_USER = 'antoniocastroeac@gmail.com';
const EMAIL_PASS = 'jrhyioplcrfxovmh';
const DRIVE_LINK = 'https://drive.google.com/drive/folders/1y2Y3v0EGfTM3Yvn_GqHHwxgKIbbXCucF?usp=sharing';

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS
    }
});

const mailOptions = {
    from: EMAIL_USER,
    to: 'derek.ducassou.m@gmail.com',
    subject: 'Prueba de Configuración Final - Sistema Rifas',
    html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
            <h1 style="color: #03045e;">Verificación de Configuración</h1>
            <p>Hola, <strong>Derek</strong>.</p>
            <p>Este correo confirma que la configuración de correo y el enlace a Drive están listos.</p>
            <hr>
            <p><strong>Enlace configurado:</strong> <a href="${DRIVE_LINK}">${DRIVE_LINK}</a></p>
            <hr>
            <p style="font-size: 0.8em; color: #777;">Fecha: ${new Date().toLocaleString()}</p>
        </div>
    `
};

console.log(`Intentando enviar correo de prueba a: ${mailOptions.to}...`);
console.log(`Link Drive: ${DRIVE_LINK}`);

transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
        console.error('❌ Error al enviar correo:', error);
    } else {
        console.log('✅ Correo enviado exitosamente: ' + info.response);
    }
});
