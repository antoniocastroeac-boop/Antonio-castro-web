const nodemailer = require('nodemailer');

const EMAIL_USER = process.env.EMAIL_USER || 'tu_email@gmail.com';
const EMAIL_PASS = process.env.EMAIL_PASS || 'tu_password_app';
const DRIVE_LINK = 'https://drive.google.com/drive/folders/TU_CARPETA_ID';

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS
    }
});

module.exports = {
    transporter,
    EMAIL_USER,
    DRIVE_LINK
};
