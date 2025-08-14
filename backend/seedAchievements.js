const mongoose = require('mongoose');
const Achievement = require('./models/Achievement');
require('dotenv').config();

const achievements = [
  // Learning Achievements
  {
    name: "First Steps",
    description: "Answer your first MCQ question",
    icon: "🎯",
    category: "learning",
    type: "count",
    criteria: {
      target: 1,
      metric: "mcq_answered",
      timeframe: "all_time"
    },
    points: 5,
    rarity: "common",
    order: 1
  },
  {
    name: "Quiz Novice",
    description: "Answer 10 MCQ questions correctly",
    icon: "📚",
    category: "learning",
    type: "count",
    criteria: {
      target: 10,
      metric: "mcq_correct",
      timeframe: "all_time"
    },
    points: 10,
    rarity: "common",
    order: 2
  },
  {
    name: "Quiz Expert",
    description: "Answer 100 MCQ questions correctly",
    icon: "🧠",
    category: "learning",
    type: "count",
    criteria: {
      target: 100,
      metric: "mcq_correct",
      timeframe: "all_time"
    },
    points: 50,
    rarity: "rare",
    order: 3
  },
  {
    name: "Quiz Master",
    description: "Answer 500 MCQ questions correctly",
    icon: "🏆",
    category: "mastery",
    type: "count",
    criteria: {
      target: 500,
      metric: "mcq_correct",
      timeframe: "all_time"
    },
    points: 100,
    rarity: "epic",
    order: 4
  },
  {
    name: "Perfect Score",
    description: "Get 100% on a quiz with 5+ questions",
    icon: "⭐",
    category: "mastery",
    type: "percentage",
    criteria: {
      target: 100,
      metric: "quiz_perfect",
      timeframe: "all_time"
    },
    points: 25,
    rarity: "rare",
    order: 5
  },

  // Consistency Achievements
  {
    name: "Daily Learner",
    description: "Study for 3 consecutive days",
    icon: "🔥",
    category: "consistency",
    type: "streak",
    criteria: {
      target: 3,
      metric: "study_streak",
      timeframe: "daily"
    },
    points: 15,
    rarity: "common",
    order: 6
  },
  {
    name: "Week Warrior",
    description: "Study for 7 consecutive days",
    icon: "⚡",
    category: "consistency",
    type: "streak",
    criteria: {
      target: 7,
      metric: "study_streak",
      timeframe: "daily"
    },
    points: 30,
    rarity: "rare",
    order: 7
  },
  {
    name: "Study Streak Legend",
    description: "Study for 30 consecutive days",
    icon: "🌟",
    category: "consistency",
    type: "streak",
    criteria: {
      target: 30,
      metric: "study_streak",
      timeframe: "daily"
    },
    points: 100,
    rarity: "legendary",
    order: 8
  },

  // Task Achievements
  {
    name: "Task Starter",
    description: "Complete your first task",
    icon: "✅",
    category: "learning",
    type: "count",
    criteria: {
      target: 1,
      metric: "tasks_completed",
      timeframe: "all_time"
    },
    points: 5,
    rarity: "common",
    order: 9
  },
  {
    name: "Task Master",
    description: "Complete 50 tasks",
    icon: "📋",
    category: "learning",
    type: "count",
    criteria: {
      target: 50,
      metric: "tasks_completed",
      timeframe: "all_time"
    },
    points: 40,
    rarity: "rare",
    order: 10
  },
  {
    name: "Productive Week",
    description: "Complete 10 tasks in one week",
    icon: "💪",
    category: "consistency",
    type: "count",
    criteria: {
      target: 10,
      metric: "tasks_completed",
      timeframe: "weekly"
    },
    points: 25,
    rarity: "rare",
    order: 11
  },

  // Social Achievements
  {
    name: "Helper",
    description: "Help 5 fellow students",
    icon: "🤝",
    category: "social",
    type: "count",
    criteria: {
      target: 5,
      metric: "help_provided",
      timeframe: "all_time"
    },
    points: 20,
    rarity: "common",
    order: 12
  },
  {
    name: "Community Star",
    description: "Create 10 discussion posts",
    icon: "💬",
    category: "social",
    type: "count",
    criteria: {
      target: 10,
      metric: "posts_created",
      timeframe: "all_time"
    },
    points: 30,
    rarity: "rare",
    order: 13
  },
  {
    name: "Popular",
    description: "Receive 50 likes on your posts",
    icon: "❤️",
    category: "social",
    type: "count",
    criteria: {
      target: 50,
      metric: "likes_received",
      timeframe: "all_time"
    },
    points: 35,
    rarity: "rare",
    order: 14
  },

  // Special Achievements
  {
    name: "Early Bird",
    description: "Study before 8 AM",
    icon: "🌅",
    category: "special",
    type: "milestone",
    criteria: {
      target: 1,
      metric: "early_study",
      timeframe: "all_time"
    },
    points: 15,
    rarity: "common",
    order: 15
  },
  {
    name: "Night Owl",
    description: "Study after 10 PM",
    icon: "🦉",
    category: "special",
    type: "milestone",
    criteria: {
      target: 1,
      metric: "late_study",
      timeframe: "all_time"
    },
    points: 15,
    rarity: "common",
    order: 16
  },
  {
    name: "Speed Demon",
    description: "Complete a quiz in under 30 seconds",
    icon: "⚡",
    category: "special",
    type: "milestone",
    criteria: {
      target: 1,
      metric: "fast_quiz",
      timeframe: "all_time"
    },
    points: 20,
    rarity: "rare",
    order: 17
  },
  {
    name: "Knowledge Seeker",
    description: "Upload 10 study materials",
    icon: "📖",
    category: "learning",
    type: "count",
    criteria: {
      target: 10,
      metric: "files_uploaded",
      timeframe: "all_time"
    },
    points: 25,
    rarity: "common",
    order: 18
  },
  {
    name: "Curious Mind",
    description: "Ask 25 questions",
    icon: "❓",
    category: "learning",
    type: "count",
    criteria: {
      target: 25,
      metric: "questions_asked",
      timeframe: "all_time"
    },
    points: 30,
    rarity: "rare",
    order: 19
  },
  {
    name: "StudyMate Champion",
    description: "Reach 1000 total points",
    icon: "👑",
    category: "mastery",
    type: "milestone",
    criteria: {
      target: 1000,
      metric: "total_points",
      timeframe: "all_time"
    },
    points: 100,
    rarity: "legendary",
    order: 20
  }
];

async function seedAchievements() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studymate');
    console.log('Connected to MongoDB');

    // Clear existing achievements
    await Achievement.deleteMany({});
    console.log('Cleared existing achievements');

    // Insert achievements
    await Achievement.insertMany(achievements);
    console.log(`Inserted ${achievements.length} achievements`);

    console.log('Achievement seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding achievements:', error);
    process.exit(1);
  }
}

// Run the seeding function
if (require.main === module) {
  seedAchievements();
}

module.exports = { seedAchievements, achievements };
