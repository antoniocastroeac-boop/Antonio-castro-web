const { transporter, EMAIL_USER, DRIVE_LINK } = require('../modularized_app/src/server/config/email');

const TARGET_EMAIL = 'derek.ducassou.m@gmail.com';

async function sendPurchaseSimulation() {
    console.log("🚀 Iniciando Simulación de Compra (Envío de Correo Real)...");

    // Datos Simulados
    const statusData = {
        userName: "Derek Ducassou",
        commerceOrder: "ORD-1704239851234-A1B2C3D4E5F6G7H8",
        amount: 10000,
        payer: TARGET_EMAIL
    };
    const ticketNumber = 888; // Número de la suerte

    const mailOptions = {
        from: EMAIL_USER,
        to: TARGET_EMAIL,
        subject: `¡Ticket #${ticketNumber} Confirmado! - Sorteo Stickers (SIMULACIÓN)`,
        html: `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #000; color: #fff; max-width: 600px; margin: auto; border: 2px solid #0096c7; border-radius: 15px; overflow: hidden;">
                
                <!-- Header / Logo Area -->
                <div style="background-color: #03045e; padding: 30px; text-align: center; border-bottom: 4px solid #0096c7;">
                    <h1 style="color: #0096c7; margin: 0; font-size: 28px; text-transform: uppercase; letter-spacing: 2px;">ANTONIO CASTRO</h1>
                    <p style="color: #ffdd44; margin: 5px 0 0 0; font-size: 14px;">SORTEOS PREMIUM</p>
                </div>

                <div style="padding: 30px; background: linear-gradient(180deg, #023e8a 0%, #000 100%);">
                    
                    <h2 style="color: #ffdd44; text-align: center; margin-top: 0;">¡Ya estás participando!</h2>
                    
                    <p style="font-size: 16px; color: #eee; line-height: 1.5;">Hola <strong>${statusData.userName}</strong>,</p>
                    <p style="font-size: 16px; color: #ccc; line-height: 1.5;">Tu compra ha sido procesada exitosamente. Aquí están los detalles oficiales de tu participación:</p>
                    
                    <!-- Ticket Card -->
                    <div style="background-color: rgba(255, 255, 255, 0.1); border: 1px solid #0096c7; padding: 20px; border-radius: 10px; margin: 25px 0;">
                        <p style="margin: 8px 0; font-size: 18px;"><strong>🎫 N° de Ticket:</strong> <span style="color: #ffdd44; font-size: 1.3em;">#${ticketNumber}</span></p>
                        <p style="margin: 8px 0; font-size: 14px;"><strong>🔑 ID Sorteo:</strong> <code style="background: rgba(0,0,0,0.3); padding: 4px 8px; border-radius: 4px; color: #0096c7; display: block; margin-top: 5px; word-break: break-all;">${statusData.commerceOrder}</code></p>
                        <hr style="border: 0; border-top: 1px dashed rgba(255,255,255,0.2); margin: 15px 0;">
                        <p style="margin: 5px 0; font-size: 14px; color: #aaa;"><strong>📅 Fecha:</strong> ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</p>
                        <p style="margin: 5px 0; font-size: 14px; color: #aaa;"><strong>💰 Monto:</strong> $${statusData.amount.toLocaleString()}</p>
                    </div>

                    <hr style="border: 0; border-top: 1px solid #03045e; margin: 30px 0;">
                    
                    <!-- Call to Action -->
                    <div style="text-align: center;">
                        <h3 style="color: #0096c7; margin-bottom: 20px;">¡Aquí están tus Stickers!</h3>
                        <p style="color: #ddd; margin-bottom: 25px; font-size: 15px;">Descarga tu pack digital exclusivo ahora mismo:</p>
                        
                        <a href="${DRIVE_LINK}" style="background-color: #ffdd44; color: #03045e; padding: 16px 35px; text-decoration: none; font-weight: bold; border-radius: 50px; display: inline-block; font-size: 18px; box-shadow: 0 4px 15px rgba(255, 221, 68, 0.4); text-transform: uppercase; letter-spacing: 1px;">
                            VER STICKERS
                        </a>
                    </div>

                </div>
                
                <!-- Footer -->
                <div style="background-color: #000; padding: 20px; text-align: center; font-size: 12px; color: #666; border-top: 1px solid #222;">
                    <p>Guarda este correo como tu comprobante oficial.</p>
                    <p>&copy; ${new Date().getFullYear()} Antonio Castro. Todos los derechos reservados.</p>
                </div>
            </div>
        `
    };

    try {
        console.log(`   Enviando a: ${TARGET_EMAIL}...`);
        const info = await transporter.sendMail(mailOptions);
        console.log("✅ ¡CORREO DE COMPRA SIMULADA ENVIADO!");
        console.log("   ID:", info.messageId);
    } catch (error) {
        console.error("❌ ERROR:", error.message);
    }
}

sendPurchaseSimulation();
