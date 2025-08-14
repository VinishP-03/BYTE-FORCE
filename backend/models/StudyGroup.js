const mongoose = require('mongoose');

const StudyGroupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    maxlength: 100
  },
  description: {
    type: String,
    maxlength: 500
  },
  subject: {
    type: String,
    required: true
  },
  school: {
    type: String,
    required: true
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['admin', 'moderator', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  maxMembers: {
    type: Number,
    default: 50,
    min: 2,
    max: 100
  },
  isPrivate: {
    type: Boolean,
    default: false
  },
  inviteCode: {
    type: String,
    unique: true,
    sparse: true
  },
  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  schedule: [{
    day: {
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    },
    startTime: String,
    endTime: String,
    topic: String
  }],
  resources: [{
    title: String,
    url: String,
    type: {
      type: String,
      enum: ['link', 'file', 'video', 'document']
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, { 
  timestamps: true 
});

// Indexes
StudyGroupSchema.index({ school: 1, subject: 1 });
StudyGroupSchema.index({ creator: 1 });
StudyGroupSchema.index({ 'members.user': 1 });
StudyGroupSchema.index({ isActive: 1, lastActivity: -1 });
StudyGroupSchema.index({ inviteCode: 1 });

// Virtual for member count
StudyGroupSchema.virtual('memberCount').get(function() {
  return this.members.length;
});

// Method to check if user is member
StudyGroupSchema.methods.isMember = function(userId) {
  return this.members.some(member => member.user.toString() === userId.toString());
};

// Method to get user role
StudyGroupSchema.methods.getUserRole = function(userId) {
  const member = this.members.find(member => member.user.toString() === userId.toString());
  return member ? member.role : null;
};

// Method to add member
StudyGroupSchema.methods.addMember = function(userId, role = 'member') {
  if (!this.isMember(userId) && this.members.length < this.maxMembers) {
    this.members.push({ user: userId, role });
    this.lastActivity = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to remove member
StudyGroupSchema.methods.removeMember = function(userId) {
  this.members = this.members.filter(member => member.user.toString() !== userId.toString());
  this.lastActivity = new Date();
  return this.save();
};

// Method to update member role
StudyGroupSchema.methods.updateMemberRole = function(userId, newRole) {
  const member = this.members.find(member => member.user.toString() === userId.toString());
  if (member) {
    member.role = newRole;
    this.lastActivity = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Generate invite code
StudyGroupSchema.methods.generateInviteCode = function() {
  this.inviteCode = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  return this.save();
};

module.exports = mongoose.model('StudyGroup', StudyGroupSchema);
