const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Try MongoDB if URI is provided
    const uri = process.env.MONGODB_URI;
    if (uri) {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000, // Timeout quickly if MongoDB isn't running
      });
      console.log(`MongoDB Connected: ${conn.connection.host}`);
      return;
    }
  } catch (error) {
    console.warn(`⚠️  MongoDB not available: ${error.message}`);
    console.log('📦 Falling back to in-memory database...');
  }

  // Fall back to in-memory mode
  global.__IN_MEMORY_MODE = true;
  console.log('✅ Running in in-memory mode (data won\'t persist across restarts)');
};

module.exports = connectDB;
