const User = require('../models/User');
const Alert = require('../models/Alert');
const UserAlertPreference = require('../models/UserAlertPreference');
const NotificationDelivery = require('../models/NotificationDelivery');

// Get current user's profile
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    // populate the user's team (schema uses `team` not `teams`)
    const user = await User.findById(userId).populate('team');
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching profile', error: error.message });
  }
};

// List all users (no password hash)
exports.listUsers = async (req, res) => {
  try {
    // schema uses `password` as the field name
    const users = await User.find().select('-password');
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error listing users', error: error.message });
  }
};

// Get alerts for the current user with preferences merged
exports.getUserAlerts = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId);

    const now = new Date();
    // Build a query that matches alerts visible to this user:
    // - alerts targeted to the user's team (Alert.targetTeams)
    // - alerts targeted to the user specifically (Alert.targetUsers)
    // - organization-wide alerts (Alert.visibilityType === 'Organization' and targetOrganization matches)
    const userTeams = user.team ? [user.team] : [];
    const query = {
      isActive: true,
      expiryTime: { $gt: now },
      $or: [
        { targetTeams: { $in: userTeams } },
        { targetUsers: userId },
        { visibilityType: 'Organization', targetOrganization: user.organization },
        { createdBy: userId }
      ]
    };

    const alerts = await Alert.find(query).populate('createdBy', 'name email').sort({ severity: -1, createdAt: -1 });

    const alertIds = alerts.map(a => a._id);
    const preferences = await UserAlertPreference.find({ user: userId, alert: { $in: alertIds } });

    const prefMap = {};
    preferences.forEach(p => { prefMap[p.alert.toString()] = p; });

    const alertsWithPreferences = alerts.map(alert => {
      const pref = prefMap[alert._id.toString()];
      return {
        ...alert.toObject(),
        isRead: pref ? !!pref.isRead : false,
        isSnoozed: pref ? !!pref.isSnoozed : false,
        snoozedUntil: pref ? pref.snoozeUntil || null : null
      };
    });

    res.json({ success: true, data: alertsWithPreferences });
  } catch (error) {
    console.error('Error fetching user alerts:', error);
    res.status(500).json({ success: false, message: 'Error fetching alerts', error: error.message });
  }
};

// Mark an alert as read for the current user
exports.markAsRead = async (req, res) => {
  try {
    const { alertId } = req.params;
    const userId = req.user.id || req.user._id;

    let preference = await UserAlertPreference.findOne({ user: userId, alert: alertId });
    if (!preference) {
      preference = new UserAlertPreference({ user: userId, alert: alertId });
    }
    preference.isRead = true;
    preference.readAt = new Date();
    await preference.save();

    await NotificationDelivery.updateMany({ user: userId, alert: alertId, status: 'sent' }, { status: 'read', readAt: new Date() });

    res.json({ success: true, message: 'Alert marked as read', data: preference });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error marking alert as read', error: error.message });
  }
};

// Mark an alert as unread
exports.markAsUnread = async (req, res) => {
  try {
    const { alertId } = req.params;
    const userId = req.user.id || req.user._id;

    const preference = await UserAlertPreference.findOne({ user: userId, alert: alertId });
    if (!preference) return res.status(404).json({ success: false, message: 'Alert preference not found' });

    preference.isRead = false;
    preference.readAt = null;
    await preference.save();

    res.json({ success: true, message: 'Alert marked as unread', data: preference });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error marking alert as unread', error: error.message });
  }
};

// Snooze an alert for the current user until end of day
exports.snoozeAlert = async (req, res) => {
  try {
    const { alertId } = req.params;
    const userId = req.user.id || req.user._id;

    let preference = await UserAlertPreference.findOne({ user: userId, alert: alertId });
    if (!preference) {
      preference = new UserAlertPreference({ user: userId, alert: alertId });
    }
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    preference.isSnoozed = true;
    preference.snoozeUntil = endOfDay;
    await preference.save();

    res.json({ success: true, message: 'Alert snoozed until end of day', data: preference });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error snoozing alert', error: error.message });
  }
};

// Get snoozed alerts for the user
exports.getSnoozedAlerts = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const snoozedPreferences = await UserAlertPreference.find({ user: userId, isSnoozed: true, snoozeUntil: { $gt: new Date() } }).populate({ path: 'alert', populate: { path: 'createdBy', select: 'name email' } });
    res.json({ success: true, data: snoozedPreferences });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching snoozed alerts', error: error.message });
  }
};
