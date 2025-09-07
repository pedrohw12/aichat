import { DataSource } from 'typeorm';
import { databaseConfig } from './database.config';
import { seedUsers } from './seeds/user.seed';

async function runSeeds() {
  const dataSource = new DataSource(databaseConfig);
  
  try {
    await dataSource.initialize();
    console.log('Database connected for seeding');
    
    await seedUsers(dataSource);
    
    console.log('All seeds completed successfully');
  } catch (error) {
    console.error('Error during seeding:', error);
  } finally {
    await dataSource.destroy();
  }
}

runSeeds();