import { DataSource } from 'typeorm';
import { User } from '../../entities/user.entity';

export async function seedUsers(dataSource: DataSource) {
  const userRepository = dataSource.getRepository(User);
  
  const users = [
    {
      name: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
      age: 32,
      city: 'New York',
      company: 'Tech Corp'
    },
    {
      name: 'Jane Smith',
      email: 'jane.smith@example.com',
      phone: '+1987654321',
      age: 28,
      city: 'San Francisco',
      company: 'StartupXYZ'
    },
    {
      name: 'Mike Johnson',
      email: 'mike.johnson@example.com',
      phone: '+1122334455',
      age: 35,
      city: 'Chicago',
      company: 'Design Studio'
    },
    {
      name: 'Sarah Wilson',
      email: 'sarah.wilson@example.com',
      phone: '+1555666777',
      age: 29,
      city: 'Austin',
      company: 'Data Analytics Inc'
    },
    {
      name: 'David Brown',
      email: 'david.brown@example.com',
      phone: '+1888999000',
      age: 41,
      city: 'Seattle',
      company: 'Cloud Solutions'
    },
    {
      name: 'Emily Davis',
      email: 'emily.davis@example.com',
      phone: '+1444555666',
      age: 26,
      city: 'Boston',
      company: 'AI Research Lab'
    },
    {
      name: 'Chris Miller',
      email: 'chris.miller@example.com',
      phone: '+1777888999',
      age: 33,
      city: 'Denver',
      company: 'Marketing Agency'
    },
    {
      name: 'Lisa Garcia',
      email: 'lisa.garcia@example.com',
      phone: '+1333444555',
      age: 30,
      city: 'Miami',
      company: 'Financial Services'
    },
    {
      name: 'Tom Anderson',
      email: 'tom.anderson@example.com',
      phone: '+1666777888',
      age: 37,
      city: 'Portland',
      company: 'Green Energy Co'
    },
    {
      name: 'Amanda Taylor',
      email: 'amanda.taylor@example.com',
      phone: '+1222333444',
      age: 31,
      city: 'Nashville',
      company: 'Music Tech'
    }
  ];

  for (const userData of users) {
    const existingUser = await userRepository.findOne({ 
      where: { email: userData.email } 
    });
    
    if (!existingUser) {
      const user = userRepository.create(userData);
      await userRepository.save(user);
      console.log(`Created user: ${userData.name}`);
    }
  }
  
  console.log('User seeding completed');
}