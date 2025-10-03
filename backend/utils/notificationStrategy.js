// Strategy Pattern for different notification channels
// Makes it easy to add Email, SMS, Push notifications later

class NotificationStrategy {
  async send(user, alert) {
    throw new Error('send() must be implemented by subclass');
  }
}

class InAppNotificationStrategy extends NotificationStrategy {
  async send(user, alert) {
    // In-app notification logic
    // For MVP, this just logs the delivery
    console.log(`[InApp] Sending alert "${alert.title}" to user ${user.email}`);
    
    return {
      success: true,
      channel: 'InApp',
      userId: user._id,
      alertId: alert._id,
      sentAt: new Date()
    };
  }
}

class EmailNotificationStrategy extends NotificationStrategy {
  async send(user, alert) {
    // Email notification logic (future implementation)
    console.log(`[Email] Would send alert "${alert.title}" to ${user.email}`);
    
    // For now, just return success
    // In production, integrate with nodemailer, SendGrid, etc.
    return {
      success: true,
      channel: 'Email',
      userId: user._id,
      alertId: alert._id,
      sentAt: new Date()
    };
  }
}

class SMSNotificationStrategy extends NotificationStrategy {
  async send(user, alert) {
    // SMS notification logic (future implementation)
    console.log(`[SMS] Would send alert "${alert.title}" to user ${user.email}`);
    
    // For now, just return success
    // In production, integrate with Twilio, AWS SNS, etc.
    return {
      success: true,
      channel: 'SMS',
      userId: user._id,
      alertId: alert._id,
      sentAt: new Date()
    };
  }
}

// Factory to get the right strategy
class NotificationStrategyFactory {
  static getStrategy(deliveryType) {
    switch (deliveryType) {
      case 'InApp':
        return new InAppNotificationStrategy();
      case 'Email':
        return new EmailNotificationStrategy();
      case 'SMS':
        return new SMSNotificationStrategy();
      default:
        return new InAppNotificationStrategy();
    }
  }
}

module.exports = {
  NotificationStrategy,
  InAppNotificationStrategy,
  EmailNotificationStrategy,
  SMSNotificationStrategy,
  NotificationStrategyFactory
};