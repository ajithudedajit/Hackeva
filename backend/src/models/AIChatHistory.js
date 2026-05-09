const mongoose = require('mongoose');

const aiChatHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  messages: [{
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
    },
    content: String,
    timestamp: {
      type: Date,
      default: Date.now,
    },
  }],
  topic: {
    type: String,
    default: 'General',
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('AIChatHistory', aiChatHistorySchema);
