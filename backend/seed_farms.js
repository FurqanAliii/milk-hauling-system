const { sequelize, Farm, Tank, Plant, Hauler } = require('./src/models');
const { v4: uuidv4 } = require('uuid');

async function seedFarms() {
  try {
    await sequelize.authenticate();
    console.log('Connected to database');
    
    // Create sample farms
    const farms = [
      {
        id: uuidv4(),
        name: 'Green Valley Dairy',
        patronId: 'GVD001',
        address: '123 Farm Road',
        city: 'Springfield',
        state: 'WI',
        zipCode: '53001',
        latitude: 43.0731,
        longitude: -89.4012,
        phone: '555-0101',
        contactName: 'John Smith',
        notes: 'Main entrance on east side',
        isActive: true,
      },
      {
        id: uuidv4(),
        name: 'Sunrise Dairy Farm',
        patronId: 'SDF002',
        address: '456 Country Lane',
        city: 'Madison',
        state: 'WI',
        zipCode: '53002',
        latitude: 43.0822,
        longitude: -89.3908,
        phone: '555-0102',
        contactName: 'Sarah Johnson',
        notes: 'Two tanks in main barn',
        isActive: true,
      },
      {
        id: uuidv4(),
        name: 'Blue Ridge Farms',
        patronId: 'BRF003',
        address: '789 Hilltop Drive',
        city: 'Monroe',
        state: 'WI',
        zipCode: '53003',
        latitude: 42.6017,
        longitude: -89.6385,
        phone: '555-0103',
        contactName: 'Mike Williams',
        notes: 'Organic certified',
        isActive: true,
      },
      {
        id: uuidv4(),
        name: 'Happy Cow Dairy',
        patronId: 'HCD004',
        address: '321 Meadow Way',
        city: 'Janesville',
        state: 'WI',
        zipCode: '53004',
        latitude: 42.6828,
        longitude: -89.0187,
        phone: '555-0104',
        contactName: 'Emily Davis',
        notes: 'Check in at main office',
        isActive: true,
      },
      {
        id: uuidv4(),
        name: 'Maple Grove Dairy',
        patronId: 'MGD005',
        address: '654 Maple Street',
        city: 'Beloit',
        state: 'WI',
        zipCode: '53005',
        latitude: 42.5083,
        longitude: -89.0318,
        phone: '555-0105',
        contactName: 'Tom Brown',
        notes: '',
        isActive: true,
      },
      {
        id: uuidv4(),
        name: 'Prairie View Farm',
        patronId: 'PVF006',
        address: '987 Prairie Road',
        city: 'Waukesha',
        state: 'WI',
        zipCode: '53006',
        latitude: 43.0117,
        longitude: -88.2315,
        phone: '555-0106',
        contactName: 'Lisa Anderson',
        notes: 'Large herd, multiple pickups',
        isActive: true,
      },
    ];
    
    // Create farms
    for (const farmData of farms) {
      const [farm, created] = await Farm.findOrCreate({
        where: { patronId: farmData.patronId },
        defaults: farmData,
      });
      
      if (created) {
        console.log(`Created farm: ${farm.name}`);
        
        // Create tanks for this farm
        const tankCount = Math.floor(Math.random() * 2) + 1; // 1-2 tanks per farm
        for (let i = 1; i <= tankCount; i++) {
          await Tank.create({
            id: uuidv4(),
            farmId: farm.id,
            tankId: `T${i}`,
            name: tankCount > 1 ? `Tank ${i}` : 'Main Tank',
            capacity: 1000 + Math.floor(Math.random() * 2000),
            shape: 'horizontal_cylinder',
            diameter: 48 + Math.floor(Math.random() * 24),
            length: 96 + Math.floor(Math.random() * 48),
            calibrationChart: [
              { inches: 0, gallons: 0 },
              { inches: 12, gallons: 150 },
              { inches: 24, gallons: 400 },
              { inches: 36, gallons: 750 },
              { inches: 48, gallons: 1000 },
            ],
            isActive: true,
          });
          console.log(`  Created tank ${i} for ${farm.name}`);
        }
      } else {
        console.log(`Farm already exists: ${farm.name}`);
      }
    }
    
    // Create a plant if none exists
    const plantCount = await Plant.count();
    if (plantCount === 0) {
      await Plant.create({
        id: uuidv4(),
        plantId: 'PLANT001',
        name: 'Midwest Dairy Processing',
        address: '100 Industrial Way',
        city: 'Milwaukee',
        state: 'WI',
        zipCode: '53201',
        latitude: 43.0389,
        longitude: -87.9065,
        phone: '555-1000',
        email: 'intake@midwestdairy.com',
        intakeEmail: 'intake@midwestdairy.com',
        isActive: true,
      });
      console.log('Created plant: Midwest Dairy Processing');
    }
    
    // Create a hauler if none exists
    const haulerCount = await Hauler.count();
    if (haulerCount === 0) {
      await Hauler.create({
        id: uuidv4(),
        name: 'Express Milk Transport',
        shipperNumber: 'EMT001',
        address: '200 Transport Lane',
        city: 'Madison',
        state: 'WI',
        zipCode: '53703',
        phone: '555-2000',
        email: 'dispatch@expressmilk.com',
        isActive: true,
      });
      console.log('Created hauler: Express Milk Transport');
    }
    
    // Summary
    console.log('\n--- Summary ---');
    console.log('Farms:', await Farm.count());
    console.log('Tanks:', await Tank.count());
    console.log('Plants:', await Plant.count());
    console.log('Haulers:', await Hauler.count());
    
    console.log('\nSeed data created successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
}

seedFarms();
