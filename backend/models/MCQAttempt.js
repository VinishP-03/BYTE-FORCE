const mongoose = require('mongoose');

const MCQAttemptSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  mcq: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MCQ',
    required: true
  },
  selectedAnswer: {
    type: Number,
    required: true,
    min: 0,
    max: 3
  },
  isCorrect: {
    type: Boolean,
    required: true
  },
  timeSpent: {
    type: Number, // in seconds
    default: 0
  },
  topic: {
    type: String,
    required: true
  },
  subject: {
    type: String,
    required: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    required: true
  },
  pointsEarned: {
    type: Number,
    default: 0
  }
}, { 
  timestamps: true 
});

// Index for efficient querying
MCQAttemptSchema.index({ user: 1, createdAt: -1 });
MCQAttemptSchema.index({ topic: 1, subject: 1 });
MCQAttemptSchema.index({ user: 1, topic: 1 });

module.exports = mongoose.model('MCQAttempt', MCQAttemptSchema);
