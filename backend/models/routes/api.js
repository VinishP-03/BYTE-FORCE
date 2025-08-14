const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const { google } = require('googleapis');
const nodemailer = require('nodemailer');
const Task = require('../models/Tasks');
const User = require('../models/User');
const MCQ = require('../models/MCQ');
const MCQAttempt = require('../models/MCQAttempt');
const Achievement = require('../models/Achievement');
const UserAchievement = require('../models/UserAchievement');
const UserStats = require('../models/UserStats');
const Post = require('../models/Post');
const StudyGroup = require('../models/StudyGroup');
const UserProfile = require('../models/UserProfile');
const { ChatSession, QuestionBank, AIResponseTemplate, VoiceInteraction } = require('../models/ChatBot');
const PDFAnalysis = require('../models/PDFAnalysis');
const ExamResource = require('../models/ExamResources');
const { PDFQASession, SmartMCQ, SmartTodo, StudentConnection, ContactRating } = require('../models/SmartFeatures');

const upload = multer({ dest: 'backend/uploads/' });

// === PDF Upload → Python ML Service ===
router.post('/upload', upload.single('pdf'), async (req, res) => {
  try {
    const formData = new FormData();
    formData.append('pdf', fs.createReadStream(req.file.path));

    const response = await axios.post('http://localhost:5000/upload_pdf', formData, {
      headers: formData.getHeaders()
    });

    res.json(response.data);
  } catch (err) {
    console.error("❌ Error uploading PDF:", err.message);
    res.status(500).json({ error: 'Failed to process PDF' });
  }
});

// === Ask Question → Python ML Service ===
router.post('/ask', async (req, res) => {
  try {
    const { question } = req.body;
    const response = await axios.post('http://localhost:5000/ask', { question });
    res.json(response.data);
  } catch (err) {
    console.error("❌ Error asking question:", err.message);
    res.status(500).json({ error: 'Failed to get answer' });
  }
});

// === Generate MCQ from Topic → Enhanced with Database ===
router.post('/generate_mcq', async (req, res) => {
  try {
    const { topic, difficulty = 'medium', count = 5 } = req.body;

    // First, try to get frequently asked questions from database
    const dbMCQs = await MCQ.find({
      $or: [
        { topic: new RegExp(topic, 'i') },
        { subject: new RegExp(topic, 'i') },
        { tags: { $in: [new RegExp(topic, 'i')] } }
      ],
      difficulty: difficulty
    }).limit(count);

    let mcqs = [];

    if (dbMCQs.length >= count) {
      // Use database MCQs if we have enough
      mcqs = dbMCQs.map(mcq => ({
        id: mcq._id,
        question: mcq.question,
        options: mcq.options,
        correct: mcq.correctAnswer,
        explanation: mcq.explanation,
        difficulty: mcq.difficulty,
        source: 'database'
      }));
    } else {
      // Supplement with AI-generated MCQs
      try {
        const response = await axios.post('http://localhost:5000/generate_mcq', {
          topic,
          count: count - dbMCQs.length
        });

        const aiMCQs = parseMCQResponse(response.data.mcqs);

        // Combine database and AI MCQs
        mcqs = [
          ...dbMCQs.map(mcq => ({
            id: mcq._id,
            question: mcq.question,
            options: mcq.options,
            correct: mcq.correctAnswer,
            explanation: mcq.explanation,
            difficulty: mcq.difficulty,
            source: 'database'
          })),
          ...aiMCQs.map((mcq, index) => ({
            id: `ai_${Date.now()}_${index}`,
            question: mcq.question,
            options: mcq.options,
            correct: mcq.correct,
            difficulty: difficulty,
            source: 'ai'
          }))
        ];
      } catch (aiError) {
        console.error("❌ AI MCQ generation failed:", aiError.message);
        // Fall back to database MCQs only
        mcqs = dbMCQs.map(mcq => ({
          id: mcq._id,
          question: mcq.question,
          options: mcq.options,
          correct: mcq.correctAnswer,
          explanation: mcq.explanation,
          difficulty: mcq.difficulty,
          source: 'database'
        }));
      }
    }

    res.json({ mcqs, count: mcqs.length });
  } catch (err) {
    console.error("❌ Error generating MCQ:", err.message);
    res.status(500).json({ error: 'Failed to generate MCQ' });
  }
});

// Helper function to parse AI MCQ response
function parseMCQResponse(mcqText) {
  const questions = [];
  const lines = mcqText.split('\n').filter(line => line.trim());

  let currentQuestion = null;

  for (const line of lines) {
    if (line.match(/^\d+\./)) {
      if (currentQuestion && currentQuestion.options.length === 4) {
        questions.push(currentQuestion);
      }
      currentQuestion = {
        question: line.replace(/^\d+\./, '').trim(),
        options: [],
        correct: 0
      };
    } else if (line.match(/^[A-D]\)/)) {
      if (currentQuestion) {
        currentQuestion.options.push(line.replace(/^[A-D]\)/, '').trim());
        // Assume first option is correct for now (AI should specify)
        if (line.startsWith('A)')) {
          currentQuestion.correct = 0;
        }
      }
    }
  }

  if (currentQuestion && currentQuestion.options.length === 4) {
    questions.push(currentQuestion);
  }

  return questions.slice(0, 5);
}

// === Submit MCQ Answers ===
router.post('/mcq/submit', async (req, res) => {
  try {
    const { answers, topic, timeSpent } = req.body;
    const auth = req.headers.authorization;

    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const user = await User.findById(payload.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    let totalScore = 0;
    let totalPoints = 0;
    const results = [];

    for (const answer of answers) {
      const { mcqId, selectedAnswer, isCorrect } = answer;

      // Update MCQ statistics if it's from database
      if (mcqId && !mcqId.startsWith('ai_')) {
        const mcq = await MCQ.findById(mcqId);
        if (mcq) {
          mcq.timesAnswered += 1;
          if (isCorrect) {
            mcq.timesCorrect += 1;
          }
          await mcq.save();

          // Record attempt
          await MCQAttempt.create({
            user: user._id,
            mcq: mcq._id,
            selectedAnswer,
            isCorrect,
            timeSpent: timeSpent || 0,
            topic: mcq.topic,
            subject: mcq.subject,
            difficulty: mcq.difficulty,
            pointsEarned: isCorrect ? 2 : 0
          });
        }
      }

      if (isCorrect) {
        totalScore += 1;
        totalPoints += 2; // 2 points per correct answer
      }

      results.push({
        mcqId,
        selectedAnswer,
        isCorrect,
        pointsEarned: isCorrect ? 2 : 0
      });
    }

    // Update user points
    user.points = (user.points || 0) + totalPoints;
    await user.save();

    res.json({
      score: totalScore,
      totalQuestions: answers.length,
      pointsEarned: totalPoints,
      results
    });
  } catch (err) {
    console.error("❌ Error submitting MCQ:", err.message);
    res.status(500).json({ error: 'Failed to submit MCQ answers' });
  }
});

// === Get MCQ Statistics ===
router.get('/mcq/stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const stats = await MCQAttempt.aggregate([
      { $match: { user: mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          totalAttempts: { $sum: 1 },
          correctAnswers: { $sum: { $cond: ['$isCorrect', 1, 0] } },
          totalPoints: { $sum: '$pointsEarned' },
          averageTime: { $avg: '$timeSpent' },
          topicStats: {
            $push: {
              topic: '$topic',
              isCorrect: '$isCorrect',
              difficulty: '$difficulty'
            }
          }
        }
      }
    ]);

    const topicPerformance = await MCQAttempt.aggregate([
      { $match: { user: mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$topic',
          totalAttempts: { $sum: 1 },
          correctAnswers: { $sum: { $cond: ['$isCorrect', 1, 0] } },
          averageTime: { $avg: '$timeSpent' }
        }
      },
      {
        $project: {
          topic: '$_id',
          totalAttempts: 1,
          correctAnswers: 1,
          successRate: {
            $multiply: [
              { $divide: ['$correctAnswers', '$totalAttempts'] },
              100
            ]
          },
          averageTime: 1
        }
      }
    ]);

    res.json({
      overall: stats[0] || {
        totalAttempts: 0,
        correctAnswers: 0,
        totalPoints: 0,
        averageTime: 0
      },
      byTopic: topicPerformance
    });
  } catch (err) {
    console.error("❌ Error fetching MCQ stats:", err.message);
    res.status(500).json({ error: 'Failed to fetch MCQ statistics' });
  }
});

// === Enhanced Tasks ===
router.get('/tasks/:userId', async (req, res) => {
  try {
    const { filter = 'all', sortBy = 'due', sortOrder = 'asc' } = req.query;

    // Build query
    const query = { user: req.params.userId };

    switch (filter) {
      case 'pending':
        query.completed = false;
        break;
      case 'completed':
        query.completed = true;
        break;
      case 'overdue':
        query.completed = false;
        query.due = { $lt: new Date() };
        break;
      case 'today':
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        query.due = { $gte: today, $lt: tomorrow };
        break;
      case 'week':
        const weekStart = new Date();
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 7);
        query.due = { $gte: weekStart, $lt: weekEnd };
        break;
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const tasks = await Task.find(query)
      .sort(sort)
      .populate('user', 'name email');

    res.json(tasks);
  } catch (err) {
    console.error("❌ Error fetching tasks:", err.message);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

router.post('/tasks', async (req, res) => {
  try {
    const {
      title,
      description,
      due,
      priority = 'medium',
      category = 'study',
      subject,
      estimatedTime,
      tags,
      subtasks,
      isRecurring,
      recurringPattern
    } = req.body;

    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const task = new Task({
      user: payload.id,
      title,
      description,
      due: new Date(due),
      priority,
      category,
      subject,
      estimatedTime,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      subtasks: subtasks || [],
      isRecurring: isRecurring || false,
      recurringPattern: recurringPattern || null
    });

    await task.save();

    // Update user stats
    await updateUserStatsHelper(payload.id, 'tasks_created', 1);

    res.json(task);
  } catch (err) {
    console.error("❌ Error creating task:", err.message);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

router.put('/tasks/:id/complete', async (req, res) => {
  try {
    const { completed } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (completed && !task.completed) {
      // Mark as completed and calculate points
      await task.markCompleted();

      // Update user points
      const user = await User.findById(task.user);
      if (user) {
        user.points = (user.points || 0) + task.pointsEarned;
        await user.save();
      }

      // Update user stats
      await updateUserStatsHelper(task.user, 'task_completed', 1);

    } else if (!completed && task.completed) {
      // Mark as incomplete
      task.completed = false;
      task.completedAt = null;

      // Remove points from user
      const user = await User.findById(task.user);
      if (user && task.pointsEarned) {
        user.points = Math.max(0, (user.points || 0) - task.pointsEarned);
        await user.save();
      }

      task.pointsEarned = 0;
      await task.save();
    }

    res.json(task);
  } catch (err) {
    console.error("❌ Error updating task:", err.message);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

router.delete('/tasks/:id', async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    console.error("❌ Error deleting task:", err.message);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

router.post('/tasks/check-overdue', async (req, res) => {
  try {
    const users = await User.find();
    const now = new Date();

    for (let user of users) {
      const overdueTasks = await Task.find({
        user: user._id,
        completed: false,
        due: { $lt: now }
      });

      if (overdueTasks.length > 0) {
        user.missedDays = (user.missedDays || 0) + 1;
        user.points = Math.max(0, (user.points || 0) - user.missedDays);
        await user.save();

        // Send notification email
        if (process.env.SMTP_HOST) {
          await sendTaskReminderEmail(user, overdueTasks);
        }
      }
    }

    res.json({ ok: true });
  } catch (err) {
    console.error("❌ Error checking overdue tasks:", err.message);
    res.status(500).json({ error: 'Failed to check overdue tasks' });
  }
});

// Helper function to send task reminder emails
async function sendTaskReminderEmail(user, overdueTasks) {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    const taskList = overdueTasks.map(task => `• ${task.title} (Due: ${task.due.toLocaleDateString()})`).join('\n');

    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: user.email,
      subject: 'StudyMate - Overdue Tasks Reminder',
      html: `
        <h2>Overdue Tasks Reminder</h2>
        <p>Hi ${user.name},</p>
        <p>You have ${overdueTasks.length} overdue task(s):</p>
        <pre>${taskList}</pre>
        <p>Complete them soon to avoid losing more points!</p>
        <p>Current points: ${user.points}</p>
        <p>Best regards,<br>StudyMate Team</p>
      `
    });
  } catch (error) {
    console.error('Failed to send task reminder email:', error);
  }
}

// === YouTube Video Search ===
router.post('/search-videos', async (req, res) => {
  try {
    const { topic } = req.body;
    const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;

    if (!YOUTUBE_API_KEY) {
      // Return mock data if no API key is configured
      const mockVideos = [
        {
          id: 'dQw4w9WgXcQ',
          title: `Introduction to ${topic}`,
          channel: 'Khan Academy',
          thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
          duration: '15:30',
          url: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
          description: `Learn the basics of ${topic} with this comprehensive introduction.`
        },
        {
          id: 'dQw4w9WgXcQ2',
          title: `Advanced ${topic} Concepts`,
          channel: 'MIT OpenCourseWare',
          thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
          duration: '22:45',
          url: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
          description: `Deep dive into advanced concepts of ${topic}.`
        },
        {
          id: 'dQw4w9WgXcQ3',
          title: `${topic} Practice Problems`,
          channel: 'Professor Leonard',
          thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
          duration: '18:20',
          url: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
          description: `Practice problems and solutions for ${topic}.`
        }
      ];
      return res.json({ videos: mockVideos });
    }

    const youtube = google.youtube({
      version: 'v3',
      auth: YOUTUBE_API_KEY
    });

    const searchResponse = await youtube.search.list({
      part: 'snippet',
      q: `${topic} education tutorial`,
      type: 'video',
      maxResults: 10,
      order: 'relevance',
      videoDuration: 'medium',
      videoDefinition: 'high'
    });

    const videos = searchResponse.data.items.map(item => ({
      id: item.id.videoId,
      title: item.snippet.title,
      channel: item.snippet.channelTitle,
      thumbnail: item.snippet.thumbnails.medium.url,
      url: `https://youtube.com/watch?v=${item.id.videoId}`,
      description: item.snippet.description,
      publishedAt: item.snippet.publishedAt
    }));

    res.json({ videos });
  } catch (err) {
    console.error("❌ Error searching videos:", err.message);
    res.status(500).json({ error: 'Failed to search videos' });
  }
});

// === User Points Update ===
router.post('/user/points', async (req, res) => {
  try {
    const { points } = req.body;
    const auth = req.headers.authorization;

    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const user = await User.findById(payload.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.points = (user.points || 0) + points;
    await user.save();

    res.json({ points: user.points });
  } catch (err) {
    console.error("❌ Error updating points:", err.message);
    res.status(500).json({ error: 'Failed to update points' });
  }
});

// === Community Posts ===
router.post('/community/post', async (req, res) => {
  try {
    const { content, type = 'discussion' } = req.body;
    const auth = req.headers.authorization;

    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const user = await User.findById(payload.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // In a real app, you'd save this to a Posts collection
    const post = {
      id: Date.now().toString(),
      user: user.name,
      content,
      type,
      createdAt: new Date(),
      likes: 0,
      comments: []
    };

    res.json({ post });
  } catch (err) {
    console.error("❌ Error creating post:", err.message);
    res.status(500).json({ error: 'Failed to create post' });
  }
});

// === Rate website ===
router.post('/rate', async (req, res) => {
  try {
    const { rating, feedback, user, email } = req.body;

    // Send feedback email to admin
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      const emailContent = `
        <h2>New StudyMate Rating</h2>
        <p><strong>Rating:</strong> ${rating}/5 stars</p>
        <p><strong>User:</strong> ${user}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Feedback:</strong></p>
        <p>${feedback || 'No additional feedback provided.'}</p>
        <p><strong>Submitted at:</strong> ${new Date().toLocaleString()}</p>
      `;

      await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: 'vinishp0347@gmail.com',
        subject: `StudyMate Rating: ${rating}/5 stars`,
        html: emailContent
      });
    }

    res.json({ ok: true, message: 'Rating submitted successfully' });
  } catch (err) {
    console.error("❌ Error submitting rating:", err.message);
    res.status(500).json({ error: 'Failed to submit rating' });
  }
});

// === Leaderboard ===
router.get('/leaderboard', async (req, res) => {
  try {
    const { period = 'all' } = req.query;

    // Get top users by points
    const users = await User.find({ verified: true })
      .select('name email points')
      .sort({ points: -1 })
      .limit(10);

    const leaderboard = users.map((user, index) => ({
      rank: index + 1,
      name: user.name,
      points: user.points || 0,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=667eea&color=fff`
    }));

    res.json({ leaderboard });
  } catch (err) {
    console.error("❌ Error fetching leaderboard:", err.message);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// === Notification System ===
router.post('/notifications/send', async (req, res) => {
  try {
    const { userId, type, message } = req.body;

    // In a real app, you'd save notifications to database
    // For now, we'll just send email notifications for important events

    if (type === 'task_reminder' && process.env.SMTP_HOST) {
      const user = await User.findById(userId);
      if (user && user.email) {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: process.env.SMTP_PORT,
          secure: false,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });

        await transporter.sendMail({
          from: process.env.SMTP_FROM,
          to: user.email,
          subject: 'StudyMate - Task Reminder',
          html: `
            <h2>Task Reminder</h2>
            <p>Hi ${user.name},</p>
            <p>${message}</p>
            <p>Don't forget to complete your tasks to earn points!</p>
            <p>Best regards,<br>StudyMate Team</p>
          `
        });
      }
    }

    res.json({ ok: true });
  } catch (err) {
    console.error("❌ Error sending notification:", err.message);
    res.status(500).json({ error: 'Failed to send notification' });
  }
});

// === Gamification Routes ===

// Get user achievements
router.get('/achievements/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Get all achievements
    const allAchievements = await Achievement.find({ isActive: true }).sort({ order: 1 });

    // Get user's achievement progress
    const userAchievements = await UserAchievement.find({ user: userId }).populate('achievement');

    // Get user stats for progress calculation
    const userStats = await UserStats.findOne({ user: userId }) || {};

    const achievementsWithProgress = allAchievements.map(achievement => {
      const userAchievement = userAchievements.find(ua =>
        ua.achievement._id.toString() === achievement._id.toString()
      );

      let progress = 0;
      let isCompleted = false;

      if (userAchievement) {
        progress = userAchievement.progress;
        isCompleted = userAchievement.isCompleted;
      } else {
        // Calculate current progress based on user stats
        progress = calculateAchievementProgress(achievement, userStats);
      }

      return {
        _id: achievement._id,
        name: achievement.name,
        description: achievement.description,
        icon: achievement.icon,
        category: achievement.category,
        points: achievement.points,
        rarity: achievement.rarity,
        target: achievement.criteria.target,
        progress: Math.min(progress, achievement.criteria.target),
        isCompleted,
        percentage: Math.min((progress / achievement.criteria.target) * 100, 100)
      };
    });

    res.json({ achievements: achievementsWithProgress });
  } catch (err) {
    console.error("❌ Error fetching achievements:", err.message);
    res.status(500).json({ error: 'Failed to fetch achievements' });
  }
});

// Get user statistics
router.get('/stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    let userStats = await UserStats.findOne({ user: userId });

    if (!userStats) {
      // Create initial stats for new user
      userStats = await UserStats.create({ user: userId });
    }

    // Check and reset period stats if needed
    await userStats.checkAndResetPeriodStats();

    res.json({ stats: userStats });
  } catch (err) {
    console.error("❌ Error fetching user stats:", err.message);
    res.status(500).json({ error: 'Failed to fetch user statistics' });
  }
});

// Update user statistics (internal use)
router.post('/stats/update', async (req, res) => {
  try {
    const { userId, metric, value, subject } = req.body;

    let userStats = await UserStats.findOne({ user: userId });

    if (!userStats) {
      userStats = await UserStats.create({ user: userId });
    }

    // Update the specific metric
    switch (metric) {
      case 'mcq_answered':
        userStats.totalMCQsAnswered += value;
        userStats.weeklyStats.mcqsAnswered += value;
        userStats.monthlyStats.mcqsAnswered += value;
        break;
      case 'mcq_correct':
        userStats.totalMCQsCorrect += value;
        break;
      case 'task_completed':
        userStats.totalTasksCompleted += value;
        userStats.weeklyStats.tasksCompleted += value;
        userStats.monthlyStats.tasksCompleted += value;
        break;
      case 'file_uploaded':
        userStats.totalFilesUploaded += value;
        break;
      case 'question_asked':
        userStats.totalQuestionsAsked += value;
        break;
      case 'study_time':
        userStats.totalStudyTime += value;
        userStats.weeklyStats.studyTime += value;
        userStats.monthlyStats.studyTime += value;
        break;
      case 'login_streak':
        userStats.currentLoginStreak = value;
        userStats.longestLoginStreak = Math.max(userStats.longestLoginStreak, value);
        userStats.lastLoginDate = new Date();
        break;
      case 'study_streak':
        userStats.currentStudyStreak = value;
        userStats.longestStudyStreak = Math.max(userStats.longestStudyStreak, value);
        userStats.lastStudyDate = new Date();
        break;
    }

    // Update subject-specific stats if provided
    if (subject && (metric === 'mcq_answered' || metric === 'mcq_correct')) {
      await userStats.updateSubjectStats(subject,
        metric === 'mcq_answered' ? value : 0,
        metric === 'mcq_correct' ? value : 0,
        0
      );
    }

    await userStats.save();

    // Check for new achievements
    await checkAndAwardAchievements(userId, userStats);

    res.json({ ok: true });
  } catch (err) {
    console.error("❌ Error updating user stats:", err.message);
    res.status(500).json({ error: 'Failed to update user statistics' });
  }
});

// Helper function to calculate achievement progress
function calculateAchievementProgress(achievement, userStats) {
  const metric = achievement.criteria.metric;

  switch (metric) {
    case 'mcq_answered':
      return userStats.totalMCQsAnswered || 0;
    case 'mcq_correct':
      return userStats.totalMCQsCorrect || 0;
    case 'tasks_completed':
      return userStats.totalTasksCompleted || 0;
    case 'files_uploaded':
      return userStats.totalFilesUploaded || 0;
    case 'questions_asked':
      return userStats.totalQuestionsAsked || 0;
    case 'study_streak':
      return userStats.currentStudyStreak || 0;
    case 'login_streak':
      return userStats.currentLoginStreak || 0;
    case 'posts_created':
      return userStats.totalPostsCreated || 0;
    case 'help_provided':
      return userStats.totalHelpProvided || 0;
    case 'likes_received':
      return userStats.totalLikesReceived || 0;
    default:
      return 0;
  }
}

// Helper function to check and award achievements
async function checkAndAwardAchievements(userId, userStats) {
  try {
    const achievements = await Achievement.find({ isActive: true });
    const user = await User.findById(userId);

    for (const achievement of achievements) {
      const progress = calculateAchievementProgress(achievement, userStats);

      if (progress >= achievement.criteria.target) {
        // Check if user already has this achievement
        const existingAchievement = await UserAchievement.findOne({
          user: userId,
          achievement: achievement._id
        });

        if (!existingAchievement) {
          // Award the achievement
          await UserAchievement.create({
            user: userId,
            achievement: achievement._id,
            progress: achievement.criteria.target,
            isCompleted: true,
            completedAt: new Date(),
            pointsEarned: achievement.points
          });

          // Add points to user
          user.points = (user.points || 0) + achievement.points;
          await user.save();

          console.log(`🏆 Achievement awarded: ${achievement.name} to user ${userId}`);
        }
      } else {
        // Update progress if achievement exists but not completed
        await UserAchievement.findOneAndUpdate(
          { user: userId, achievement: achievement._id },
          { progress },
          { upsert: true }
        );
      }
    }
  } catch (error) {
    console.error('Error checking achievements:', error);
  }
}

// === Community Features ===

// Get posts for community feed
router.get('/community/posts', async (req, res) => {
  try {
    const { type = 'all', school, subject, page = 1, limit = 10 } = req.query;
    const auth = req.headers.authorization;

    let userId = null;
    if (auth) {
      try {
        const token = auth.split(' ')[1];
        const jwt = require('jsonwebtoken');
        const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
        userId = payload.id;
      } catch (error) {
        // Continue without user context
      }
    }

    // Build query
    const query = { isActive: true };
    if (type !== 'all') {
      query.type = type;
    }
    if (school) {
      query.school = school;
    }
    if (subject) {
      query.subject = subject;
    }

    const posts = await Post.find(query)
      .populate('author', 'name email school')
      .populate('comments.author', 'name')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Add user interaction data
    const postsWithUserData = posts.map(post => ({
      ...post.toObject(),
      likeCount: post.likeCount,
      commentCount: post.commentCount,
      isLikedByUser: userId ? post.isLikedBy(userId) : false
    }));

    res.json({ posts: postsWithUserData });
  } catch (err) {
    console.error("❌ Error fetching posts:", err.message);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// Create a new post
router.post('/community/posts', async (req, res) => {
  try {
    const { content, type = 'discussion', subject, tags } = req.body;
    const auth = req.headers.authorization;

    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const user = await User.findById(payload.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const post = await Post.create({
      author: user._id,
      content,
      type,
      subject,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      school: user.school
    });

    await post.populate('author', 'name email school');

    // Update user stats
    await updateUserStatsHelper(user._id, 'posts_created', 1);

    res.json({ post });
  } catch (err) {
    console.error("❌ Error creating post:", err.message);
    res.status(500).json({ error: 'Failed to create post' });
  }
});

// Like/unlike a post
router.post('/community/posts/:postId/like', async (req, res) => {
  try {
    const { postId } = req.params;
    const auth = req.headers.authorization;

    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const isLiked = post.isLikedBy(payload.id);

    if (isLiked) {
      await post.removeLike(payload.id);
    } else {
      await post.addLike(payload.id);
    }

    res.json({
      liked: !isLiked,
      likeCount: post.likeCount
    });
  } catch (err) {
    console.error("❌ Error toggling like:", err.message);
    res.status(500).json({ error: 'Failed to toggle like' });
  }
});

// Add comment to post
router.post('/community/posts/:postId/comments', async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;
    const auth = req.headers.authorization;

    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    await post.addComment(payload.id, content);
    await post.populate('comments.author', 'name');

    res.json({
      comment: post.comments[post.comments.length - 1],
      commentCount: post.commentCount
    });
  } catch (err) {
    console.error("❌ Error adding comment:", err.message);
    res.status(500).json({ error: 'Failed to add comment' });
  }
});

// Get study groups
router.get('/community/study-groups', async (req, res) => {
  try {
    const { school, subject, page = 1, limit = 10 } = req.query;
    const auth = req.headers.authorization;

    let userId = null;
    if (auth) {
      try {
        const token = auth.split(' ')[1];
        const jwt = require('jsonwebtoken');
        const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
        userId = payload.id;
      } catch (error) {
        // Continue without user context
      }
    }

    // Build query
    const query = { isActive: true };
    if (school) {
      query.school = school;
    }
    if (subject) {
      query.subject = subject;
    }

    const studyGroups = await StudyGroup.find(query)
      .populate('creator', 'name')
      .populate('members.user', 'name')
      .sort({ lastActivity: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Add user membership data
    const groupsWithUserData = studyGroups.map(group => ({
      ...group.toObject(),
      memberCount: group.memberCount,
      isMember: userId ? group.isMember(userId) : false,
      userRole: userId ? group.getUserRole(userId) : null
    }));

    res.json({ studyGroups: groupsWithUserData });
  } catch (err) {
    console.error("❌ Error fetching study groups:", err.message);
    res.status(500).json({ error: 'Failed to fetch study groups' });
  }
});

// Create study group
router.post('/community/study-groups', async (req, res) => {
  try {
    const { name, description, subject, maxMembers, isPrivate, tags } = req.body;
    const auth = req.headers.authorization;

    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const user = await User.findById(payload.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const studyGroup = await StudyGroup.create({
      name,
      description,
      subject,
      school: user.school,
      creator: user._id,
      maxMembers: maxMembers || 50,
      isPrivate: isPrivate || false,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      members: [{ user: user._id, role: 'admin' }]
    });

    if (isPrivate) {
      await studyGroup.generateInviteCode();
    }

    await studyGroup.populate('creator', 'name');
    await studyGroup.populate('members.user', 'name');

    res.json({ studyGroup });
  } catch (err) {
    console.error("❌ Error creating study group:", err.message);
    res.status(500).json({ error: 'Failed to create study group' });
  }
});

// Join study group
router.post('/community/study-groups/:groupId/join', async (req, res) => {
  try {
    const { groupId } = req.params;
    const { inviteCode } = req.body;
    const auth = req.headers.authorization;

    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const studyGroup = await StudyGroup.findById(groupId);
    if (!studyGroup) return res.status(404).json({ message: 'Study group not found' });

    // Check if private group requires invite code
    if (studyGroup.isPrivate && studyGroup.inviteCode !== inviteCode) {
      return res.status(403).json({ message: 'Invalid invite code' });
    }

    // Check if already a member
    if (studyGroup.isMember(payload.id)) {
      return res.status(400).json({ message: 'Already a member of this group' });
    }

    // Check if group is full
    if (studyGroup.members.length >= studyGroup.maxMembers) {
      return res.status(400).json({ message: 'Study group is full' });
    }

    await studyGroup.addMember(payload.id);

    res.json({ message: 'Successfully joined study group' });
  } catch (err) {
    console.error("❌ Error joining study group:", err.message);
    res.status(500).json({ error: 'Failed to join study group' });
  }
});

// Helper function to update user stats
async function updateUserStatsHelper(userId, metric, value) {
  try {
    let userStats = await UserStats.findOne({ user: userId });

    if (!userStats) {
      userStats = await UserStats.create({ user: userId });
    }

    switch (metric) {
      case 'posts_created':
        userStats.totalPostsCreated += value;
        break;
      case 'help_provided':
        userStats.totalHelpProvided += value;
        break;
      case 'likes_received':
        userStats.totalLikesReceived += value;
        break;
    }

    await userStats.save();
    await checkAndAwardAchievements(userId, userStats);
  } catch (error) {
    console.error('Error updating user stats:', error);
  }
}

// === User Profile and SWOT Analysis ===
router.get('/profile/:userId', async (req, res) => {
  try {
    const profile = await UserProfile.findOne({ user: req.params.userId });
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }
    res.json(profile);
  } catch (err) {
    console.error("❌ Error fetching profile:", err.message);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.post('/profile/setup', async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const profileData = {
      user: payload.id,
      ...req.body
    };

    const profile = await UserProfile.findOneAndUpdate(
      { user: payload.id },
      profileData,
      { upsert: true, new: true }
    );

    res.json(profile);
  } catch (err) {
    console.error("❌ Error setting up profile:", err.message);
    res.status(500).json({ error: 'Failed to setup profile' });
  }
});

router.put('/profile/swot', async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const profile = await UserProfile.findOneAndUpdate(
      { user: payload.id },
      { swotAnalysis: req.body },
      { new: true }
    );

    res.json(profile);
  } catch (err) {
    console.error("❌ Error updating SWOT analysis:", err.message);
    res.status(500).json({ error: 'Failed to update SWOT analysis' });
  }
});

// === AI Chatbot Routes ===
router.post('/chat/start', async (req, res) => {
  try {
    const { type = 'general' } = req.body;
    const auth = req.headers.authorization;

    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const sessionId = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const chatSession = await ChatSession.create({
      user: payload.id,
      sessionId,
      type
    });

    // Add welcome message
    await chatSession.addMessage('bot', getWelcomeMessage(type));

    res.json({ sessionId, chatSession });
  } catch (err) {
    console.error("❌ Error starting chat:", err.message);
    res.status(500).json({ error: 'Failed to start chat session' });
  }
});

router.post('/chat/:sessionId/message', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { message, messageType = 'text' } = req.body;

    const chatSession = await ChatSession.findOne({ sessionId });
    if (!chatSession) {
      return res.status(404).json({ message: 'Chat session not found' });
    }

    // Add user message
    await chatSession.addMessage('user', message, messageType);

    // Generate AI response
    const aiResponse = await generateAIResponse(message, chatSession);
    await chatSession.addMessage('bot', aiResponse.content, 'text', aiResponse.metadata);

    res.json({ response: aiResponse.content, suggestions: aiResponse.suggestions });
  } catch (err) {
    console.error("❌ Error processing chat message:", err.message);
    res.status(500).json({ error: 'Failed to process message' });
  }
});

router.get('/chat/:sessionId/history', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const chatSession = await ChatSession.findOne({ sessionId });

    if (!chatSession) {
      return res.status(404).json({ message: 'Chat session not found' });
    }

    res.json({ messages: chatSession.messages });
  } catch (err) {
    console.error("❌ Error fetching chat history:", err.message);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

// === Assessment and Interview Questions ===
router.get('/assessment/questions', async (req, res) => {
  try {
    const { category, subcategory, count = 5 } = req.query;

    const filters = { category };
    if (subcategory) filters.subcategory = subcategory;

    const questions = await QuestionBank.getRandomQuestions(filters, parseInt(count));
    res.json({ questions });
  } catch (err) {
    console.error("❌ Error fetching assessment questions:", err.message);
    res.status(500).json({ error: 'Failed to fetch questions' });
  }
});

router.post('/assessment/submit', async (req, res) => {
  try {
    const { answers, sessionType } = req.body;
    const auth = req.headers.authorization;

    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    // Process answers and generate insights
    const insights = await processAssessmentAnswers(answers, sessionType);

    // Update user profile with insights
    await UserProfile.findOneAndUpdate(
      { user: payload.id },
      {
        $push: {
          'aiInteractions': {
            type: 'assessment',
            question: `${sessionType} assessment`,
            response: JSON.stringify(insights),
            timestamp: new Date()
          }
        }
      }
    );

    res.json({ insights });
  } catch (err) {
    console.error("❌ Error submitting assessment:", err.message);
    res.status(500).json({ error: 'Failed to submit assessment' });
  }
});

module.exports = router;

// Helper functions
function getWelcomeMessage(type) {
  const messages = {
    general: "Hello! I'm your AI study assistant. How can I help you today?",
    assessment: "Let's start with a quick assessment to understand your learning needs better.",
    doubt_solving: "I'm here to help clarify your doubts. What topic would you like to discuss?",
    exam_prep: "Ready to prepare for your exams? Which exam are you targeting?",
    study_planning: "Let's create a personalized study plan for you. What are your goals?",
    motivation: "I'm here to keep you motivated! How are you feeling about your studies today?"
  };
  return messages[type] || messages.general;
}

async function generateAIResponse(message, chatSession) {
  // This is a simplified AI response generator
  // In production, you would integrate with OpenAI, Google AI, or similar services

  const responses = {
    greeting: "Hello! I'm excited to help you with your studies today.",
    math: "Mathematics can be challenging, but with the right approach, you can master it. What specific topic are you working on?",
    science: "Science is fascinating! Which subject interests you - Physics, Chemistry, or Biology?",
    exam: "Exam preparation requires a strategic approach. Let me help you create a study plan.",
    motivation: "Remember, every expert was once a beginner. You're making progress with every question you ask!",
    default: "That's an interesting question. Let me help you explore this topic further."
  };

  // Simple keyword matching (replace with actual AI integration)
  let responseKey = 'default';
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) responseKey = 'greeting';
  else if (lowerMessage.includes('math') || lowerMessage.includes('algebra')) responseKey = 'math';
  else if (lowerMessage.includes('science') || lowerMessage.includes('physics')) responseKey = 'science';
  else if (lowerMessage.includes('exam') || lowerMessage.includes('test')) responseKey = 'exam';
  else if (lowerMessage.includes('motivation') || lowerMessage.includes('help')) responseKey = 'motivation';

  return {
    content: responses[responseKey],
    metadata: {
      confidence: 0.8,
      intent: responseKey,
      entities: [],
      suggestions: ['Tell me more', 'Ask another question', 'Get study tips']
    },
    suggestions: ['Tell me more', 'Ask another question', 'Get study tips']
  };
}

async function processAssessmentAnswers(answers, sessionType) {
  // Process assessment answers and generate insights
  const insights = {
    strengths: [],
    weaknesses: [],
    recommendations: [],
    studyPlan: '',
    nextSteps: []
  };

  // Analyze answers based on session type
  if (sessionType === 'swot') {
    insights.strengths = answers.filter(a => a.category === 'strength').map(a => a.value);
    insights.weaknesses = answers.filter(a => a.category === 'weakness').map(a => a.value);
    insights.recommendations = [
      'Focus on leveraging your strengths in challenging areas',
      'Create improvement plans for identified weaknesses',
      'Set specific, measurable goals for growth'
    ];
  }

  return insights;
}

// === PDF Analysis and Mind Mapping ===
router.post('/pdf/upload', upload.single('pdf'), async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const pdfAnalysis = await PDFAnalysis.create({
      user: payload.id,
      fileName: req.file.originalname,
      filePath: req.file.path,
      fileSize: req.file.size
    });

    // Start background processing
    processPDFInBackground(pdfAnalysis._id);

    res.json({
      message: 'PDF uploaded successfully',
      analysisId: pdfAnalysis._id,
      status: 'processing'
    });
  } catch (err) {
    console.error("❌ Error uploading PDF:", err.message);
    res.status(500).json({ error: 'Failed to upload PDF' });
  }
});

router.get('/pdf/:analysisId/status', async (req, res) => {
  try {
    const analysis = await PDFAnalysis.findById(req.params.analysisId);
    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    res.json({
      status: analysis.processingStatus,
      isComplete: analysis.isProcessingComplete
    });
  } catch (err) {
    console.error("❌ Error checking PDF status:", err.message);
    res.status(500).json({ error: 'Failed to check status' });
  }
});

router.get('/pdf/:analysisId/mindmap', async (req, res) => {
  try {
    const analysis = await PDFAnalysis.findById(req.params.analysisId);
    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    if (analysis.processingStatus.mindMapGeneration !== 'completed') {
      return res.status(202).json({ message: 'Mind map still processing' });
    }

    res.json({ mindMap: analysis.mindMap });
  } catch (err) {
    console.error("❌ Error fetching mind map:", err.message);
    res.status(500).json({ error: 'Failed to fetch mind map' });
  }
});

router.get('/pdf/:analysisId/references', async (req, res) => {
  try {
    const analysis = await PDFAnalysis.findById(req.params.analysisId);
    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    res.json({ references: analysis.references });
  } catch (err) {
    console.error("❌ Error fetching references:", err.message);
    res.status(500).json({ error: 'Failed to fetch references' });
  }
});

router.post('/pdf/:analysisId/time', async (req, res) => {
  try {
    const { minutes } = req.body;
    const analysis = await PDFAnalysis.findById(req.params.analysisId);

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    await analysis.addStudyTime(minutes);

    // Update user stats
    await updateUserStatsHelper(analysis.user, 'study_time', minutes);

    res.json({ message: 'Study time recorded' });
  } catch (err) {
    console.error("❌ Error recording study time:", err.message);
    res.status(500).json({ error: 'Failed to record study time' });
  }
});

// === Exam Resources and Government Exam Preparation ===
router.get('/exams/search', async (req, res) => {
  try {
    const { query, category, upcoming } = req.query;

    let exams;
    if (query) {
      exams = await ExamResource.searchExams(query);
    } else if (category) {
      exams = await ExamResource.getExamsByCategory(category);
    } else if (upcoming) {
      exams = await ExamResource.getUpcomingExams(parseInt(upcoming) || 30);
    } else {
      exams = await ExamResource.find({ isActive: true }).limit(20);
    }

    res.json({ exams });
  } catch (err) {
    console.error("❌ Error searching exams:", err.message);
    res.status(500).json({ error: 'Failed to search exams' });
  }
});

router.get('/exams/:examName/details', async (req, res) => {
  try {
    const exam = await ExamResource.findOne({
      examName: req.params.examName,
      isActive: true
    });

    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    res.json({ exam });
  } catch (err) {
    console.error("❌ Error fetching exam details:", err.message);
    res.status(500).json({ error: 'Failed to fetch exam details' });
  }
});

router.get('/exams/:examName/resources', async (req, res) => {
  try {
    const { budget, mode } = req.query;
    const exam = await ExamResource.findOne({
      examName: req.params.examName,
      isActive: true
    });

    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    const resources = exam.getRecommendedResources(
      budget ? parseInt(budget) : null,
      mode
    );

    res.json({ resources });
  } catch (err) {
    console.error("❌ Error fetching exam resources:", err.message);
    res.status(500).json({ error: 'Failed to fetch exam resources' });
  }
});

router.get('/exams/categories', async (req, res) => {
  try {
    const categories = await ExamResource.distinct('category', { isActive: true });
    res.json({ categories });
  } catch (err) {
    console.error("❌ Error fetching exam categories:", err.message);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// === Voice Assistant Routes ===
router.post('/voice/process', upload.single('audio'), async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    if (!req.file) {
      return res.status(400).json({ message: 'No audio file uploaded' });
    }

    // Process voice input (integrate with speech-to-text service)
    const transcription = await processVoiceInput(req.file);

    // Generate AI response
    const response = await generateVoiceResponse(transcription.text);

    // Save interaction
    await VoiceInteraction.create({
      user: payload.id,
      audioFile: {
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size
      },
      transcription,
      response
    });

    res.json({
      transcription: transcription.text,
      response: response.text,
      audioResponse: response.audioFile
    });
  } catch (err) {
    console.error("❌ Error processing voice:", err.message);
    res.status(500).json({ error: 'Failed to process voice input' });
  }
});

// Helper functions for PDF processing
async function processPDFInBackground(analysisId) {
  try {
    const analysis = await PDFAnalysis.findById(analysisId);
    if (!analysis) return;

    // Update status to processing
    await analysis.updateProcessingStatus('textExtraction', 'processing');

    // Extract text from PDF (integrate with PDF processing library)
    const extractedText = await extractTextFromPDF(analysis.filePath);

    analysis.content = {
      extractedText,
      pageCount: 10, // Mock data
      wordCount: extractedText.split(' ').length,
      language: 'English',
      readingTime: Math.ceil(extractedText.split(' ').length / 200) // 200 words per minute
    };

    await analysis.updateProcessingStatus('textExtraction', 'completed');
    await analysis.updateProcessingStatus('mindMapGeneration', 'processing');

    // Generate mind map
    const mindMap = await generateMindMap(extractedText);
    analysis.mindMap = mindMap;

    await analysis.updateProcessingStatus('mindMapGeneration', 'completed');
    await analysis.updateProcessingStatus('questionGeneration', 'processing');

    // Generate questions
    const questions = await generateQuestionsFromText(extractedText);
    analysis.generatedQuestions = questions;

    await analysis.updateProcessingStatus('questionGeneration', 'completed');
    await analysis.updateProcessingStatus('referenceGeneration', 'processing');

    // Generate references
    const references = await generateReferences(extractedText);
    analysis.references = references;

    await analysis.updateProcessingStatus('referenceGeneration', 'completed');
    await analysis.save();

  } catch (error) {
    console.error('Error processing PDF:', error);
    // Update status to failed
    const analysis = await PDFAnalysis.findById(analysisId);
    if (analysis) {
      analysis.processingStatus = {
        textExtraction: 'failed',
        mindMapGeneration: 'failed',
        questionGeneration: 'failed',
        referenceGeneration: 'failed'
      };
      await analysis.save();
    }
  }
}

async function extractTextFromPDF(filePath) {
  // Mock implementation - integrate with actual PDF processing library
  return "This is extracted text from the PDF. It contains information about various topics including mathematics, science, and other educational content.";
}

async function generateMindMap(text) {
  // Mock implementation - integrate with actual mind mapping algorithm
  return {
    centralTopic: "Main Topic",
    nodes: [
      {
        id: "1",
        label: "Introduction",
        level: 1,
        parentId: null,
        position: { x: 0, y: 0 },
        color: "#3498db",
        size: "large"
      },
      {
        id: "2",
        label: "Key Concepts",
        level: 1,
        parentId: null,
        position: { x: 200, y: 0 },
        color: "#e74c3c",
        size: "large"
      }
    ],
    relationships: [
      {
        from: "1",
        to: "2",
        type: "related",
        label: "leads to"
      }
    ],
    metadata: {
      totalNodes: 2,
      maxDepth: 1,
      createdAt: new Date()
    }
  };
}

async function generateQuestionsFromText(text) {
  // Mock implementation - integrate with actual question generation
  return [
    {
      question: "What is the main topic discussed in this document?",
      type: "multiple_choice",
      options: ["Option A", "Option B", "Option C", "Option D"],
      correctAnswer: "Option A",
      explanation: "This is the correct answer because...",
      difficulty: "medium",
      topic: "General",
      pageReference: 1
    }
  ];
}

async function generateReferences(text) {
  // Mock implementation - integrate with actual reference generation
  return {
    relatedBooks: [
      {
        title: "Advanced Mathematics",
        author: "John Doe",
        isbn: "978-0123456789",
        relevanceScore: 0.9
      }
    ],
    onlineResources: [
      {
        title: "Khan Academy Mathematics",
        url: "https://khanacademy.org/math",
        type: "course",
        description: "Comprehensive mathematics course",
        relevanceScore: 0.8
      }
    ],
    examResources: [
      {
        examName: "JEE Main",
        resourceType: "practice",
        url: "https://example.com/jee-practice",
        description: "JEE Main practice questions"
      }
    ]
  };
}

async function processVoiceInput(audioFile) {
  // Mock implementation - integrate with speech-to-text service
  return {
    text: "Hello, can you help me with mathematics?",
    confidence: 0.95,
    language: "en-US"
  };
}

async function generateVoiceResponse(text) {
  // Mock implementation - integrate with text-to-speech service
  return {
    text: "Of course! I'd be happy to help you with mathematics. What specific topic would you like to work on?",
    audioFile: {
      filename: "response.mp3",
      path: "/audio/response.mp3"
    },
    emotion: "friendly"
  };
}

// === PDF Q&A System ===
router.post('/pdf-qa/upload', upload.array('pdfs', 5), async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No PDF files uploaded' });
    }

    const sessionId = `qa_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    const uploadedFiles = req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      filePath: file.path,
      fileSize: file.size,
      processingStatus: 'pending'
    }));

    const qaSession = await PDFQASession.create({
      user: payload.id,
      sessionId,
      uploadedFiles
    });

    // Start background processing
    processUploadedPDFs(qaSession._id);

    res.json({
      sessionId,
      message: 'PDFs uploaded successfully. Processing started.',
      filesCount: uploadedFiles.length
    });
  } catch (error) {
    console.error('PDF upload error:', error);
    res.status(500).json({ error: 'Failed to upload PDFs' });
  }
});

router.post('/pdf-qa/:sessionId/ask', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { question } = req.body;

    if (!question || question.trim().length === 0) {
      return res.status(400).json({ message: 'Question is required' });
    }

    const qaSession = await PDFQASession.findOne({ sessionId });
    if (!qaSession) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Generate AI answer from PDF content
    const aiResponse = await generatePDFAnswer(question, qaSession.uploadedFiles);

    // Get YouTube video suggestions
    const youtubeVideos = await getYouTubeVideos(question);

    // Calculate points based on question complexity
    const points = calculateQuestionPoints(question);

    // Add conversation to session
    await qaSession.addConversation(
      question,
      aiResponse.answer,
      aiResponse.references,
      youtubeVideos,
      points
    );

    // Update user points
    await updateUserStatsHelper(qaSession.user, 'points', points);

    res.json({
      answer: aiResponse.answer,
      confidence: aiResponse.confidence,
      references: aiResponse.references,
      youtubeVideos,
      pointsEarned: points
    });
  } catch (error) {
    console.error('PDF Q&A error:', error);
    res.status(500).json({ error: 'Failed to process question' });
  }
});

router.get('/pdf-qa/:sessionId/history', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const qaSession = await PDFQASession.findOne({ sessionId });

    if (!qaSession) {
      return res.status(404).json({ message: 'Session not found' });
    }

    res.json({
      conversations: qaSession.conversations,
      totalQuestions: qaSession.totalQuestions,
      averageRating: qaSession.averageRating
    });
  } catch (error) {
    console.error('History fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// === Smart MCQ Generator ===
router.post('/smart-mcq/generate', upload.single('document'), async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const { questionCount = 10, difficulty = 'medium', topics } = req.body;

    let sourceDocument = null;
    if (req.file) {
      sourceDocument = {
        filename: req.file.filename,
        filePath: req.file.path,
        extractedText: await extractTextFromPDF(req.file.path)
      };
    }

    // Generate MCQs using AI
    const generatedQuestions = await generateSmartMCQs(
      sourceDocument?.extractedText || topics,
      parseInt(questionCount),
      difficulty
    );

    const smartMCQ = await SmartMCQ.create({
      user: payload.id,
      sourceDocument,
      generatedQuestions
    });

    res.json({
      mcqId: smartMCQ._id,
      questions: generatedQuestions,
      message: `Generated ${generatedQuestions.length} questions successfully`
    });
  } catch (error) {
    console.error('MCQ generation error:', error);
    res.status(500).json({ error: 'Failed to generate MCQs' });
  }
});

router.post('/smart-mcq/:mcqId/submit', async (req, res) => {
  try {
    const { mcqId } = req.params;
    const { answers, timeSpent } = req.body;

    const smartMCQ = await SmartMCQ.findById(mcqId);
    if (!smartMCQ) {
      return res.status(404).json({ message: 'MCQ not found' });
    }

    // Calculate score and points
    const results = calculateMCQResults(smartMCQ.generatedQuestions, answers, timeSpent);

    // Create quiz session
    const sessionId = `quiz_${Date.now()}`;
    smartMCQ.quizSessions.push({
      sessionId,
      startTime: new Date(Date.now() - timeSpent * 1000),
      endTime: new Date(),
      answers: results.detailedAnswers,
      totalScore: results.score,
      accuracy: results.accuracy,
      totalTime: timeSpent,
      pointsAwarded: results.points
    });

    await smartMCQ.save();

    // Update user stats
    await updateUserStatsHelper(smartMCQ.user, 'points', results.points);
    await updateUserStatsHelper(smartMCQ.user, 'mcq_completed', 1);

    res.json({
      score: results.score,
      accuracy: results.accuracy,
      pointsEarned: results.points,
      detailedResults: results.detailedAnswers,
      recommendations: results.recommendations
    });
  } catch (error) {
    console.error('MCQ submission error:', error);
    res.status(500).json({ error: 'Failed to submit MCQ' });
  }
});

// === Smart To-Do List ===
router.get('/smart-todo', async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const { status, category, priority } = req.query;

    const filters = { user: payload.id };
    if (status) filters.status = status;
    if (category) filters.category = category;
    if (priority) filters.priority = priority;

    const todos = await SmartTodo.find(filters)
      .sort({ priority: -1, dueDate: 1, createdAt: -1 });

    res.json({ todos });
  } catch (error) {
    console.error('Todo fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch todos' });
  }
});

router.post('/smart-todo', async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const todoData = {
      user: payload.id,
      ...req.body
    };

    // Add AI suggestions based on the task
    todoData.aiSuggestions = await generateAISuggestions(todoData);

    const todo = await SmartTodo.create(todoData);

    res.json({
      todo,
      message: 'Todo created successfully'
    });
  } catch (error) {
    console.error('Todo creation error:', error);
    res.status(500).json({ error: 'Failed to create todo' });
  }
});

router.put('/smart-todo/:todoId/complete', async (req, res) => {
  try {
    const { todoId } = req.params;
    const todo = await SmartTodo.findById(todoId);

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    await todo.markCompleted();

    // Award points for completion
    const points = todo.rewards.pointsOnCompletion + todo.rewards.bonusPoints;
    await updateUserStatsHelper(todo.user, 'points', points);

    // Check for achievement unlock
    if (todo.rewards.achievementUnlocked) {
      await unlockAchievement(todo.user, todo.rewards.achievementUnlocked);
    }

    res.json({
      todo,
      pointsEarned: points,
      message: 'Todo completed successfully!'
    });
  } catch (error) {
    console.error('Todo completion error:', error);
    res.status(500).json({ error: 'Failed to complete todo' });
  }
});

router.put('/smart-todo/:todoId/progress', async (req, res) => {
  try {
    const { todoId } = req.params;
    const { goalIndex, newValue } = req.body;

    const todo = await SmartTodo.findById(todoId);
    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    await todo.updateProgress(goalIndex, newValue);

    // Check if goal is completed and award bonus points
    if (todo.targetGoals[goalIndex]?.completed) {
      const bonusPoints = 5;
      await updateUserStatsHelper(todo.user, 'points', bonusPoints);

      res.json({
        todo,
        goalCompleted: true,
        bonusPointsEarned: bonusPoints,
        message: 'Goal completed! Bonus points awarded.'
      });
    } else {
      res.json({ todo });
    }
  } catch (error) {
    console.error('Progress update error:', error);
    res.status(500).json({ error: 'Failed to update progress' });
  }
});

// === Student Connections ===
router.get('/student-connections/search', async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const { institution, course, year, location } = req.query;

    const filters = {};
    if (institution) filters['educationalInfo.institution.name'] = new RegExp(institution, 'i');
    if (course) filters['educationalInfo.course'] = new RegExp(course, 'i');
    if (year) filters['educationalInfo.year'] = year;
    if (location) filters['educationalInfo.institution.location.city'] = new RegExp(location, 'i');

    const connections = await StudentConnection.find(filters)
      .populate('user', 'name email profilePicture')
      .limit(50);

    res.json({ connections });
  } catch (error) {
    console.error('Student search error:', error);
    res.status(500).json({ error: 'Failed to search students' });
  }
});

router.post('/student-connections/connect', async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'No token provided' });

    const token = auth.split(' ')[1];
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');

    const { targetUserId, connectionType = 'classmate' } = req.body;

    const userConnection = await StudentConnection.findOne({ user: payload.id });
    if (!userConnection) {
      return res.status(400).json({ message: 'Please complete your educational profile first' });
    }

    // Add connection request
    userConnection.connections.push({
      connectedUser: targetUserId,
      connectionType,
      status: 'pending'
    });

    await userConnection.save();

    res.json({ message: 'Connection request sent successfully' });
  } catch (error) {
    console.error('Connection request error:', error);
    res.status(500).json({ error: 'Failed to send connection request' });
  }
});

// === Contact & Rating System ===
router.post('/contact/rating', async (req, res) => {
  try {
    const auth = req.headers.authorization;
    let userId = null;

    if (auth) {
      const token = auth.split(' ')[1];
      const jwt = require('jsonwebtoken');
      const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
      userId = payload.id;
    }

    const contactRating = await ContactRating.create({
      user: userId,
      ...req.body
    });

    // Send email notification to admin
    await sendContactNotification(contactRating);

    res.json({
      message: 'Thank you for your feedback! We will get back to you soon.',
      ticketId: contactRating._id
    });
  } catch (error) {
    console.error('Contact rating error:', error);
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

router.get('/contact/ratings/stats', async (req, res) => {
  try {
    const stats = await ContactRating.aggregate([
      {
        $group: {
          _id: null,
          averageOverallRating: { $avg: '$rating.overall' },
          totalRatings: { $sum: 1 },
          averageFeatureRatings: {
            $push: {
              aiAssistant: { $avg: '$rating.features.aiAssistant' },
              userInterface: { $avg: '$rating.features.userInterface' },
              studyTools: { $avg: '$rating.features.studyTools' },
              community: { $avg: '$rating.features.community' },
              examPrep: { $avg: '$rating.features.examPrep' }
            }
          }
        }
      }
    ]);

    res.json({ stats: stats[0] || {} });
  } catch (error) {
    console.error('Rating stats error:', error);
    res.status(500).json({ error: 'Failed to fetch rating stats' });
  }
});

// === YouTube Video Integration ===
router.get('/youtube/search', async (req, res) => {
  try {
    const { query, maxResults = 5 } = req.query;

    if (!query) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const videos = await getYouTubeVideos(query, maxResults);

    res.json({ videos });
  } catch (error) {
    console.error('YouTube search error:', error);
    res.status(500).json({ error: 'Failed to search YouTube videos' });
  }
});

module.exports = router;

// === Helper Functions ===

async function processUploadedPDFs(sessionId) {
  try {
    const session = await PDFQASession.findById(sessionId);
    if (!session) return;

    for (let file of session.uploadedFiles) {
      file.processingStatus = 'processing';
      await session.save();

      try {
        // Extract text from PDF
        file.extractedText = await extractTextFromPDF(file.filePath);
        file.processingStatus = 'completed';
      } catch (error) {
        console.error(`Failed to process ${file.filename}:`, error);
        file.processingStatus = 'failed';
      }
    }

    await session.save();
  } catch (error) {
    console.error('PDF processing error:', error);
  }
}

async function generatePDFAnswer(question, uploadedFiles) {
  // Mock implementation - integrate with actual AI service
  const relevantFiles = uploadedFiles.filter(f => f.processingStatus === 'completed');

  if (relevantFiles.length === 0) {
    return {
      answer: "I'm still processing your uploaded documents. Please wait a moment and try again.",
      confidence: 0.5,
      references: []
    };
  }

  // Simple keyword matching for demo
  const keywords = question.toLowerCase().split(' ');
  let bestMatch = null;
  let bestScore = 0;

  for (let file of relevantFiles) {
    if (file.extractedText) {
      const text = file.extractedText.toLowerCase();
      const score = keywords.reduce((acc, keyword) => {
        return acc + (text.includes(keyword) ? 1 : 0);
      }, 0);

      if (score > bestScore) {
        bestScore = score;
        bestMatch = file;
      }
    }
  }

  if (bestMatch && bestScore > 0) {
    // Extract relevant snippet
    const text = bestMatch.extractedText;
    const snippet = text.substring(0, 200) + '...';

    return {
      answer: `Based on your uploaded document "${bestMatch.originalName}", here's what I found: ${snippet}`,
      confidence: Math.min(0.9, bestScore / keywords.length),
      references: [{
        filename: bestMatch.originalName,
        pageNumber: 1,
        textSnippet: snippet,
        relevanceScore: bestScore / keywords.length
      }]
    };
  }

  return {
    answer: "I couldn't find specific information about your question in the uploaded documents. Could you please rephrase your question or provide more context?",
    confidence: 0.3,
    references: []
  };
}

async function getYouTubeVideos(query, maxResults = 5) {
  // Mock implementation - integrate with YouTube Data API
  const mockVideos = [
    {
      title: `${query} - Complete Tutorial`,
      videoId: 'dQw4w9WgXcQ',
      channelName: 'EduChannel',
      duration: '15:30',
      viewCount: '1.2M views',
      thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
      relevanceScore: 0.9
    },
    {
      title: `Understanding ${query} - Step by Step`,
      videoId: 'dQw4w9WgXcQ',
      channelName: 'LearnWithUs',
      duration: '22:45',
      viewCount: '856K views',
      thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
      relevanceScore: 0.8
    },
    {
      title: `${query} Explained Simply`,
      videoId: 'dQw4w9WgXcQ',
      channelName: 'SimpleScience',
      duration: '8:15',
      viewCount: '432K views',
      thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
      relevanceScore: 0.7
    }
  ];

  return mockVideos.slice(0, maxResults);
}

function calculateQuestionPoints(question) {
  // Calculate points based on question complexity
  const wordCount = question.split(' ').length;
  const hasSpecialChars = /[?!.,;:]/.test(question);
  const hasNumbers = /\d/.test(question);

  let points = 5; // Base points

  if (wordCount > 10) points += 2;
  if (wordCount > 20) points += 3;
  if (hasSpecialChars) points += 1;
  if (hasNumbers) points += 2;

  return Math.min(points, 15); // Cap at 15 points
}

async function generateSmartMCQs(content, questionCount, difficulty) {
  // Mock implementation - integrate with actual AI service
  const topics = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'History'];
  const questions = [];

  for (let i = 0; i < questionCount; i++) {
    const topic = topics[Math.floor(Math.random() * topics.length)];
    const question = {
      question: `What is the fundamental concept of ${topic.toLowerCase()} that relates to ${content?.substring(0, 20) || 'basic principles'}?`,
      options: [
        { text: `Option A for ${topic}`, isCorrect: true },
        { text: `Option B for ${topic}`, isCorrect: false },
        { text: `Option C for ${topic}`, isCorrect: false },
        { text: `Option D for ${topic}`, isCorrect: false }
      ],
      explanation: `This question tests your understanding of ${topic.toLowerCase()} fundamentals.`,
      difficulty,
      topic,
      timeLimit: difficulty === 'easy' ? 30 : difficulty === 'medium' ? 60 : 90
    };

    questions.push(question);
  }

  return questions;
}

function calculateMCQResults(questions, answers, timeSpent) {
  let correctAnswers = 0;
  const detailedAnswers = [];

  questions.forEach((question, index) => {
    const userAnswer = answers[index];
    const correctOption = question.options.findIndex(opt => opt.isCorrect);
    const isCorrect = userAnswer === correctOption;

    if (isCorrect) correctAnswers++;

    const timePerQuestion = timeSpent / questions.length;
    const pointsForQuestion = isCorrect ?
      (timePerQuestion < question.timeLimit ? 10 : 5) : 0;

    detailedAnswers.push({
      questionIndex: index,
      selectedOption: userAnswer,
      isCorrect,
      timeSpent: timePerQuestion,
      pointsEarned: pointsForQuestion
    });
  });

  const accuracy = (correctAnswers / questions.length) * 100;
  const totalPoints = detailedAnswers.reduce((sum, ans) => sum + ans.pointsEarned, 0);

  return {
    score: correctAnswers,
    accuracy,
    points: totalPoints,
    detailedAnswers,
    recommendations: generateRecommendations(accuracy, timeSpent)
  };
}

function generateRecommendations(accuracy, timeSpent) {
  const recommendations = [];

  if (accuracy < 50) {
    recommendations.push('Focus on understanding basic concepts before attempting advanced questions.');
    recommendations.push('Consider reviewing the study material again.');
  } else if (accuracy < 75) {
    recommendations.push('Good progress! Practice more questions to improve accuracy.');
    recommendations.push('Pay attention to question details to avoid silly mistakes.');
  } else {
    recommendations.push('Excellent performance! You have a strong grasp of the concepts.');
    recommendations.push('Try more challenging questions to further enhance your skills.');
  }

  if (timeSpent > 300) { // More than 5 minutes
    recommendations.push('Work on improving your speed while maintaining accuracy.');
  }

  return recommendations;
}

async function generateAISuggestions(todoData) {
  // Mock AI suggestions based on todo content
  const suggestions = [];

  if (todoData.category === 'study') {
    suggestions.push({
      type: 'time_management',
      suggestion: 'Break this study session into 25-minute focused intervals with 5-minute breaks.',
      confidence: 0.8
    });
  }

  if (todoData.category === 'exam') {
    suggestions.push({
      type: 'preparation',
      suggestion: 'Create a revision schedule starting 2 weeks before the exam date.',
      confidence: 0.9
    });
  }

  if (todoData.priority === 'high') {
    suggestions.push({
      type: 'priority',
      suggestion: 'Consider tackling this task during your most productive hours.',
      confidence: 0.7
    });
  }

  return suggestions;
}

async function sendContactNotification(contactRating) {
  // Mock implementation - integrate with actual email service
  console.log('Contact notification sent:', {
    rating: contactRating.rating.overall,
    feedback: contactRating.feedback.message,
    email: contactRating.email
  });
}

async function unlockAchievement(userId, achievementName) {
  // Implementation for unlocking achievements
  console.log(`Achievement unlocked for user ${userId}: ${achievementName}`);
}
