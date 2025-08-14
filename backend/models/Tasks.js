const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    maxlength: 200
  },
  description: {
    type: String,
    maxlength: 1000
  },
  completed: {
    type: Boolean,
    default: false
  },
  due: {
    type: Date,
    required: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  category: {
    type: String,
    enum: ['study', 'assignment', 'exam', 'project', 'reading', 'practice', 'other'],
    default: 'study'
  },
  subject: {
    type: String
  },
  estimatedTime: {
    type: Number, // in minutes
    min: 5,
    max: 480 // 8 hours max
  },
  actualTime: {
    type: Number, // in minutes
    default: 0
  },
  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  subtasks: [{
    title: {
      type: String,
      required: true,
      maxlength: 100
    },
    completed: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  reminders: [{
    time: {
      type: Date,
      required: true
    },
    message: {
      type: String,
      maxlength: 200
    },
    sent: {
      type: Boolean,
      default: false
    }
  }],
  completedAt: {
    type: Date
  },
  isRecurring: {
    type: Boolean,
    default: false
  },
  recurringPattern: {
    type: {
      type: String,
      enum: ['daily', 'weekly', 'monthly']
    },
    interval: {
      type: Number,
      min: 1,
      max: 30
    },
    endDate: Date
  },
  pointsEarned: {
    type: Number,
    default: 0
  },
  isOverdue: {
    type: Boolean,
    default: false
  },
  notes: {
    type: String,
    maxlength: 500
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
TaskSchema.index({ user: 1, due: 1 });
TaskSchema.index({ user: 1, completed: 1 });
TaskSchema.index({ user: 1, priority: 1 });
TaskSchema.index({ user: 1, category: 1 });
TaskSchema.index({ due: 1, completed: 0 }); // For overdue tasks

// Virtual for completion percentage of subtasks
TaskSchema.virtual('subtaskProgress').get(function() {
  if (this.subtasks.length === 0) return 100;
  const completed = this.subtasks.filter(subtask => subtask.completed).length;
  return Math.round((completed / this.subtasks.length) * 100);
});

// Virtual to check if task is overdue
TaskSchema.virtual('isTaskOverdue').get(function() {
  return !this.completed && new Date() > this.due;
});

// Method to calculate points based on task properties
TaskSchema.methods.calculatePoints = function() {
  let points = 1; // Base points

  // Priority multiplier
  const priorityMultiplier = {
    'low': 1,
    'medium': 1.5,
    'high': 2,
    'urgent': 3
  };
  points *= priorityMultiplier[this.priority] || 1;

  // Category bonus
  const categoryBonus = {
    'exam': 2,
    'project': 1.5,
    'assignment': 1.2,
    'study': 1,
    'reading': 1,
    'practice': 1.1,
    'other': 1
  };
  points *= categoryBonus[this.category] || 1;

  // Time bonus (more points for longer tasks)
  if (this.estimatedTime) {
    if (this.estimatedTime >= 120) points += 2; // 2+ hours
    else if (this.estimatedTime >= 60) points += 1; // 1+ hours
  }

  // Subtask bonus
  if (this.subtasks.length > 0) {
    points += this.subtasks.length * 0.5;
  }

  return Math.round(points);
};

// Method to mark task as completed
TaskSchema.methods.markCompleted = function() {
  this.completed = true;
  this.completedAt = new Date();
  this.pointsEarned = this.calculatePoints();
  return this.save();
};

// Pre-save middleware to update overdue status
TaskSchema.pre('save', function(next) {
  this.isOverdue = this.isTaskOverdue;
  next();
});

module.exports = mongoose.model('Task', TaskSchema);
