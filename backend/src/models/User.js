const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: 100,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  phone: {
    type: String,
    trim: true,
  },
  password: {
    type: String,
    required: function() { return this.authProvider === 'local'; },
    minlength: 6,
    select: false,
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true, // allows multiple null values
  },
  authProvider: {
    type: String,
    enum: ['local', 'google'],
    default: 'local',
  },
  role: {
    type: String,
    enum: ['admin', 'teacher', 'student', 'parent'],
    default: 'student',
  },
  avatar: {
    type: String,
    default: '',
  },
  college: {
    type: String,
    default: '',
  },
  department: {
    type: String,
    default: '',
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  isApproved: {
    type: Boolean,
    default: true, // Teachers need admin approval
  },
  language: {
    type: String,
    enum: ['en', 'kn', 'hi'],
    default: 'en',
  },
  // Parent-specific fields
  children: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  // Student-specific fields
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  enrolledCourses: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
  }],
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  lastActive: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

let MongooseUser;
try {
  MongooseUser = mongoose.model('User');
} catch {
  MongooseUser = mongoose.model('User', userSchema);
}

// Export a proxy that delegates to in-memory when MongoDB is not connected
module.exports = new Proxy(MongooseUser, {
  get(target, prop) {
    // If MongoDB is connected, use the Mongoose model
    if (mongoose.connection.readyState === 1) {
      return target[prop];
    }
    // Otherwise, fall back to in-memory
    const InMemoryUser = require('./InMemoryUser');
    return InMemoryUser[prop];
  },
});
