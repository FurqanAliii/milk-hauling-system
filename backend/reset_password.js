const { Sequelize } = require('sequelize');
const path = require('path');
const bcrypt = require('bcryptjs');

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, 'milk_hauling.sqlite'),
    logging: false
});

async function resetPassword() {
    try {
        const passwordHash = await bcrypt.hash('password123', 12);
        await sequelize.query(`
            UPDATE Users 
            SET password = '${passwordHash}' 
            WHERE username = 'driver_verify'
        `);
        console.log("Password updated for driver_verify");
    } catch (error) {
        console.error("Error:", error);
    } finally {
        await sequelize.close();
    }
}

resetPassword();
