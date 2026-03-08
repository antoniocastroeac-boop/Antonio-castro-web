const nodemailer = require('nodemailer');

const EMAIL_USER = 'Edmilsoncastro0127@gmail.com';
const EMAIL_PASS = 'Emcr5516.e';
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
