const { Sequelize } = require('sequelize');
const path = require('path');
const bcrypt = require('bcryptjs');

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, 'milk_hauling.sqlite'),
    logging: false
});

async function resetAdminPassword() {
    try {
        const hashedPassword = await bcrypt.hash('Password123!', 12);

        const [results] = await sequelize.query(`
            UPDATE Users 
            SET password = '${hashedPassword}', isActive = 1 
            WHERE username = 'admin'
        `);

        console.log("Admin password reset to 'Password123!'");
    } catch (error) {
        console.error("Error:", error);
    } finally {
        await sequelize.close();
    }
}

resetAdminPassword();
