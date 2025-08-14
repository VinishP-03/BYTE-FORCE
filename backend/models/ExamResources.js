const mongoose = require('mongoose');

const ExamResourceSchema = new mongoose.Schema({
  examName: {
    type: String,
    required: true,
    enum: [
      // Engineering Entrance Exams
      'JEE Main', 'JEE Advanced', 'BITSAT', 'VITEEE', 'COMEDK', 'MHT CET',
      'KCET', 'EAMCET', 'WBJEE', 'OJEE', 'GUJCET', 'KEAM', 'TNEA',
      
      // Medical Entrance Exams
      'NEET', 'AIIMS', 'JIPMER', 'NEET PG', 'FMGE',
      
      // Civil Services
      'UPSC CSE', 'UPSC CDS', 'UPSC CAPF', 'UPSC NDA', 'UPSC EPFO',
      
      // State PSC
      'TNPSC', 'KPSC', 'APPSC', 'TSPSC', 'MPPSC', 'BPSC', 'UPPSC', 'RPSC',
      'GPSC', 'HPSC', 'JPSC', 'OPSC', 'WBPSC',
      
      // Banking & Finance
      'SBI PO', 'SBI Clerk', 'IBPS PO', 'IBPS Clerk', 'IBPS RRB', 'RBI Grade B',
      'NABARD', 'SEBI Grade A', 'LIC AAO', 'NIACL AO',
      
      // SSC Exams
      'SSC CGL', 'SSC CHSL', 'SSC MTS', 'SSC GD', 'SSC JE', 'SSC CPO',
      
      // Railway Exams
      'RRB NTPC', 'RRB JE', 'RRB ALP', 'RRB Group D', 'RRB TC',
      
      // Defence Exams
      'CDS', 'AFCAT', 'NDA', 'Indian Navy', 'Indian Army', 'BSF', 'CRPF', 'CISF',
      
      // Teaching Exams
      'CTET', 'TET', 'KVS', 'NVS', 'DSSSB', 'UGC NET', 'CSIR NET',
      
      // Law Entrance
      'CLAT', 'AILET', 'LSAT', 'DU LLB', 'BHU LLB',
      
      // Management Entrance
      'CAT', 'XAT', 'SNAP', 'NMAT', 'CMAT', 'MAT', 'ATMA',
      
      // Other Professional Exams
      'GATE', 'ESE', 'ISRO', 'DRDO', 'BARC', 'ONGC', 'SAIL', 'BHEL',
      'CA', 'CS', 'CMA', 'ACCA', 'FRM', 'CFA'
    ]
  },
  
  category: {
    type: String,
    enum: ['engineering', 'medical', 'civil_services', 'banking', 'ssc', 'railway', 'defence', 'teaching', 'law', 'management', 'other'],
    required: true
  },
  
  conductingBody: {
    type: String,
    required: true
  },
  
  examDetails: {
    fullName: String,
    description: String,
    eligibility: {
      ageLimit: String,
      educationalQualification: String,
      nationality: String,
      attempts: String
    },
    examPattern: {
      mode: {
        type: String,
        enum: ['online', 'offline', 'both']
      },
      duration: String,
      totalMarks: Number,
      sections: [{
        name: String,
        questions: Number,
        marks: Number,
        timeAllotted: String,
        negativeMarking: String
      }],
      languages: [String]
    },
    syllabus: [{
      subject: String,
      topics: [String],
      weightage: String,
      difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard']
      }
    }],
    importantDates: {
      applicationStart: Date,
      applicationEnd: Date,
      examDate: Date,
      resultDate: Date,
      counsellingStart: Date
    },
    fees: {
      general: Number,
      obc: Number,
      sc_st: Number,
      pwd: Number
    }
  },
  
  preparationResources: {
    recommendedBooks: [{
      subject: String,
      title: String,
      author: String,
      publisher: String,
      isbn: String,
      price: Number,
      rating: Number,
      amazonLink: String,
      flipkartLink: String
    }],
    
    onlineCourses: [{
      platform: String,
      courseName: String,
      instructor: String,
      duration: String,
      price: Number,
      rating: Number,
      url: String,
      features: [String]
    }],
    
    youtubePlaylists: [{
      channelName: String,
      playlistTitle: String,
      url: String,
      totalVideos: Number,
      totalDuration: String,
      subject: String
    }],
    
    mobileApps: [{
      appName: String,
      platform: {
        type: String,
        enum: ['android', 'ios', 'both']
      },
      rating: Number,
      features: [String],
      playStoreLink: String,
      appStoreLink: String,
      isPaid: Boolean,
      price: Number
    }],
    
    websites: [{
      name: String,
      url: String,
      type: {
        type: String,
        enum: ['official', 'preparation', 'mock_tests', 'current_affairs', 'study_material']
      },
      description: String,
      isPaid: Boolean
    }],
    
    coachingInstitutes: [{
      name: String,
      locations: [String],
      onlineAvailable: Boolean,
      fees: {
        classroom: Number,
        online: Number,
        correspondence: Number
      },
      rating: Number,
      website: String,
      contact: String
    }]
  },
  
  studyPlan: {
    totalDuration: String, // e.g., "12 months", "6 months"
    phases: [{
      name: String,
      duration: String,
      objectives: [String],
      subjects: [String],
      dailyHours: Number,
      weeklyTests: Number,
      resources: [String]
    }],
    monthlyPlan: [{
      month: Number,
      focus: String,
      topics: [String],
      targets: [String],
      mockTests: Number
    }],
    tips: [String]
  },
  
  previousYearData: {
    cutoffs: [{
      year: Number,
      category: String,
      cutoff: Number,
      totalCandidates: Number,
      qualified: Number
    }],
    trends: [{
      year: Number,
      difficulty: String,
      topicWiseAnalysis: [{
        subject: String,
        easyQuestions: Number,
        mediumQuestions: Number,
        hardQuestions: Number
      }]
    }]
  },
  
  successStories: [{
    candidateName: String,
    rank: Number,
    year: Number,
    strategy: String,
    tips: [String],
    resources: [String],
    timeTable: String
  }],
  
  currentAffairs: {
    isRequired: Boolean,
    weightage: String,
    sources: [String],
    monthlyUpdates: [{
      month: String,
      year: Number,
      topics: [String],
      importantEvents: [String]
    }]
  },
  
  mockTests: [{
    testName: String,
    provider: String,
    url: String,
    isPaid: Boolean,
    price: Number,
    features: [String],
    rating: Number
  }],
  
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  
  isActive: {
    type: Boolean,
    default: true
  }
}, { 
  timestamps: true 
});

// Indexes
ExamResourceSchema.index({ examName: 1 });
ExamResourceSchema.index({ category: 1 });
ExamResourceSchema.index({ conductingBody: 1 });
ExamResourceSchema.index({ 'examDetails.importantDates.examDate': 1 });

// Method to get upcoming exam dates
ExamResourceSchema.statics.getUpcomingExams = function(days = 30) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  return this.find({
    'examDetails.importantDates.examDate': {
      $gte: new Date(),
      $lte: futureDate
    },
    isActive: true
  }).sort({ 'examDetails.importantDates.examDate': 1 });
};

// Method to get exams by category
ExamResourceSchema.statics.getExamsByCategory = function(category) {
  return this.find({ category, isActive: true }).sort({ examName: 1 });
};

// Method to search exams
ExamResourceSchema.statics.searchExams = function(query) {
  return this.find({
    $or: [
      { examName: { $regex: query, $options: 'i' } },
      { 'examDetails.fullName': { $regex: query, $options: 'i' } },
      { conductingBody: { $regex: query, $options: 'i' } }
    ],
    isActive: true
  });
};

// Method to get recommended resources for a specific exam
ExamResourceSchema.methods.getRecommendedResources = function(budget = null, preferredMode = null) {
  const resources = {
    books: this.preparationResources.recommendedBooks,
    courses: this.preparationResources.onlineCourses,
    apps: this.preparationResources.mobileApps,
    websites: this.preparationResources.websites.filter(w => !w.isPaid)
  };
  
  if (budget) {
    resources.courses = resources.courses.filter(c => c.price <= budget);
    resources.books = resources.books.filter(b => b.price <= budget);
  }
  
  return resources;
};

module.exports = mongoose.model('ExamResource', ExamResourceSchema);
