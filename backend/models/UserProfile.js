const mongoose = require('mongoose');

const UserProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  
  // Educational Background
  educationalLevel: {
    type: String,
    enum: ['primary', 'secondary', 'higher_secondary', 'undergraduate', 'postgraduate', 'professional'],
    required: true
  },
  
  currentClass: {
    type: String // e.g., "Class 10", "Class 12", "1st Year", etc.
  },
  
  educationBoard: {
    type: String,
    enum: ['CBSE', 'ICSE', 'State Board', 'NCERT', 'IB', 'Cambridge', 'Other'],
    required: true
  },
  
  state: {
    type: String
  },
  
  subjects: [{
    name: String,
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced']
    },
    interest: {
      type: Number,
      min: 1,
      max: 5
    }
  }],
  
  // SWOT Analysis
  swotAnalysis: {
    strengths: [{
      category: String, // e.g., "Mathematics", "Problem Solving", "Memory"
      description: String,
      confidence: {
        type: Number,
        min: 1,
        max: 5
      }
    }],
    
    weaknesses: [{
      category: String,
      description: String,
      improvementPlan: String,
      priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
      }
    }],
    
    opportunities: [{
      category: String,
      description: String,
      actionPlan: String,
      timeline: String
    }],
    
    threats: [{
      category: String,
      description: String,
      mitigationPlan: String,
      severity: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
      }
    }]
  },
  
  // Career Goals and Exam Preparation
  careerGoals: [{
    field: String, // e.g., "Engineering", "Medicine", "Civil Services"
    priority: {
      type: Number,
      min: 1,
      max: 5
    },
    timeline: String
  }],
  
  targetExams: [{
    examName: {
      type: String,
      enum: [
        'JEE Main', 'JEE Advanced', 'NEET', 'GATE', 'CAT', 'UPSC CSE', 
        'TNPSC', 'SSC', 'Banking', 'Railway', 'Defence', 'CLAT', 
        'AIIMS', 'JIPMER', 'BITSAT', 'VITEEE', 'COMEDK', 'MHT CET',
        'KCET', 'EAMCET', 'WBJEE', 'OJEE', 'GUJCET', 'Other'
      ]
    },
    targetYear: Number,
    currentPreparationLevel: {
      type: String,
      enum: ['not_started', 'beginner', 'intermediate', 'advanced'],
      default: 'not_started'
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    }
  }],
  
  // Learning Preferences
  learningStyle: {
    type: String,
    enum: ['visual', 'auditory', 'kinesthetic', 'reading_writing', 'mixed'],
    default: 'mixed'
  },
  
  preferredStudyTime: {
    morning: Boolean,
    afternoon: Boolean,
    evening: Boolean,
    night: Boolean
  },
  
  studyDuration: {
    weekdays: Number, // hours per day
    weekends: Number  // hours per day
  },
  
  // Study Habits and Tracking
  studyHabits: {
    takesNotes: Boolean,
    usesFlashcards: Boolean,
    practicesMockTests: Boolean,
    studiesInGroups: Boolean,
    usesOnlineResources: Boolean,
    prefersBooks: Boolean
  },
  
  // Time Tracking
  timeTracking: {
    totalStudyTime: {
      type: Number,
      default: 0 // in minutes
    },
    dailyGoal: {
      type: Number,
      default: 120 // in minutes
    },
    weeklyGoal: {
      type: Number,
      default: 840 // in minutes (14 hours)
    },
    currentStreak: {
      type: Number,
      default: 0
    },
    longestStreak: {
      type: Number,
      default: 0
    },
    lastStudyDate: Date
  },
  
  // AI Interaction History
  aiInteractions: [{
    type: {
      type: String,
      enum: ['assessment', 'recommendation', 'doubt_solving', 'motivation', 'planning']
    },
    question: String,
    response: String,
    satisfaction: {
      type: Number,
      min: 1,
      max: 5
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Personalized Recommendations
  recommendations: {
    studyPlan: String,
    resourceSuggestions: [String],
    examStrategy: String,
    improvementAreas: [String],
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  
  // Progress Tracking
  progressMetrics: {
    knowledgeGrowth: {
      type: Number,
      default: 0
    },
    consistencyScore: {
      type: Number,
      default: 0
    },
    improvementRate: {
      type: Number,
      default: 0
    },
    lastAssessment: Date
  }
}, { 
  timestamps: true 
});

// Indexes
UserProfileSchema.index({ user: 1 });
UserProfileSchema.index({ educationBoard: 1, currentClass: 1 });
UserProfileSchema.index({ 'targetExams.examName': 1 });

// Method to calculate study consistency
UserProfileSchema.methods.calculateConsistency = function() {
  // Implementation for calculating study consistency based on time tracking
  const daysStudied = this.timeTracking.currentStreak;
  const totalDays = 30; // Last 30 days
  return Math.round((daysStudied / totalDays) * 100);
};

// Method to get personalized study recommendations
UserProfileSchema.methods.getStudyRecommendations = function() {
  const recommendations = [];
  
  // Based on weaknesses
  this.swotAnalysis.weaknesses.forEach(weakness => {
    if (weakness.priority === 'high') {
      recommendations.push(`Focus on improving ${weakness.category}: ${weakness.description}`);
    }
  });
  
  // Based on target exams
  this.targetExams.forEach(exam => {
    if (exam.priority === 'high') {
      recommendations.push(`Prioritize preparation for ${exam.examName}`);
    }
  });
  
  return recommendations;
};

module.exports = mongoose.model('UserProfile', UserProfileSchema);
