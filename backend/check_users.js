const { Sequelize } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, 'milk_hauling.sqlite'),
    logging: false
});

async function listUsers() {
    try {
        const [results, metadata] = await sequelize.query("SELECT * FROM Users");
        console.log("Users found:", results);
    } catch (error) {
        console.error("Error:", error);
    } finally {
        await sequelize.close();
    }
}

listUsers();
