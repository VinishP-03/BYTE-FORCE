const mongoose = require('mongoose');

const MCQSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true
  },
  options: [{
    type: String,
    required: true
  }],
  correctAnswer: {
    type: Number,
    required: true,
    min: 0,
    max: 3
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
    default: 'medium'
  },
  explanation: {
    type: String
  },
  tags: [{
    type: String
  }],
  timesAnswered: {
    type: Number,
    default: 0
  },
  timesCorrect: {
    type: Number,
    default: 0
  },
  createdBy: {
    type: String,
    default: 'system'
  },
  isFrequentlyAsked: {
    type: Boolean,
    default: false
  }
}, { 
  timestamps: true 
});

// Index for efficient searching
MCQSchema.index({ topic: 1, subject: 1, difficulty: 1 });
MCQSchema.index({ isFrequentlyAsked: 1 });

// Virtual for success rate
MCQSchema.virtual('successRate').get(function() {
  if (this.timesAnswered === 0) return 0;
  return (this.timesCorrect / this.timesAnswered) * 100;
});

module.exports = mongoose.model('MCQ', MCQSchema);
