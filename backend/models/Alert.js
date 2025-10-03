const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['Info', 'Warning', 'Critical'],
    required: true,
    default: 'Info'
  },
  deliveryType: {
    type: String,
    enum: ['InApp', 'Email', 'SMS'],
    default: 'InApp'
  },
  visibilityType: {
    type: String,
    enum: ['Organization', 'Team', 'User'],
    required: true
  },
  // Target audience based on visibility type
  targetOrganization: {
    type: String,
    required: function() { return this.visibilityType === 'Organization'; }
  },
  targetTeams: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: function() { return this.visibilityType === 'Team'; }
  }],
  targetUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: function() { return this.visibilityType === 'User'; }
  }],
  reminderEnabled: {
    type: Boolean,
    default: true
  },
  reminderFrequencyHours: {
    type: Number,
    default: 2 // Every 2 hours
  },
  startTime: {
    type: Date,
    default: Date.now
  },
  expiryTime: {
    type: Date,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Indexes for performance
alertSchema.index({ isActive: 1, expiryTime: 1 });
alertSchema.index({ visibilityType: 1 });
alertSchema.index({ createdBy: 1 });
alertSchema.index({ severity: 1 });

// Virtual to check if alert is expired
alertSchema.virtual('isExpired').get(function() {
  return this.expiryTime < new Date();
});

// Method to check if alert should send reminder
alertSchema.methods.shouldSendReminder = function() {
  const now = new Date();
  return this.isActive && 
         !this.isArchived && 
         this.reminderEnabled && 
         this.startTime <= now && 
         this.expiryTime > now;
};

module.exports = mongoose.model('Alert', alertSchema);