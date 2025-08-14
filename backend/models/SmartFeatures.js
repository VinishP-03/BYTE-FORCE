const mongoose = require('mongoose');

// PDF Q&A Session Schema
const PDFQASessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  sessionId: {
    type: String,
    required: true,
    unique: true
  },
  
  uploadedFiles: [{
    filename: String,
    originalName: String,
    filePath: String,
    fileSize: Number,
    uploadDate: {
      type: Date,
      default: Date.now
    },
    extractedText: String,
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending'
    }
  }],
  
  conversations: [{
    question: {
      type: String,
      required: true
    },
    answer: {
      type: String,
      required: true
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.8
    },
    sourceReferences: [{
      filename: String,
      pageNumber: Number,
      textSnippet: String,
      relevanceScore: Number
    }],
    youtubeVideos: [{
      title: String,
      videoId: String,
      channelName: String,
      duration: String,
      viewCount: String,
      thumbnail: String,
      relevanceScore: Number
    }],
    timestamp: {
      type: Date,
      default: Date.now
    },
    userRating: {
      type: Number,
      min: 1,
      max: 5
    },
    pointsAwarded: {
      type: Number,
      default: 0
    }
  }],
  
  totalQuestions: {
    type: Number,
    default: 0
  },
  
  averageRating: {
    type: Number,
    default: 0
  },
  
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, { 
  timestamps: true 
});

// Smart MCQ Generator Schema
const SmartMCQSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  sourceDocument: {
    filename: String,
    filePath: String,
    extractedText: String
  },
  
  generatedQuestions: [{
    question: {
      type: String,
      required: true
    },
    options: [{
      text: String,
      isCorrect: Boolean
    }],
    explanation: String,
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium'
    },
    topic: String,
    sourceReference: {
      pageNumber: Number,
      textSnippet: String
    },
    timeLimit: {
      type: Number,
      default: 60 // seconds
    }
  }],
  
  quizSessions: [{
    sessionId: String,
    startTime: Date,
    endTime: Date,
    answers: [{
      questionIndex: Number,
      selectedOption: Number,
      isCorrect: Boolean,
      timeSpent: Number,
      pointsEarned: Number
    }],
    totalScore: Number,
    accuracy: Number,
    totalTime: Number,
    pointsAwarded: Number
  }],
  
  generationDate: {
    type: Date,
    default: Date.now
  }
}, { 
  timestamps: true 
});

// Smart To-Do List Schema
const SmartTodoSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  title: {
    type: String,
    required: true
  },
  
  description: String,
  
  category: {
    type: String,
    enum: ['study', 'assignment', 'exam', 'project', 'revision', 'practice', 'other'],
    default: 'study'
  },
  
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  
  dueDate: Date,
  
  estimatedTime: {
    type: Number, // in minutes
    default: 60
  },
  
  actualTime: {
    type: Number,
    default: 0
  },
  
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'overdue'],
    default: 'pending'
  },
  
  subtasks: [{
    title: String,
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: Date
  }],
  
  tags: [String],
  
  relatedSubjects: [String],
  
  targetGoals: [{
    description: String,
    targetValue: Number,
    currentValue: {
      type: Number,
      default: 0
    },
    unit: String, // 'questions', 'pages', 'hours', etc.
    completed: {
      type: Boolean,
      default: false
    }
  }],
  
  rewards: {
    pointsOnCompletion: {
      type: Number,
      default: 10
    },
    bonusPoints: {
      type: Number,
      default: 0
    },
    achievementUnlocked: String
  },
  
  completedAt: Date,
  
  aiSuggestions: [{
    type: String,
    suggestion: String,
    confidence: Number,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }]
}, { 
  timestamps: true 
});

// Student Connection Schema
const StudentConnectionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  educationalInfo: {
    institution: {
      name: String,
      type: {
        type: String,
        enum: ['school', 'college', 'university', 'coaching'],
        required: true
      },
      location: {
        city: String,
        state: String,
        country: String
      }
    },
    course: String,
    year: String,
    branch: String,
    rollNumber: String,
    verified: {
      type: Boolean,
      default: false
    }
  },
  
  connections: [{
    connectedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    connectionType: {
      type: String,
      enum: ['classmate', 'batchmate', 'study_partner', 'mentor', 'mentee'],
      default: 'classmate'
    },
    connectedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'blocked'],
      default: 'pending'
    }
  }],
  
  studyGroups: [{
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyGroup'
    },
    role: {
      type: String,
      enum: ['member', 'admin', 'moderator'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  preferences: {
    visibility: {
      type: String,
      enum: ['public', 'institution_only', 'connections_only', 'private'],
      default: 'institution_only'
    },
    allowConnectionRequests: {
      type: Boolean,
      default: true
    },
    studyInterests: [String],
    availableForHelp: {
      type: Boolean,
      default: true
    },
    helpSubjects: [String]
  }
}, { 
  timestamps: true 
});

// Contact & Rating Schema
const ContactRatingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  name: String,
  email: String,
  phone: String,
  
  rating: {
    overall: {
      type: Number,
      min: 1,
      max: 5,
      required: true
    },
    features: {
      aiAssistant: Number,
      userInterface: Number,
      studyTools: Number,
      community: Number,
      examPrep: Number
    }
  },
  
  feedback: {
    message: {
      type: String,
      required: true
    },
    category: {
      type: String,
      enum: ['bug_report', 'feature_request', 'general_feedback', 'complaint', 'suggestion'],
      default: 'general_feedback'
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    }
  },
  
  contactReason: {
    type: String,
    enum: ['support', 'feedback', 'partnership', 'media', 'other'],
    default: 'feedback'
  },
  
  response: {
    message: String,
    respondedBy: String,
    respondedAt: Date,
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'resolved', 'closed'],
      default: 'pending'
    }
  },
  
  anonymous: {
    type: Boolean,
    default: false
  }
}, { 
  timestamps: true 
});

// Indexes for better performance
PDFQASessionSchema.index({ user: 1, sessionId: 1 });
PDFQASessionSchema.index({ 'conversations.timestamp': -1 });

SmartMCQSchema.index({ user: 1 });
SmartMCQSchema.index({ 'generatedQuestions.topic': 1 });

SmartTodoSchema.index({ user: 1, status: 1 });
SmartTodoSchema.index({ dueDate: 1 });
SmartTodoSchema.index({ priority: 1 });

StudentConnectionSchema.index({ user: 1 });
StudentConnectionSchema.index({ 'educationalInfo.institution.name': 1 });
StudentConnectionSchema.index({ 'educationalInfo.institution.type': 1 });

ContactRatingSchema.index({ 'rating.overall': 1 });
ContactRatingSchema.index({ createdAt: -1 });

// Methods
PDFQASessionSchema.methods.addConversation = function(question, answer, references, videos, points = 5) {
  this.conversations.push({
    question,
    answer,
    sourceReferences: references,
    youtubeVideos: videos,
    pointsAwarded: points
  });
  this.totalQuestions += 1;
  this.lastActivity = new Date();
  return this.save();
};

SmartTodoSchema.methods.markCompleted = function() {
  this.status = 'completed';
  this.completedAt = new Date();
  
  // Calculate actual completion time
  if (this.createdAt) {
    this.actualTime = Math.floor((Date.now() - this.createdAt.getTime()) / (1000 * 60));
  }
  
  return this.save();
};

SmartTodoSchema.methods.updateProgress = function(goalIndex, newValue) {
  if (this.targetGoals[goalIndex]) {
    this.targetGoals[goalIndex].currentValue = newValue;
    if (newValue >= this.targetGoals[goalIndex].targetValue) {
      this.targetGoals[goalIndex].completed = true;
    }
  }
  return this.save();
};

module.exports = {
  PDFQASession: mongoose.model('PDFQASession', PDFQASessionSchema),
  SmartMCQ: mongoose.model('SmartMCQ', SmartMCQSchema),
  SmartTodo: mongoose.model('SmartTodo', SmartTodoSchema),
  StudentConnection: mongoose.model('StudentConnection', StudentConnectionSchema),
  ContactRating: mongoose.model('ContactRating', ContactRatingSchema)
};
