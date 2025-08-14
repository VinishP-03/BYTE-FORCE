const mongoose = require('mongoose');
const MCQ = require('./models/MCQ');
require('dotenv').config();

const sampleMCQs = [
  // Mathematics
  {
    question: "What is the derivative of x²?",
    options: ["2x", "x", "2", "x²"],
    correctAnswer: 0,
    topic: "Calculus",
    subject: "Mathematics",
    difficulty: "easy",
    explanation: "The derivative of x² is 2x using the power rule.",
    tags: ["calculus", "derivatives", "power rule"],
    isFrequentlyAsked: true
  },
  {
    question: "What is the integral of 2x?",
    options: ["x²", "x² + C", "2", "2x + C"],
    correctAnswer: 1,
    topic: "Calculus",
    subject: "Mathematics",
    difficulty: "easy",
    explanation: "The integral of 2x is x² + C, where C is the constant of integration.",
    tags: ["calculus", "integrals"],
    isFrequentlyAsked: true
  },
  {
    question: "What is the quadratic formula?",
    options: [
      "x = (-b ± √(b² - 4ac)) / 2a",
      "x = (-b ± √(b² + 4ac)) / 2a",
      "x = (b ± √(b² - 4ac)) / 2a",
      "x = (-b ± √(b² - 4ac)) / a"
    ],
    correctAnswer: 0,
    topic: "Algebra",
    subject: "Mathematics",
    difficulty: "medium",
    explanation: "The quadratic formula is used to solve equations of the form ax² + bx + c = 0.",
    tags: ["algebra", "quadratic", "formula"],
    isFrequentlyAsked: true
  },

  // Physics
  {
    question: "What is Newton's second law of motion?",
    options: ["F = ma", "F = mv", "F = ma²", "F = m/a"],
    correctAnswer: 0,
    topic: "Mechanics",
    subject: "Physics",
    difficulty: "easy",
    explanation: "Newton's second law states that Force equals mass times acceleration.",
    tags: ["newton", "force", "acceleration"],
    isFrequentlyAsked: true
  },
  {
    question: "What is the speed of light in vacuum?",
    options: ["3 × 10⁸ m/s", "3 × 10⁶ m/s", "3 × 10¹⁰ m/s", "3 × 10⁷ m/s"],
    correctAnswer: 0,
    topic: "Optics",
    subject: "Physics",
    difficulty: "easy",
    explanation: "The speed of light in vacuum is approximately 3 × 10⁸ meters per second.",
    tags: ["light", "speed", "optics"],
    isFrequentlyAsked: true
  },
  {
    question: "What is the unit of electric current?",
    options: ["Volt", "Ampere", "Ohm", "Watt"],
    correctAnswer: 1,
    topic: "Electricity",
    subject: "Physics",
    difficulty: "easy",
    explanation: "The unit of electric current is Ampere (A).",
    tags: ["electricity", "current", "units"],
    isFrequentlyAsked: true
  },

  // Chemistry
  {
    question: "What is the chemical symbol for gold?",
    options: ["Go", "Gd", "Au", "Ag"],
    correctAnswer: 2,
    topic: "Periodic Table",
    subject: "Chemistry",
    difficulty: "easy",
    explanation: "The chemical symbol for gold is Au, from the Latin word 'aurum'.",
    tags: ["periodic table", "elements", "gold"],
    isFrequentlyAsked: true
  },
  {
    question: "What is Avogadro's number?",
    options: ["6.022 × 10²³", "6.022 × 10²²", "6.022 × 10²⁴", "6.022 × 10²¹"],
    correctAnswer: 0,
    topic: "Atomic Theory",
    subject: "Chemistry",
    difficulty: "medium",
    explanation: "Avogadro's number is 6.022 × 10²³, representing the number of particles in one mole.",
    tags: ["avogadro", "mole", "atomic theory"],
    isFrequentlyAsked: true
  },
  {
    question: "What is the pH of pure water at 25°C?",
    options: ["6", "7", "8", "9"],
    correctAnswer: 1,
    topic: "Acids and Bases",
    subject: "Chemistry",
    difficulty: "easy",
    explanation: "Pure water has a pH of 7, which is neutral.",
    tags: ["pH", "acids", "bases", "water"],
    isFrequentlyAsked: true
  },

  // Biology
  {
    question: "What is the powerhouse of the cell?",
    options: ["Nucleus", "Mitochondria", "Ribosome", "Endoplasmic Reticulum"],
    correctAnswer: 1,
    topic: "Cell Biology",
    subject: "Biology",
    difficulty: "easy",
    explanation: "Mitochondria are called the powerhouse of the cell because they produce ATP.",
    tags: ["cell", "mitochondria", "ATP"],
    isFrequentlyAsked: true
  },
  {
    question: "What is the process by which plants make their own food?",
    options: ["Respiration", "Photosynthesis", "Digestion", "Fermentation"],
    correctAnswer: 1,
    topic: "Plant Biology",
    subject: "Biology",
    difficulty: "easy",
    explanation: "Photosynthesis is the process by which plants convert light energy into chemical energy.",
    tags: ["photosynthesis", "plants", "energy"],
    isFrequentlyAsked: true
  },
  {
    question: "How many chromosomes do humans have?",
    options: ["44", "46", "48", "50"],
    correctAnswer: 1,
    topic: "Genetics",
    subject: "Biology",
    difficulty: "easy",
    explanation: "Humans have 46 chromosomes arranged in 23 pairs.",
    tags: ["chromosomes", "genetics", "human"],
    isFrequentlyAsked: true
  },

  // Computer Science
  {
    question: "What does HTML stand for?",
    options: [
      "HyperText Markup Language",
      "High Tech Modern Language",
      "Home Tool Markup Language",
      "Hyperlink and Text Markup Language"
    ],
    correctAnswer: 0,
    topic: "Web Development",
    subject: "Computer Science",
    difficulty: "easy",
    explanation: "HTML stands for HyperText Markup Language, used for creating web pages.",
    tags: ["HTML", "web development", "markup"],
    isFrequentlyAsked: true
  },
  {
    question: "What is the time complexity of binary search?",
    options: ["O(n)", "O(log n)", "O(n²)", "O(1)"],
    correctAnswer: 1,
    topic: "Algorithms",
    subject: "Computer Science",
    difficulty: "medium",
    explanation: "Binary search has O(log n) time complexity as it divides the search space in half each time.",
    tags: ["algorithms", "binary search", "complexity"],
    isFrequentlyAsked: true
  },
  {
    question: "What does SQL stand for?",
    options: [
      "Structured Query Language",
      "Simple Query Language",
      "Standard Query Language",
      "Sequential Query Language"
    ],
    correctAnswer: 0,
    topic: "Databases",
    subject: "Computer Science",
    difficulty: "easy",
    explanation: "SQL stands for Structured Query Language, used for managing databases.",
    tags: ["SQL", "databases", "query"],
    isFrequentlyAsked: true
  }
];

async function seedMCQs() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studymate');
    console.log('Connected to MongoDB');

    // Clear existing MCQs
    await MCQ.deleteMany({});
    console.log('Cleared existing MCQs');

    // Insert sample MCQs
    await MCQ.insertMany(sampleMCQs);
    console.log(`Inserted ${sampleMCQs.length} sample MCQs`);

    console.log('MCQ seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding MCQs:', error);
    process.exit(1);
  }
}

// Run the seeding function
if (require.main === module) {
  seedMCQs();
}

module.exports = { seedMCQs, sampleMCQs };
