const mongoose = require('mongoose');
const { QuestionBank } = require('./models/ChatBot');
require('dotenv').config();

const assessmentQuestions = [
  // SWOT Analysis Questions
  {
    category: 'assessment',
    subcategory: 'strengths',
    question: "What subject do you feel most confident about?",
    questionType: 'multiple_choice',
    options: ['Mathematics', 'Science', 'English', 'Social Studies', 'Other'],
    difficulty: 'easy',
    tags: ['swot', 'strengths', 'confidence'],
    educationLevel: ['secondary', 'higher_secondary', 'undergraduate']
  },
  {
    category: 'assessment',
    subcategory: 'strengths',
    question: "Which learning method works best for you?",
    questionType: 'multiple_choice',
    options: ['Visual (diagrams, charts)', 'Auditory (lectures, discussions)', 'Kinesthetic (hands-on)', 'Reading/Writing'],
    difficulty: 'easy',
    tags: ['learning_style', 'strengths'],
    educationLevel: ['primary', 'secondary', 'higher_secondary', 'undergraduate']
  },
  {
    category: 'assessment',
    subcategory: 'weaknesses',
    question: "Which area do you find most challenging?",
    questionType: 'multiple_choice',
    options: ['Problem-solving', 'Memory retention', 'Time management', 'Concentration', 'Test anxiety'],
    difficulty: 'medium',
    tags: ['swot', 'weaknesses', 'challenges'],
    educationLevel: ['secondary', 'higher_secondary', 'undergraduate']
  },
  {
    category: 'assessment',
    subcategory: 'opportunities',
    question: "What motivates you to study?",
    questionType: 'multiple_choice',
    options: ['Career goals', 'Personal growth', 'Competition', 'Family expectations', 'Interest in subject'],
    difficulty: 'easy',
    tags: ['motivation', 'opportunities'],
    educationLevel: ['secondary', 'higher_secondary', 'undergraduate']
  },

  // Interview Questions for Different Education Boards
  {
    category: 'interview',
    subcategory: 'cbse',
    question: "How do you prepare for CBSE board exams?",
    questionType: 'text',
    difficulty: 'medium',
    tags: ['cbse', 'board_exams', 'preparation'],
    educationLevel: ['secondary', 'higher_secondary'],
    examRelevance: ['CBSE Class 10', 'CBSE Class 12']
  },
  {
    category: 'interview',
    subcategory: 'icse',
    question: "What challenges do you face with ICSE curriculum?",
    questionType: 'text',
    difficulty: 'medium',
    tags: ['icse', 'curriculum', 'challenges'],
    educationLevel: ['secondary', 'higher_secondary'],
    examRelevance: ['ICSE Class 10', 'ISC Class 12']
  },
  {
    category: 'interview',
    subcategory: 'state_board',
    question: "How does your state board curriculum differ from CBSE?",
    questionType: 'text',
    difficulty: 'medium',
    tags: ['state_board', 'curriculum', 'comparison'],
    educationLevel: ['secondary', 'higher_secondary']
  },

  // Knowledge Check Questions
  {
    category: 'knowledge_check',
    subcategory: 'mathematics',
    question: "What is the derivative of x²?",
    questionType: 'multiple_choice',
    options: ['2x', 'x', '2', 'x²'],
    difficulty: 'medium',
    tags: ['calculus', 'derivatives'],
    educationLevel: ['higher_secondary', 'undergraduate'],
    subject: 'Mathematics',
    examRelevance: ['JEE Main', 'JEE Advanced', 'CBSE Class 12']
  },
  {
    category: 'knowledge_check',
    subcategory: 'physics',
    question: "What is Newton's second law of motion?",
    questionType: 'multiple_choice',
    options: ['F = ma', 'F = mv', 'F = ma²', 'F = m/a'],
    difficulty: 'easy',
    tags: ['mechanics', 'newton_laws'],
    educationLevel: ['secondary', 'higher_secondary'],
    subject: 'Physics',
    examRelevance: ['NEET', 'JEE Main', 'CBSE Class 11']
  },
  {
    category: 'knowledge_check',
    subcategory: 'chemistry',
    question: "What is the atomic number of Carbon?",
    questionType: 'multiple_choice',
    options: ['6', '12', '14', '8'],
    difficulty: 'easy',
    tags: ['atomic_structure', 'periodic_table'],
    educationLevel: ['secondary', 'higher_secondary'],
    subject: 'Chemistry',
    examRelevance: ['NEET', 'JEE Main', 'CBSE Class 11']
  },
  {
    category: 'knowledge_check',
    subcategory: 'biology',
    question: "What is the powerhouse of the cell?",
    questionType: 'multiple_choice',
    options: ['Mitochondria', 'Nucleus', 'Ribosome', 'Chloroplast'],
    difficulty: 'easy',
    tags: ['cell_biology', 'organelles'],
    educationLevel: ['secondary', 'higher_secondary'],
    subject: 'Biology',
    examRelevance: ['NEET', 'CBSE Class 11']
  },

  // Personality Assessment
  {
    category: 'personality',
    subcategory: 'learning_preference',
    question: "When studying, do you prefer to:",
    questionType: 'multiple_choice',
    options: ['Study alone in quiet', 'Study with friends', 'Study with background music', 'Study in different locations'],
    difficulty: 'easy',
    tags: ['study_habits', 'preferences'],
    educationLevel: ['primary', 'secondary', 'higher_secondary', 'undergraduate']
  },
  {
    category: 'personality',
    subcategory: 'time_management',
    question: "How do you typically manage your study schedule?",
    questionType: 'multiple_choice',
    options: ['Strict timetable', 'Flexible schedule', 'Study when motivated', 'Last-minute preparation'],
    difficulty: 'easy',
    tags: ['time_management', 'study_habits'],
    educationLevel: ['secondary', 'higher_secondary', 'undergraduate']
  },

  // Goal Setting Questions
  {
    category: 'goal_setting',
    subcategory: 'career',
    question: "What is your primary career goal?",
    questionType: 'multiple_choice',
    options: ['Engineering', 'Medicine', 'Civil Services', 'Business', 'Teaching', 'Research', 'Other'],
    difficulty: 'easy',
    tags: ['career_goals', 'aspirations'],
    educationLevel: ['higher_secondary', 'undergraduate']
  },
  {
    category: 'goal_setting',
    subcategory: 'exam_preparation',
    question: "Which competitive exam are you preparing for?",
    questionType: 'multiple_choice',
    options: ['JEE Main/Advanced', 'NEET', 'UPSC CSE', 'GATE', 'CAT', 'Banking Exams', 'SSC', 'State PSC', 'Other'],
    difficulty: 'easy',
    tags: ['competitive_exams', 'preparation'],
    educationLevel: ['higher_secondary', 'undergraduate', 'postgraduate']
  },
  {
    category: 'goal_setting',
    subcategory: 'timeline',
    question: "When do you plan to take your target exam?",
    questionType: 'multiple_choice',
    options: ['Within 6 months', '6-12 months', '1-2 years', 'More than 2 years', 'Not decided yet'],
    difficulty: 'easy',
    tags: ['timeline', 'planning'],
    educationLevel: ['higher_secondary', 'undergraduate', 'postgraduate']
  },

  // Study Habits Assessment
  {
    category: 'assessment',
    subcategory: 'study_habits',
    question: "How many hours do you study per day on average?",
    questionType: 'multiple_choice',
    options: ['Less than 2 hours', '2-4 hours', '4-6 hours', '6-8 hours', 'More than 8 hours'],
    difficulty: 'easy',
    tags: ['study_time', 'habits'],
    educationLevel: ['secondary', 'higher_secondary', 'undergraduate']
  },
  {
    category: 'assessment',
    subcategory: 'study_habits',
    question: "What time of day are you most productive?",
    questionType: 'multiple_choice',
    options: ['Early morning (5-8 AM)', 'Morning (8-12 PM)', 'Afternoon (12-5 PM)', 'Evening (5-9 PM)', 'Night (9 PM-12 AM)', 'Late night (12-5 AM)'],
    difficulty: 'easy',
    tags: ['productivity', 'time_preference'],
    educationLevel: ['secondary', 'higher_secondary', 'undergraduate']
  },

  // Subject-specific Assessment
  {
    category: 'assessment',
    subcategory: 'mathematics',
    question: "Rate your confidence in solving algebraic equations (1-5 scale)",
    questionType: 'rating',
    difficulty: 'medium',
    tags: ['mathematics', 'algebra', 'confidence'],
    educationLevel: ['secondary', 'higher_secondary'],
    subject: 'Mathematics'
  },
  {
    category: 'assessment',
    subcategory: 'science',
    question: "Which science subject interests you the most?",
    questionType: 'multiple_choice',
    options: ['Physics', 'Chemistry', 'Biology', 'All equally', 'None particularly'],
    difficulty: 'easy',
    tags: ['science', 'interest', 'preference'],
    educationLevel: ['secondary', 'higher_secondary'],
    subject: 'Science'
  }
];

async function seedQuestionBank() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studymate');
    console.log('Connected to MongoDB');

    // Clear existing questions
    await QuestionBank.deleteMany({});
    console.log('Cleared existing questions');

    // Insert assessment questions
    await QuestionBank.insertMany(assessmentQuestions);
    console.log(`Inserted ${assessmentQuestions.length} assessment questions`);

    console.log('Question bank seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding question bank:', error);
    process.exit(1);
  }
}

// Run the seeding function
if (require.main === module) {
  seedQuestionBank();
}

module.exports = { seedQuestionBank, assessmentQuestions };
