const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Course title is required'],
    trim: true,
  },
  description: {
    type: String,
    default: '',
  },
  subject: {
    type: String,
    required: true,
  },
  department: {
    type: String,
    default: '',
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  students: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  coverImage: {
    type: String,
    default: '',
  },
  semester: {
    type: Number,
    default: 1,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  schedule: {
    day: String,
    time: String,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Course', courseSchema);
