const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const alertController = require('../controllers/alertController');
const userController = require('../controllers/userController');
const analyticsController = require('../controllers/analyticsController');
const { authenticate, isAdmin } = require('../middleware/auth');

// ============ Auth Routes ============
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.get('/auth/me', authenticate, authController.getCurrentUser);

// ============ Admin Alert Routes ============
router.post('/admin/alerts', authenticate, isAdmin, alertController.createAlert);
router.get('/admin/alerts', authenticate, isAdmin, alertController.getAlerts);
router.get('/admin/alerts/:id', authenticate, isAdmin, alertController.getAlertById);
router.put('/admin/alerts/:id', authenticate, isAdmin, alertController.updateAlert);
router.delete('/admin/alerts/:id', authenticate, isAdmin, alertController.archiveAlert);
router.post('/admin/alerts/:id/trigger', authenticate, isAdmin, alertController.triggerAlert);

// ============ User Alert Routes ============
router.get('/user/alerts', authenticate, userController.getUserAlerts);
router.put('/user/alerts/:alertId/read', authenticate, userController.markAsRead);
router.put('/user/alerts/:alertId/unread', authenticate, userController.markAsUnread);
router.post('/user/alerts/:alertId/snooze', authenticate, userController.snoozeAlert);
router.get('/user/alerts/snoozed', authenticate, userController.getSnoozedAlerts);

// ============ Analytics Routes ============
router.get('/analytics', authenticate, isAdmin, analyticsController.getAnalytics);
router.get('/analytics/alerts/:alertId', authenticate, isAdmin, analyticsController.getAlertAnalytics);

module.exports = router;