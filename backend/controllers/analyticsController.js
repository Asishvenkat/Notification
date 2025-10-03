const Alert = require('../models/Alert');
const NotificationDelivery = require('../models/NotificationDelivery');
const UserAlertPreference = require('../models/UserAlertPreference');

// Get system-wide analytics
exports.getAnalytics = async (req, res) => {
  try {
    // Total alerts created
    const totalAlerts = await Alert.countDocuments({ isArchived: false });
    
    // Active alerts
    const activeAlerts = await Alert.countDocuments({
      isActive: true,
      isArchived: false,
      expiryTime: { $gt: new Date() }
    });
    
    // Expired alerts
    const expiredAlerts = await Alert.countDocuments({
      isArchived: false,
      expiryTime: { $lte: new Date() }
    });
    
    // Total notifications delivered
    const totalDelivered = await NotificationDelivery.countDocuments();
    
    // Total read notifications
    const totalRead = await NotificationDelivery.countDocuments({ status: 'read' });
    
    // Total snoozed alerts (currently snoozed)
    const totalSnoozed = await UserAlertPreference.countDocuments({
      isSnoozed: true,
      snoozeUntil: { $gt: new Date() }
    });
    
    // Breakdown by severity
    const severityBreakdown = await Alert.aggregate([
      { $match: { isArchived: false } },
      { 
        $group: {
          _id: '$severity',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Breakdown by delivery type
    const deliveryTypeBreakdown = await Alert.aggregate([
      { $match: { isArchived: false } },
      {
        $group: {
          _id: '$deliveryType',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Alerts by visibility type
    const visibilityBreakdown = await Alert.aggregate([
      { $match: { isArchived: false } },
      {
        $group: {
          _id: '$visibilityType',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Recent alert activity (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentAlerts = await Alert.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo },
          isArchived: false
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    res.json({
      success: true,
      data: {
        overview: {
          totalAlerts,
          activeAlerts,
          expiredAlerts,
          totalDelivered,
          totalRead,
          totalSnoozed,
          readRate: totalDelivered > 0 ? ((totalRead / totalDelivered) * 100).toFixed(2) : 0
        },
        breakdowns: {
          severity: severityBreakdown,
          deliveryType: deliveryTypeBreakdown,
          visibility: visibilityBreakdown
        },
        recentActivity: recentAlerts
      }
    });
    
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching analytics',
      error: error.message
    });
  }
};

// Get analytics for a specific alert
exports.getAlertAnalytics = async (req, res) => {
  try {
    const { alertId } = req.params;
    
    const alert = await Alert.findById(alertId);
    
    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }
    
    // Total deliveries for this alert
    const totalDeliveries = await NotificationDelivery.countDocuments({ alert: alertId });
    
    // Read count
    const readCount = await NotificationDelivery.countDocuments({ 
      alert: alertId, 
      status: 'read' 
    });
    
    // Snoozed count (currently snoozed)
    const snoozedCount = await UserAlertPreference.countDocuments({
      alert: alertId,
      isSnoozed: true,
      snoozeUntil: { $gt: new Date() }
    });
    
    // Reminder count
    const reminderCount = await NotificationDelivery.countDocuments({
      alert: alertId,
      isReminder: true
    });
    
    // Delivery status breakdown
    const statusBreakdown = await NotificationDelivery.aggregate([
      { $match: { alert: alert._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    
    res.json({
      success: true,
      data: {
        alert: {
          id: alert._id,
          title: alert.title,
          severity: alert.severity,
          createdAt: alert.createdAt
        },
        metrics: {
          totalDeliveries,
          readCount,
          snoozedCount,
          reminderCount,
          readRate: totalDeliveries > 0 ? ((readCount / totalDeliveries) * 100).toFixed(2) : 0
        },
        statusBreakdown
      }
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching alert analytics',
      error: error.message
    });
  }
};