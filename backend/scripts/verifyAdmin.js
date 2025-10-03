const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');

async function run(){
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/alerting-platform';
  try{
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    const u = await User.findOne({ email: 'admin@example.com' }).lean();
    if(!u){
      console.log('NOT FOUND');
      process.exit(0);
    }
    console.log('FOUND user:');
    console.log(JSON.stringify({ _id: u._id, email: u.email, role: u.role }, null, 2));
    const hash = u.password || u.passwordHash;
    if(!hash){
      console.log('No password hash field found on user');
      process.exit(0);
    }
    const ok = await bcrypt.compare('password123', hash);
    console.log('passwordMatches:', ok);
    await mongoose.disconnect();
    process.exit(0);
  } catch(err){
    console.error('Error', err);
    process.exit(1);
  }
}
run();
