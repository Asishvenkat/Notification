const mongoose = require('mongoose');

const notificationDeliverySchema = new mongoose.Schema({
  alert: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Alert',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  deliveryType: {
    type: String,
    enum: ['InApp', 'Email', 'SMS'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'failed', 'read'],
    default: 'pending'
  },
  sentAt: {
    type: Date
  },
  readAt: {
    type: Date
  },
  failureReason: {
    type: String
  },
  isReminder: {
    type: Boolean,
    default: false
  },
  reminderCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
notificationDeliverySchema.index({ alert: 1, user: 1 });
notificationDeliverySchema.index({ user: 1, status: 1 });
notificationDeliverySchema.index({ createdAt: -1 });

// Static method to log delivery
notificationDeliverySchema.statics.logDelivery = async function(alertId, userId, deliveryType, isReminder = false) {
  const delivery = new this({
    alert: alertId,
    user: userId,
    deliveryType,
    status: 'sent',
    sentAt: new Date(),
    isReminder,
    reminderCount: isReminder ? 1 : 0
  });
  return await delivery.save();
};

module.exports = mongoose.model('NotificationDelivery', notificationDeliverySchema);