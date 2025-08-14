const mongoose = require('mongoose');
const ExamResource = require('./models/ExamResources');
require('dotenv').config();

const examResources = [
  {
    examName: 'JEE Main',
    category: 'engineering',
    conductingBody: 'National Testing Agency (NTA)',
    examDetails: {
      fullName: 'Joint Entrance Examination Main',
      description: 'National level engineering entrance exam for admission to NITs, IIITs, and other engineering colleges',
      eligibility: {
        ageLimit: 'No age limit',
        educationalQualification: '12th pass with PCM',
        nationality: 'Indian/OCI/PIO',
        attempts: 'No limit on attempts'
      },
      examPattern: {
        mode: 'online',
        duration: '3 hours',
        totalMarks: 300,
        sections: [
          {
            name: 'Physics',
            questions: 30,
            marks: 100,
            timeAllotted: '1 hour',
            negativeMarking: '-1 for wrong answer'
          },
          {
            name: 'Chemistry',
            questions: 30,
            marks: 100,
            timeAllotted: '1 hour',
            negativeMarking: '-1 for wrong answer'
          },
          {
            name: 'Mathematics',
            questions: 30,
            marks: 100,
            timeAllotted: '1 hour',
            negativeMarking: '-1 for wrong answer'
          }
        ],
        languages: ['English', 'Hindi', 'Assamese', 'Bengali', 'Gujarati', 'Kannada', 'Malayalam', 'Marathi', 'Odia', 'Punjabi', 'Tamil', 'Telugu', 'Urdu']
      },
      syllabus: [
        {
          subject: 'Physics',
          topics: ['Mechanics', 'Thermodynamics', 'Electromagnetism', 'Optics', 'Modern Physics'],
          weightage: '33.33%',
          difficulty: 'hard'
        },
        {
          subject: 'Chemistry',
          topics: ['Physical Chemistry', 'Inorganic Chemistry', 'Organic Chemistry'],
          weightage: '33.33%',
          difficulty: 'medium'
        },
        {
          subject: 'Mathematics',
          topics: ['Algebra', 'Calculus', 'Coordinate Geometry', 'Trigonometry', 'Statistics'],
          weightage: '33.33%',
          difficulty: 'hard'
        }
      ],
      fees: {
        general: 650,
        obc: 650,
        sc_st: 325,
        pwd: 325
      }
    },
    preparationResources: {
      recommendedBooks: [
        {
          subject: 'Physics',
          title: 'Concepts of Physics',
          author: 'H.C. Verma',
          publisher: 'Bharati Bhawan',
          price: 800,
          rating: 4.8,
          amazonLink: 'https://amazon.in/concepts-physics-hc-verma',
          flipkartLink: 'https://flipkart.com/concepts-physics-hc-verma'
        },
        {
          subject: 'Chemistry',
          title: 'Organic Chemistry',
          author: 'Morrison & Boyd',
          publisher: 'Pearson',
          price: 1200,
          rating: 4.6,
          amazonLink: 'https://amazon.in/organic-chemistry-morrison-boyd',
          flipkartLink: 'https://flipkart.com/organic-chemistry-morrison-boyd'
        },
        {
          subject: 'Mathematics',
          title: 'Mathematics for JEE Main & Advanced',
          author: 'Cengage Learning',
          publisher: 'Cengage',
          price: 2500,
          rating: 4.5,
          amazonLink: 'https://amazon.in/mathematics-jee-cengage',
          flipkartLink: 'https://flipkart.com/mathematics-jee-cengage'
        }
      ],
      onlineCourses: [
        {
          platform: 'Unacademy',
          courseName: 'JEE Main 2024 Complete Course',
          instructor: 'Physics Wallah Team',
          duration: '12 months',
          price: 15000,
          rating: 4.7,
          url: 'https://unacademy.com/jee-main-course',
          features: ['Live Classes', 'Recorded Videos', 'Mock Tests', 'Doubt Solving']
        },
        {
          platform: 'BYJU\'S',
          courseName: 'JEE Main Preparation',
          instructor: 'Expert Faculty',
          duration: '24 months',
          price: 25000,
          rating: 4.5,
          url: 'https://byjus.com/jee-main',
          features: ['Personalized Learning', 'AI-powered Tests', 'Mentorship']
        }
      ],
      websites: [
        {
          name: 'JEE Main Official Website',
          url: 'https://jeemain.nta.nic.in',
          type: 'official',
          description: 'Official website for JEE Main exam',
          isPaid: false
        },
        {
          name: 'Khan Academy',
          url: 'https://khanacademy.org',
          type: 'preparation',
          description: 'Free educational videos and practice',
          isPaid: false
        }
      ]
    },
    studyPlan: {
      totalDuration: '12 months',
      phases: [
        {
          name: 'Foundation Building',
          duration: '4 months',
          objectives: ['Complete NCERT thoroughly', 'Build strong concepts'],
          subjects: ['Physics', 'Chemistry', 'Mathematics'],
          dailyHours: 6,
          weeklyTests: 1
        },
        {
          name: 'Advanced Preparation',
          duration: '6 months',
          objectives: ['Solve advanced problems', 'Practice mock tests'],
          subjects: ['Physics', 'Chemistry', 'Mathematics'],
          dailyHours: 8,
          weeklyTests: 2
        },
        {
          name: 'Final Revision',
          duration: '2 months',
          objectives: ['Revision and mock tests', 'Time management'],
          subjects: ['Physics', 'Chemistry', 'Mathematics'],
          dailyHours: 10,
          weeklyTests: 3
        }
      ]
    }
  },
  
  {
    examName: 'NEET',
    category: 'medical',
    conductingBody: 'National Testing Agency (NTA)',
    examDetails: {
      fullName: 'National Eligibility cum Entrance Test',
      description: 'National level medical entrance exam for MBBS, BDS, and other medical courses',
      eligibility: {
        ageLimit: 'Minimum 17 years, Maximum 25 years (30 for reserved)',
        educationalQualification: '12th pass with PCB',
        nationality: 'Indian/OCI/PIO/Foreign',
        attempts: 'No limit on attempts'
      },
      examPattern: {
        mode: 'offline',
        duration: '3 hours 20 minutes',
        totalMarks: 720,
        sections: [
          {
            name: 'Physics',
            questions: 50,
            marks: 180,
            timeAllotted: '55 minutes',
            negativeMarking: '-1 for wrong answer'
          },
          {
            name: 'Chemistry',
            questions: 50,
            marks: 180,
            timeAllotted: '55 minutes',
            negativeMarking: '-1 for wrong answer'
          },
          {
            name: 'Biology',
            questions: 100,
            marks: 360,
            timeAllotted: '1 hour 50 minutes',
            negativeMarking: '-1 for wrong answer'
          }
        ],
        languages: ['English', 'Hindi', 'Assamese', 'Bengali', 'Gujarati', 'Kannada', 'Malayalam', 'Marathi', 'Odia', 'Punjabi', 'Tamil', 'Telugu', 'Urdu']
      },
      fees: {
        general: 1600,
        obc: 1600,
        sc_st: 900,
        pwd: 900
      }
    }
  },

  {
    examName: 'UPSC CSE',
    category: 'civil_services',
    conductingBody: 'Union Public Service Commission',
    examDetails: {
      fullName: 'Civil Services Examination',
      description: 'Premier examination for recruitment to various Civil Services of Government of India',
      eligibility: {
        ageLimit: '21-32 years (relaxation for reserved categories)',
        educationalQualification: 'Bachelor\'s degree from recognized university',
        nationality: 'Indian citizen',
        attempts: '6 attempts for General, 9 for OBC, unlimited for SC/ST'
      },
      examPattern: {
        mode: 'both',
        duration: 'Varies by stage',
        sections: [
          {
            name: 'Preliminary Examination',
            questions: 200,
            marks: 400,
            timeAllotted: '4 hours',
            negativeMarking: '1/3 for wrong answer'
          },
          {
            name: 'Main Examination',
            questions: 0,
            marks: 1750,
            timeAllotted: '9 papers',
            negativeMarking: 'No negative marking'
          },
          {
            name: 'Interview',
            questions: 0,
            marks: 275,
            timeAllotted: '30-45 minutes',
            negativeMarking: 'No negative marking'
          }
        ]
      },
      fees: {
        general: 100,
        obc: 100,
        sc_st: 0,
        pwd: 0
      }
    }
  },

  {
    examName: 'TNPSC',
    category: 'civil_services',
    conductingBody: 'Tamil Nadu Public Service Commission',
    examDetails: {
      fullName: 'Tamil Nadu Public Service Commission Examination',
      description: 'State level civil services examination for Tamil Nadu government jobs',
      eligibility: {
        ageLimit: '18-30 years (relaxation for reserved categories)',
        educationalQualification: 'Varies by post',
        nationality: 'Indian citizen',
        attempts: 'No limit'
      }
    }
  },

  {
    examName: 'GATE',
    category: 'engineering',
    conductingBody: 'IIT/IISc (Rotating basis)',
    examDetails: {
      fullName: 'Graduate Aptitude Test in Engineering',
      description: 'National level examination for admission to M.Tech/M.E./Ph.D programs and PSU recruitment',
      eligibility: {
        ageLimit: 'No age limit',
        educationalQualification: 'B.Tech/B.E. or equivalent',
        nationality: 'No restriction',
        attempts: 'No limit'
      }
    }
  }
];

async function seedExamResources() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studymate');
    console.log('Connected to MongoDB');

    // Clear existing exam resources
    await ExamResource.deleteMany({});
    console.log('Cleared existing exam resources');

    // Insert exam resources
    await ExamResource.insertMany(examResources);
    console.log(`Inserted ${examResources.length} exam resources`);

    console.log('Exam resources seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding exam resources:', error);
    process.exit(1);
  }
}

// Run the seeding function
if (require.main === module) {
  seedExamResources();
}

module.exports = { seedExamResources, examResources };
