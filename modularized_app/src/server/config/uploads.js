const multer = require('multer');
const path = require('path');

// Determine final storage directory
// Assuming we are running from src/server/
// We want to store in src/public/images or src/public/sobre_mi
const publicDir = path.join(__dirname, '../../public');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Decide carpeta según el campo del formulario (carousel vs sobre_mi)
        // Por defecto 'images' para carrusel
        let subDir = 'images';
        if (req.body.type === 'sobre_mi') {
            subDir = 'sobre_mi';
        }
        cb(null, path.join(publicDir, subDir));
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    }
});

const upload = multer({ storage: storage });

module.exports = upload;
