const { Sequelize } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, 'milk_hauling.sqlite'),
    logging: false
});

async function listHaulers() {
    try {
        const [results, metadata] = await sequelize.query("SELECT * FROM Haulers");
        console.log("Haulers found:", results);
    } catch (error) {
        console.error("Error:", error);
    } finally {
        await sequelize.close();
    }
}

listHaulers();
