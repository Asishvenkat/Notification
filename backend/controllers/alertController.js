const Alert = require('../models/Alert');
const notificationService = require('../services/notificationService');

// Create a new alert
exports.createAlert = async (req, res) => {
  try {
    const {
      title,
      message,
      severity,
      deliveryType,
      visibilityType,
      targetOrganization,
      targetTeams,
      targetUsers,
      reminderEnabled,
      reminderFrequencyHours,
      expiryTime
    } = req.body;

    // Validation
    if (!title || !message || !severity || !visibilityType || !expiryTime) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    const alert = new Alert({
      title,
      message,
      severity,
      deliveryType: deliveryType || 'InApp',
      visibilityType,
      targetOrganization,
      targetTeams,
      targetUsers,
      reminderEnabled: reminderEnabled !== undefined ? reminderEnabled : true,
      reminderFrequencyHours: reminderFrequencyHours || 2,
      expiryTime: new Date(expiryTime),
      createdBy: req.user._id
    });

    await alert.save();

    // Send initial notification
    await notificationService.sendAlert(alert._id, false);

    res.status(201).json({
      success: true,
      message: 'Alert created and sent successfully',
      data: alert
    });

  } catch (error) {
    console.error('Error creating alert:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating alert',
      error: error.message
    });
  }
};

// Get all alerts (with filters)
exports.getAlerts = async (req, res) => {
  try {
    const { severity, status, visibilityType, page = 1, limit = 10 } = req.query;

    const query = { isArchived: false };

    // Filter by severity
    if (severity) {
      query.severity = severity;
    }

    // Filter by status (active/expired)
    if (status === 'active') {
      query.isActive = true;
      query.expiryTime = { $gt: new Date() };
    } else if (status === 'expired') {
      query.expiryTime = { $lte: new Date() };
    }

    // Filter by visibility type
    if (visibilityType) {
      query.visibilityType = visibilityType;
    }

    const alerts = await Alert.find(query)
      .populate('createdBy', 'name email')
      .populate('targetTeams', 'name')
      .populate('targetUsers', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Alert.countDocuments(query);

    res.json({
      success: true,
      data: alerts,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching alerts',
      error: error.message
    });
  }
};

// Get single alert
exports.getAlertById = async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('targetTeams', 'name')
      .populate('targetUsers', 'name email');

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    res.json({
      success: true,
      data: alert
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching alert',
      error: error.message
    });
  }
};

// Update alert
exports.updateAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Don't allow updating certain fields
    delete updates.createdBy;
    delete updates._id;

    const alert = await Alert.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    res.json({
      success: true,
      message: 'Alert updated successfully',
      data: alert
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating alert',
      error: error.message
    });
  }
};

// Archive alert
exports.archiveAlert = async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { isArchived: true, isActive: false },
      { new: true }
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    res.json({
      success: true,
      message: 'Alert archived successfully',
      data: alert
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error archiving alert',
      error: error.message
    });
  }
};

// Manually trigger alert send (for testing)
exports.triggerAlert = async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await notificationService.sendAlert(id, false);

    res.json({
      success: true,
      message: 'Alert triggered successfully',
      data: result
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error triggering alert',
      error: error.message
    });
  }
};