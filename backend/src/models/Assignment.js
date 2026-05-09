const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Assignment title is required'],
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
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  dueDate: {
    type: Date,
    required: true,
  },
  totalMarks: {
    type: Number,
    default: 100,
  },
  // Image attachments for question papers
  attachments: [{
    filename: String,
    url: String,
    type: String,
  }],
  // Base64 question image uploaded by teacher
  questionImage: {
    type: String,
    default: '',
  },
  submissions: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    files: [{
      filename: String,
      url: String,
    }],
    text: String,
    // Base64 answer images uploaded by students
    answerImages: [{
      type: String,
    }],
    marks: Number,
    feedback: String,
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    isGraded: {
      type: Boolean,
      default: false,
    },
  }],
  type: {
    type: String,
    enum: ['assignment', 'quiz'],
    default: 'assignment',
  },
  // Quiz-specific fields
  questions: [{
    question: String,
    options: [String],
    correctAnswer: Number,
    marks: { type: Number, default: 1 },
  }],
  // Quiz timer in minutes
  timeLimit: {
    type: Number,
    default: 0, // 0 means no limit
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Assignment', assignmentSchema);
