const mongoose = require('mongoose');

const AchievementSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true
  },
  description: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['learning', 'social', 'consistency', 'mastery', 'special'],
    required: true
  },
  type: {
    type: String,
    enum: ['count', 'streak', 'percentage', 'milestone'],
    required: true
  },
  criteria: {
    target: {
      type: Number,
      required: true
    },
    metric: {
      type: String,
      required: true // e.g., 'mcq_correct', 'login_streak', 'tasks_completed'
    },
    timeframe: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'all_time'],
      default: 'all_time'
    }
  },
  points: {
    type: Number,
    default: 10
  },
  rarity: {
    type: String,
    enum: ['common', 'rare', 'epic', 'legendary'],
    default: 'common'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  order: {
    type: Number,
    default: 0
  }
}, { 
  timestamps: true 
});

// Index for efficient querying
AchievementSchema.index({ category: 1, isActive: 1 });
AchievementSchema.index({ rarity: 1 });

module.exports = mongoose.model('Achievement', AchievementSchema);
