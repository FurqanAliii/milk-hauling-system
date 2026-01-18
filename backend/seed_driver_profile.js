const { Sequelize } = require('sequelize');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, 'milk_hauling.sqlite'),
    logging: false
});

async function seedDriverProfile() {
    try {
        // 1. Get the user ID
        const [users] = await sequelize.query("SELECT id FROM Users WHERE username = 'driver_verify'");
        if (users.length === 0) {
            console.error("User 'driver_verify' not found!");
            return;
        }
        const userId = users[0].id;

        // 2. Get a Hauler ID
        const [haulers] = await sequelize.query("SELECT id FROM Haulers LIMIT 1");
        if (haulers.length === 0) {
            console.error("No Haulers found! Run seed_hauler.js first.");
            return;
        }
        const haulerId = haulers[0].id;

        // 3. Check if driver profile exists
        const [activeDrivers] = await sequelize.query(`SELECT * FROM Drivers WHERE userId = '${userId}'`);
        if (activeDrivers.length > 0) {
            console.log("Driver profile already exists for this user.");
            return;
        }

        // 4. Create Driver profile
        const driverId = uuidv4();
        const now = new Date().toISOString().replace('T', ' ').replace('Z', ' +00:00');

        await sequelize.query(`
            INSERT INTO Drivers (id, userId, haulerId, firstName, lastName, samplerLicenseNumber, phone, isActive, createdAt, updatedAt)
            VALUES ('${driverId}', '${userId}', '${haulerId}', 'Test', 'Driver', 'DL123456', '555-0199', 1, '${now}', '${now}')
        `);

        console.log("Driver profile created successfully for user 'driver_verify'.");

    } catch (error) {
        console.error("Error seeding driver:", error);
    } finally {
        await sequelize.close();
    }
}

seedDriverProfile();
