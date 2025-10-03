const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Team = require('../models/Team');
const Alert = require('../models/Alert');

const seedData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://asish:asish@cluster0.7bb4v18.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0');
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Team.deleteMany({});
    await Alert.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create Teams
    const engineering = await Team.create({
      name: 'Engineering',
      description: 'Software development team',
      organization: 'default-org'
    });

    const marketing = await Team.create({
      name: 'Marketing',
      description: 'Marketing and growth team',
      organization: 'default-org'
    });

    const sales = await Team.create({
      name: 'Sales',
      description: 'Sales team',
      organization: 'default-org'
    });

    console.log('✅ Created 3 teams');

    // Create Users
    const hashedPassword = await bcrypt.hash('password123', 10);

    // Admin user
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'admin',
      organization: 'default-org'
    });

    // Engineering team users
    const engineerUsers = await User.create([
      {
        name: 'John Engineer',
        email: 'john@example.com',
        password: hashedPassword,
        role: 'user',
        team: engineering._id,
        organization: 'default-org'
      },
      {
        name: 'Sarah Developer',
        email: 'sarah@example.com',
        password: hashedPassword,
        role: 'user',
        team: engineering._id,
        organization: 'default-org'
      }
    ]);

    // Marketing team users
    const marketingUsers = await User.create([
      {
        name: 'Mike Marketer',
        email: 'mike@example.com',
        password: hashedPassword,
        role: 'user',
        team: marketing._id,
        organization: 'default-org'
      },
      {
        name: 'Lisa Content',
        email: 'lisa@example.com',
        password: hashedPassword,
        role: 'user',
        team: marketing._id,
        organization: 'default-org'
      }
    ]);

    // Sales team user
    const salesUser = await User.create({
      name: 'Tom Sales',
      email: 'tom@example.com',
      password: hashedPassword,
      role: 'user',
      team: sales._id,
      organization: 'default-org'
    });

    console.log('✅ Created 6 users (1 admin, 5 regular users)');

    // Create Sample Alerts
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);

    // Organization-wide alert
    await Alert.create({
      title: 'System Maintenance Scheduled',
      message: 'The system will undergo maintenance tomorrow from 2 AM to 4 AM. Please save your work.',
      severity: 'Warning',
      deliveryType: 'InApp',
      visibilityType: 'Organization',
      targetOrganization: 'default-org',
      reminderEnabled: true,
      reminderFrequencyHours: 2,
      expiryTime: tomorrow,
      createdBy: admin._id
    });

    // Team-specific alert (Engineering)
    await Alert.create({
      title: 'Code Review Required',
      message: 'Please review the pending pull requests in the main repository.',
      severity: 'Info',
      deliveryType: 'InApp',
      visibilityType: 'Team',
      targetTeams: [engineering._id],
      reminderEnabled: true,
      reminderFrequencyHours: 2,
      expiryTime: nextWeek,
      createdBy: admin._id
    });

    // Critical alert for Marketing team
    await Alert.create({
      title: 'Campaign Launch Deadline',
      message: 'The new marketing campaign must be finalized by end of day tomorrow!',
      severity: 'Critical',
      deliveryType: 'InApp',
      visibilityType: 'Team',
      targetTeams: [marketing._id],
      reminderEnabled: true,
      reminderFrequencyHours: 2,
      expiryTime: tomorrow,
      createdBy: admin._id
    });

    // User-specific alert
    await Alert.create({
      title: 'Performance Review Reminder',
      message: 'Your quarterly performance review is scheduled for next week. Please prepare your self-assessment.',
      severity: 'Info',
      deliveryType: 'InApp',
      visibilityType: 'User',
      targetUsers: [engineerUsers[0]._id],
      reminderEnabled: true,
      reminderFrequencyHours: 2,
      expiryTime: nextWeek,
      createdBy: admin._id
    });

    console.log('✅ Created 4 sample alerts');

    console.log('\n========== Seed Data Summary ==========');
    console.log('Teams Created:');
    console.log(`  - Engineering (ID: ${engineering._id})`);
    console.log(`  - Marketing (ID: ${marketing._id})`);
    console.log(`  - Sales (ID: ${sales._id})`);
    console.log('\nUsers Created:');
    console.log('  Admin:');
    console.log(`    - admin@example.com / password123`);
    console.log('  Engineering Team:');
    console.log(`    - john@example.com / password123`);
    console.log(`    - sarah@example.com / password123`);
    console.log('  Marketing Team:');
    console.log(`    - mike@example.com / password123`);
    console.log(`    - lisa@example.com / password123`);
    console.log('  Sales Team:');
    console.log(`    - tom@example.com / password123`);
    console.log('\nAlerts Created: 4');
    console.log('  - 1 Organization-wide');
    console.log('  - 2 Team-specific');
    console.log('  - 1 User-specific');
    console.log('=======================================\n');

    await mongoose.connection.close();
    console.log('✅ Database seeded successfully and connection closed');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
};

seedData();