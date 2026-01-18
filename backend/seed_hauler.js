const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, 'milk_hauling.sqlite'),
    logging: false
});

async function seedHauler() {
    try {
        const [results] = await sequelize.query("SELECT * FROM Haulers");
        if (results.length > 0) {
            console.log("Hauler already exists:", results[0]);
            return;
        }

        const haulerId = uuidv4();
        const now = new Date().toISOString().replace('T', ' ').replace('Z', ' +00:00'); // Sqlite format approx

        await sequelize.query(`
            INSERT INTO Haulers (id, name, shipperNumber, address, phone, email, isActive, createdAt, updatedAt)
            VALUES ('${haulerId}', 'Default Hauling Co', '99', '123 Milk Way', '555-0100', 'hauler@example.com', 1, '${now}', '${now}')
        `);

        console.log("Hauler created with ID:", haulerId);
    } catch (error) {
        console.error("Error:", error);
    } finally {
        await sequelize.close();
    }
}

seedHauler();
