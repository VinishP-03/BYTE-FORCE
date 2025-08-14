const mongoose = require('mongoose');

const PDFAnalysisSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  fileName: {
    type: String,
    required: true
  },
  
  filePath: {
    type: String,
    required: true
  },
  
  fileSize: {
    type: Number,
    required: true
  },
  
  uploadDate: {
    type: Date,
    default: Date.now
  },
  
  // PDF Content Analysis
  content: {
    extractedText: String,
    pageCount: Number,
    wordCount: Number,
    language: String,
    readingTime: Number // estimated reading time in minutes
  },
  
  // Subject and Topic Classification
  classification: {
    subject: String,
    topics: [String],
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate'
    },
    educationLevel: String,
    examRelevance: [String]
  },
  
  // Mind Map Data
  mindMap: {
    centralTopic: String,
    nodes: [{
      id: String,
      label: String,
      level: Number,
      parentId: String,
      position: {
        x: Number,
        y: Number
      },
      color: String,
      size: String,
      connections: [String]
    }],
    relationships: [{
      from: String,
      to: String,
      type: String,
      label: String
    }],
    metadata: {
      totalNodes: Number,
      maxDepth: Number,
      createdAt: {
        type: Date,
        default: Date.now
      },
      lastModified: Date
    }
  },
  
  // Key Concepts and Summary
  keyInsights: {
    mainConcepts: [String],
    keyTerms: [{
      term: String,
      definition: String,
      importance: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
      }
    }],
    summary: String,
    learningObjectives: [String]
  },
  
  // Generated Questions
  generatedQuestions: [{
    question: String,
    type: {
      type: String,
      enum: ['multiple_choice', 'short_answer', 'essay', 'true_false'],
      default: 'multiple_choice'
    },
    options: [String],
    correctAnswer: String,
    explanation: String,
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium'
    },
    topic: String,
    pageReference: Number
  }],
  
  // References and Resources
  references: {
    relatedBooks: [{
      title: String,
      author: String,
      isbn: String,
      relevanceScore: Number
    }],
    onlineResources: [{
      title: String,
      url: String,
      type: {
        type: String,
        enum: ['video', 'article', 'course', 'practice', 'reference']
      },
      description: String,
      relevanceScore: Number
    }],
    examResources: [{
      examName: String,
      resourceType: String,
      url: String,
      description: String
    }]
  },
  
  // User Interaction Data
  userInteraction: {
    timeSpent: {
      type: Number,
      default: 0 // in minutes
    },
    sessionsCount: {
      type: Number,
      default: 0
    },
    lastAccessed: Date,
    bookmarks: [{
      pageNumber: Number,
      note: String,
      timestamp: {
        type: Date,
        default: Date.now
      }
    }],
    highlights: [{
      text: String,
      pageNumber: Number,
      color: String,
      note: String,
      timestamp: {
        type: Date,
        default: Date.now
      }
    }],
    notes: [{
      content: String,
      pageNumber: Number,
      timestamp: {
        type: Date,
        default: Date.now
      }
    }]
  },
  
  // AI Analysis Results
  aiAnalysis: {
    comprehensionLevel: {
      type: String,
      enum: ['basic', 'intermediate', 'advanced'],
      default: 'intermediate'
    },
    recommendedStudyTime: Number, // in hours
    prerequisiteTopics: [String],
    followUpTopics: [String],
    studyStrategy: String,
    practiceRecommendations: [String]
  },
  
  // Processing Status
  processingStatus: {
    textExtraction: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending'
    },
    mindMapGeneration: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending'
    },
    questionGeneration: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending'
    },
    referenceGeneration: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending'
    }
  },
  
  // Sharing and Collaboration
  sharing: {
    isPublic: {
      type: Boolean,
      default: false
    },
    sharedWith: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      permission: {
        type: String,
        enum: ['view', 'comment', 'edit'],
        default: 'view'
      },
      sharedAt: {
        type: Date,
        default: Date.now
      }
    }],
    collaborativeNotes: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      content: String,
      timestamp: {
        type: Date,
        default: Date.now
      }
    }]
  }
}, { 
  timestamps: true 
});

// Indexes
PDFAnalysisSchema.index({ user: 1, uploadDate: -1 });
PDFAnalysisSchema.index({ 'classification.subject': 1 });
PDFAnalysisSchema.index({ 'classification.topics': 1 });
PDFAnalysisSchema.index({ 'classification.examRelevance': 1 });
PDFAnalysisSchema.index({ fileName: 'text' });

// Virtual for completion status
PDFAnalysisSchema.virtual('isProcessingComplete').get(function() {
  const statuses = this.processingStatus;
  return Object.values(statuses).every(status => status === 'completed');
});

// Method to update processing status
PDFAnalysisSchema.methods.updateProcessingStatus = function(step, status) {
  this.processingStatus[step] = status;
  return this.save();
};

// Method to add user interaction time
PDFAnalysisSchema.methods.addStudyTime = function(minutes) {
  this.userInteraction.timeSpent += minutes;
  this.userInteraction.lastAccessed = new Date();
  this.userInteraction.sessionsCount += 1;
  return this.save();
};

// Method to add bookmark
PDFAnalysisSchema.methods.addBookmark = function(pageNumber, note = '') {
  this.userInteraction.bookmarks.push({
    pageNumber,
    note
  });
  return this.save();
};

// Method to add highlight
PDFAnalysisSchema.methods.addHighlight = function(text, pageNumber, color = 'yellow', note = '') {
  this.userInteraction.highlights.push({
    text,
    pageNumber,
    color,
    note
  });
  return this.save();
};

// Method to get study recommendations
PDFAnalysisSchema.methods.getStudyRecommendations = function() {
  const recommendations = [];
  
  if (this.aiAnalysis.recommendedStudyTime) {
    recommendations.push(`Recommended study time: ${this.aiAnalysis.recommendedStudyTime} hours`);
  }
  
  if (this.aiAnalysis.prerequisiteTopics.length > 0) {
    recommendations.push(`Review these topics first: ${this.aiAnalysis.prerequisiteTopics.join(', ')}`);
  }
  
  if (this.aiAnalysis.studyStrategy) {
    recommendations.push(`Study strategy: ${this.aiAnalysis.studyStrategy}`);
  }
  
  return recommendations;
};

module.exports = mongoose.model('PDFAnalysis', PDFAnalysisSchema);
