const cron = require('node-cron');
const notificationService = require('../services/notificationService');
const UserAlertPreference = require('../models/UserAlertPreference');

class CronScheduler {
  
  // Send reminders every 2 hours
  startReminderScheduler() {
    // Run every 2 hours: '0 */2 * * *'
    // For testing, you can use '*/5 * * * *' for every 5 minutes
    cron.schedule('0 */2 * * *', async () => {
      console.log('Running 2-hour reminder job...');
      try {
        const results = await notificationService.processReminders();
        console.log('Reminder job completed:', results);
      } catch (error) {
        console.error('Error in reminder job:', error);
      }
    });
    
    console.log('✅ Reminder scheduler started (every 2 hours)');
  }
  
  // Reset snoozed alerts at midnight
  startSnoozeResetScheduler() {
    // Run at midnight every day: '0 0 * * *'
    cron.schedule('0 0 * * *', async () => {
      console.log('Running snooze reset job...');
      try {
        const result = await UserAlertPreference.resetExpiredSnoozes();
        console.log(`Reset ${result.modifiedCount} expired snoozes`);
      } catch (error) {
        console.error('Error in snooze reset job:', error);
      }
    });
    
    console.log('✅ Snooze reset scheduler started (daily at midnight)');
  }
  
  // Start all schedulers
  startAll() {
    this.startReminderScheduler();
    this.startSnoozeResetScheduler();
    console.log('🚀 All cron jobs started successfully');
  }
}

module.exports = new CronScheduler();