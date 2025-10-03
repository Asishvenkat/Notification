const Alert = require('../models/Alert');
const User = require('../models/User');
const NotificationDelivery = require('../models/NotificationDelivery');
const UserAlertPreference = require('../models/UserAlertPreference');
const { NotificationStrategyFactory } = require('../utils/notificationStrategy');

class NotificationService {
  
  // Get all users who should receive this alert based on visibility
  async getTargetUsers(alert) {
    let users = [];
    
    switch (alert.visibilityType) {
      case 'Organization':
        users = await User.find({ 
          organization: alert.targetOrganization,
          isActive: true 
        });
        break;
        
      case 'Team':
        users = await User.find({ 
          team: { $in: alert.targetTeams },
          isActive: true 
        });
        break;
        
      case 'User':
        users = await User.find({ 
          _id: { $in: alert.targetUsers },
          isActive: true 
        });
        break;
        
      default:
        users = [];
    }
    
    return users;
  }
  
  // Send alert to specific user
  async sendToUser(alert, user, isReminder = false) {
    try {
      // Get or create user preference
      let preference = await UserAlertPreference.findOne({
        user: user._id,
        alert: alert._id
      });
      
      if (!preference) {
        preference = new UserAlertPreference({
          user: user._id,
          alert: alert._id
        });
        await preference.save();
      }
      
      // Check if user has snoozed this alert
      if (isReminder && preference.isSnoozedNow()) {
        console.log(`User ${user.email} has snoozed alert ${alert.title}`);
        return { success: false, reason: 'snoozed' };
      }
      
      // Check if enough time has passed for reminder
      if (isReminder && !preference.shouldReceiveReminder(alert.reminderFrequencyHours)) {
        console.log(`Not enough time passed for reminder to ${user.email}`);
        return { success: false, reason: 'too_soon' };
      }
      
      // Get the appropriate notification strategy
      const strategy = NotificationStrategyFactory.getStrategy(alert.deliveryType);
      
      // Send the notification
      const result = await strategy.send(user, alert);
      
      if (result.success) {
        // Log the delivery
        await NotificationDelivery.logDelivery(
          alert._id,
          user._id,
          alert.deliveryType,
          isReminder
        );
        
        // Update preference
        preference.lastReminderSentAt = new Date();
        await preference.save();
      }
      
      return result;
      
    } catch (error) {
      console.error(`Error sending notification to ${user.email}:`, error);
      return { success: false, error: error.message };
    }
  }
  
  // Send alert to all target users
  async sendAlert(alertId, isReminder = false) {
    try {
      const alert = await Alert.findById(alertId)
        .populate('targetTeams')
        .populate('targetUsers');
      
      if (!alert || !alert.isActive || alert.isArchived) {
        return { success: false, reason: 'Alert not active' };
      }
      
      // Check if alert should send reminders
      if (!alert.shouldSendReminder()) {
        return { success: false, reason: 'Alert expired or reminders disabled' };
      }
      
      const users = await this.getTargetUsers(alert);
      
      const results = {
        total: users.length,
        sent: 0,
        failed: 0,
        snoozed: 0,
        details: []
      };
      
      for (const user of users) {
        const result = await this.sendToUser(alert, user, isReminder);
        
        if (result.success) {
          results.sent++;
        } else if (result.reason === 'snoozed') {
          results.snoozed++;
        } else {
          results.failed++;
        }
        
        results.details.push({
          userId: user._id,
          email: user.email,
          ...result
        });
      }
      
      return results;
      
    } catch (error) {
      console.error('Error in sendAlert:', error);
      throw error;
    }
  }
  
  // Process all active alerts for reminders
  async processReminders() {
    try {
      const now = new Date();
      
      // Find all alerts that should send reminders
      const alerts = await Alert.find({
        isActive: true,
        isArchived: false,
        reminderEnabled: true,
        startTime: { $lte: now },
        expiryTime: { $gt: now }
      });
      
      console.log(`Processing reminders for ${alerts.length} active alerts`);
      
      const results = [];
      for (const alert of alerts) {
        const result = await this.sendAlert(alert._id, true);
        results.push({
          alertId: alert._id,
          alertTitle: alert.title,
          ...result
        });
      }
      
      return results;
      
    } catch (error) {
      console.error('Error processing reminders:', error);
      throw error;
    }
  }
}

module.exports = new NotificationService();