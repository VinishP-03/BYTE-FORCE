const mongoose = require('mongoose');

const UserStatsSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  // Learning Stats
  totalMCQsAnswered: {
    type: Number,
    default: 0
  },
  totalMCQsCorrect: {
    type: Number,
    default: 0
  },
  totalTasksCompleted: {
    type: Number,
    default: 0
  },
  totalStudyTime: {
    type: Number,
    default: 0 // in minutes
  },
  totalFilesUploaded: {
    type: Number,
    default: 0
  },
  totalQuestionsAsked: {
    type: Number,
    default: 0
  },
  
  // Streak Stats
  currentLoginStreak: {
    type: Number,
    default: 0
  },
  longestLoginStreak: {
    type: Number,
    default: 0
  },
  currentStudyStreak: {
    type: Number,
    default: 0
  },
  longestStudyStreak: {
    type: Number,
    default: 0
  },
  lastLoginDate: {
    type: Date
  },
  lastStudyDate: {
    type: Date
  },
  
  // Social Stats
  totalPostsCreated: {
    type: Number,
    default: 0
  },
  totalHelpRequests: {
    type: Number,
    default: 0
  },
  totalHelpProvided: {
    type: Number,
    default: 0
  },
  totalLikesReceived: {
    type: Number,
    default: 0
  },
  
  // Performance Stats
  averageMCQScore: {
    type: Number,
    default: 0
  },
  bestMCQStreak: {
    type: Number,
    default: 0
  },
  currentMCQStreak: {
    type: Number,
    default: 0
  },
  
  // Subject-wise performance
  subjectStats: [{
    subject: String,
    mcqsAnswered: { type: Number, default: 0 },
    mcqsCorrect: { type: Number, default: 0 },
    averageScore: { type: Number, default: 0 },
    timeSpent: { type: Number, default: 0 }
  }],
  
  // Weekly/Monthly aggregates
  weeklyStats: {
    mcqsAnswered: { type: Number, default: 0 },
    tasksCompleted: { type: Number, default: 0 },
    studyTime: { type: Number, default: 0 },
    pointsEarned: { type: Number, default: 0 }
  },
  
  monthlyStats: {
    mcqsAnswered: { type: Number, default: 0 },
    tasksCompleted: { type: Number, default: 0 },
    studyTime: { type: Number, default: 0 },
    pointsEarned: { type: Number, default: 0 }
  },
  
  // Last reset dates for weekly/monthly stats
  lastWeeklyReset: {
    type: Date,
    default: Date.now
  },
  lastMonthlyReset: {
    type: Date,
    default: Date.now
  }
}, { 
  timestamps: true 
});

// Virtual for MCQ accuracy
UserStatsSchema.virtual('mcqAccuracy').get(function() {
  if (this.totalMCQsAnswered === 0) return 0;
  return (this.totalMCQsCorrect / this.totalMCQsAnswered) * 100;
});

// Method to update subject stats
UserStatsSchema.methods.updateSubjectStats = function(subject, mcqsAnswered, mcqsCorrect, timeSpent) {
  let subjectStat = this.subjectStats.find(s => s.subject === subject);
  
  if (!subjectStat) {
    subjectStat = {
      subject,
      mcqsAnswered: 0,
      mcqsCorrect: 0,
      averageScore: 0,
      timeSpent: 0
    };
    this.subjectStats.push(subjectStat);
  }
  
  subjectStat.mcqsAnswered += mcqsAnswered;
  subjectStat.mcqsCorrect += mcqsCorrect;
  subjectStat.timeSpent += timeSpent;
  subjectStat.averageScore = (subjectStat.mcqsCorrect / subjectStat.mcqsAnswered) * 100;
  
  return this.save();
};

// Method to check and reset weekly/monthly stats
UserStatsSchema.methods.checkAndResetPeriodStats = function() {
  const now = new Date();
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
  
  // Reset weekly stats if needed
  if (this.lastWeeklyReset < oneWeekAgo) {
    this.weeklyStats = {
      mcqsAnswered: 0,
      tasksCompleted: 0,
      studyTime: 0,
      pointsEarned: 0
    };
    this.lastWeeklyReset = now;
  }
  
  // Reset monthly stats if needed
  if (this.lastMonthlyReset < oneMonthAgo) {
    this.monthlyStats = {
      mcqsAnswered: 0,
      tasksCompleted: 0,
      studyTime: 0,
      pointsEarned: 0
    };
    this.lastMonthlyReset = now;
  }
  
  return this.save();
};

module.exports = mongoose.model('UserStats', UserStatsSchema);
