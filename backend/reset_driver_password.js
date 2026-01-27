const { Sequelize } = require('sequelize');
const path = require('path');
const bcrypt = require('bcryptjs');

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, 'milk_hauling.sqlite'),
    logging: false
});

async function resetDriverPassword() {
    try {
        const hashedPassword = await bcrypt.hash('Password123!', 12);

        // Reset for 'driver_verify'
        await sequelize.query(`
            UPDATE Users 
            SET password = '${hashedPassword}', isActive = 1 
            WHERE username = 'driver_verify'
        `);

        console.log("Driver 'driver_verify' password reset to 'Password123!'");
    } catch (error) {
        console.error("Error:", error);
    } finally {
        await sequelize.close();
    }
}

resetDriverPassword();
