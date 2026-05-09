const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Note title is required'],
    trim: true,
  },
  description: {
    type: String,
    default: '',
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  fileUrl: {
    type: String,
    required: true,
  },
  fileName: {
    type: String,
    required: true,
  },
  fileType: {
    type: String,
    enum: ['pdf', 'ppt', 'doc', 'video', 'audio', 'image', 'other'],
    default: 'other',
  },
  fileSize: {
    type: Number,
    default: 0,
  },
  category: {
    type: String,
    default: 'general',
  },
  downloads: {
    type: Number,
    default: 0,
  },
  isOfflineAvailable: {
    type: Boolean,
    default: true,
  },
  aiSummary: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

noteSchema.index({ course: 1, category: 1 });

module.exports = mongoose.model('Note', noteSchema);
