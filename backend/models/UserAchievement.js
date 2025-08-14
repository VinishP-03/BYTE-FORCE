const mongoose = require('mongoose');

const UserAchievementSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  achievement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Achievement',
    required: true
  },
  progress: {
    type: Number,
    default: 0
  },
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date
  },
  pointsEarned: {
    type: Number,
    default: 0
  }
}, { 
  timestamps: true 
});

// Compound index to prevent duplicate achievements per user
UserAchievementSchema.index({ user: 1, achievement: 1 }, { unique: true });
UserAchievementSchema.index({ user: 1, isCompleted: 1 });
UserAchievementSchema.index({ completedAt: -1 });

module.exports = mongoose.model('UserAchievement', UserAchievementSchema);
