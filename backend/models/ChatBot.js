const mongoose = require('mongoose');

const ChatSessionSchema = new mongoose.Schema({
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
  
  type: {
    type: String,
    enum: ['general', 'assessment', 'doubt_solving', 'exam_prep', 'study_planning', 'motivation'],
    default: 'general'
  },
  
  messages: [{
    sender: {
      type: String,
      enum: ['user', 'bot'],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    messageType: {
      type: String,
      enum: ['text', 'image', 'audio', 'file', 'quick_reply', 'card'],
      default: 'text'
    },
    metadata: {
      confidence: Number,
      intent: String,
      entities: [String],
      suggestions: [String]
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  
  context: {
    currentTopic: String,
    userMood: {
      type: String,
      enum: ['motivated', 'confused', 'frustrated', 'excited', 'neutral'],
      default: 'neutral'
    },
    learningGoal: String,
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium'
    }
  },
  
  isActive: {
    type: Boolean,
    default: true
  },
  
  feedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: String,
    helpful: Boolean
  }
}, { 
  timestamps: true 
});

const QuestionBankSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['assessment', 'interview', 'knowledge_check', 'personality', 'goal_setting'],
    required: true
  },
  
  subcategory: String, // e.g., "mathematics", "logical_reasoning", "strengths"
  
  question: {
    type: String,
    required: true
  },
  
  questionType: {
    type: String,
    enum: ['multiple_choice', 'text', 'rating', 'boolean', 'ranking'],
    required: true
  },
  
  options: [String], // For multiple choice questions
  
  expectedAnswerType: String,
  
  followUpQuestions: [String],
  
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  
  tags: [String],
  
  educationLevel: [{
    type: String,
    enum: ['primary', 'secondary', 'higher_secondary', 'undergraduate', 'postgraduate']
  }],
  
  subject: String,
  
  examRelevance: [String], // Which exams this question is relevant for
  
  isActive: {
    type: Boolean,
    default: true
  }
}, { 
  timestamps: true 
});

const AIResponseTemplateSchema = new mongoose.Schema({
  intent: {
    type: String,
    required: true
  },
  
  category: String,
  
  templates: [{
    condition: String, // Condition when to use this template
    response: String,
    variables: [String], // Variables to be replaced in the response
    followUpActions: [String]
  }],
  
  personalityTraits: {
    tone: {
      type: String,
      enum: ['friendly', 'professional', 'encouraging', 'casual', 'formal'],
      default: 'friendly'
    },
    style: {
      type: String,
      enum: ['concise', 'detailed', 'conversational', 'instructional'],
      default: 'conversational'
    }
  },
  
  isActive: {
    type: Boolean,
    default: true
  }
}, { 
  timestamps: true 
});

const VoiceInteractionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  sessionId: String,
  
  audioFile: {
    filename: String,
    path: String,
    duration: Number, // in seconds
    size: Number // in bytes
  },
  
  transcription: {
    text: String,
    confidence: Number,
    language: String
  },
  
  intent: String,
  entities: [String],
  
  response: {
    text: String,
    audioFile: {
      filename: String,
      path: String
    },
    emotion: String
  },
  
  processingTime: Number, // in milliseconds
  
  feedback: {
    transcriptionAccuracy: {
      type: Number,
      min: 1,
      max: 5
    },
    responseQuality: {
      type: Number,
      min: 1,
      max: 5
    }
  }
}, { 
  timestamps: true 
});

// Indexes
ChatSessionSchema.index({ user: 1, createdAt: -1 });
ChatSessionSchema.index({ sessionId: 1 });
ChatSessionSchema.index({ type: 1 });

QuestionBankSchema.index({ category: 1, subcategory: 1 });
QuestionBankSchema.index({ educationLevel: 1, subject: 1 });
QuestionBankSchema.index({ tags: 1 });

AIResponseTemplateSchema.index({ intent: 1 });
AIResponseTemplateSchema.index({ category: 1 });

VoiceInteractionSchema.index({ user: 1, createdAt: -1 });
VoiceInteractionSchema.index({ sessionId: 1 });

// Methods for ChatSession
ChatSessionSchema.methods.addMessage = function(sender, content, messageType = 'text', metadata = {}) {
  this.messages.push({
    sender,
    content,
    messageType,
    metadata
  });
  return this.save();
};

ChatSessionSchema.methods.updateContext = function(updates) {
  Object.assign(this.context, updates);
  return this.save();
};

// Methods for QuestionBank
QuestionBankSchema.statics.getRandomQuestions = function(filters = {}, limit = 5) {
  const pipeline = [
    { $match: { isActive: true, ...filters } },
    { $sample: { size: limit } }
  ];
  return this.aggregate(pipeline);
};

QuestionBankSchema.statics.getQuestionsByCategory = function(category, subcategory = null, limit = 10) {
  const query = { category, isActive: true };
  if (subcategory) query.subcategory = subcategory;
  
  return this.find(query).limit(limit);
};

module.exports = {
  ChatSession: mongoose.model('ChatSession', ChatSessionSchema),
  QuestionBank: mongoose.model('QuestionBank', QuestionBankSchema),
  AIResponseTemplate: mongoose.model('AIResponseTemplate', AIResponseTemplateSchema),
  VoiceInteraction: mongoose.model('VoiceInteraction', VoiceInteractionSchema)
};
