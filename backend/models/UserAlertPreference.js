const mongoose = require('mongoose');

const userAlertPreferenceSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  alert: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Alert',
    required: true
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  isSnoozed: {
    type: Boolean,
    default: false
  },
  snoozedAt: {
    type: Date
  },
  snoozeUntil: {
    type: Date
  },
  lastReminderSentAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Compound index to ensure one preference per user-alert pair
userAlertPreferenceSchema.index({ user: 1, alert: 1 }, { unique: true });
userAlertPreferenceSchema.index({ user: 1, isRead: 1 });
userAlertPreferenceSchema.index({ isSnoozed: 1, snoozeUntil: 1 });

// Method to check if snooze is still active
userAlertPreferenceSchema.methods.isSnoozedNow = function() {
  if (!this.isSnoozed) return false;
  if (!this.snoozeUntil) return false;
  return this.snoozeUntil > new Date();
};

// Method to snooze for the day
userAlertPreferenceSchema.methods.snoozeForDay = function() {
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);
  
  this.isSnoozed = true;
  this.snoozedAt = new Date();
  this.snoozeUntil = endOfDay;
  return this.save();
};

// Method to mark as read
userAlertPreferenceSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

// Method to check if reminder should be sent
userAlertPreferenceSchema.methods.shouldReceiveReminder = function(reminderFrequencyHours = 2) {
  // Don't send if snoozed
  if (this.isSnoozedNow()) return false;
  
  // Send if never sent before
  if (!this.lastReminderSentAt) return true;
  
  // Check if enough time has passed since last reminder
  const hoursSinceLastReminder = (new Date() - this.lastReminderSentAt) / (1000 * 60 * 60);
  return hoursSinceLastReminder >= reminderFrequencyHours;
};

// Static method to reset daily snoozes (call this at midnight)
userAlertPreferenceSchema.statics.resetExpiredSnoozes = async function() {
  const now = new Date();
  return await this.updateMany(
    { isSnoozed: true, snoozeUntil: { $lt: now } },
    { $set: { isSnoozed: false, snoozeUntil: null } }
  );
};

module.exports = mongoose.model('UserAlertPreference', userAlertPreferenceSchema);