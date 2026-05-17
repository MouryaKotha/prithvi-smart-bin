require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('Connected to DB');
    const users = await User.find({});
    console.log(`Found ${users.length} users.`);
    for (const u of users) {
      console.log(`User: ${u.username}, Email: ${u.email}, isVerified: ${u.isVerified}`);
      if (!u.isVerified) {
        u.isVerified = true;
        await u.save();
        console.log(`-> Set isVerified to true for ${u.username}`);
      }
    }
    console.log('Done.');
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
