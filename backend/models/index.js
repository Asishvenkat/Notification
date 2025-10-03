// Central model registration — require this early (e.g. in server.js)
require('./Team');
require('./User');
require('./Alert');
require('./NotificationDelivery');
require('./UserAlertPreference');

module.exports = {
  Team: require('./Team'),
  User: require('./User'),
  Alert: require('./Alert'),
  NotificationDelivery: require('./NotificationDelivery'),
  UserAlertPreference: require('./UserAlertPreference')
};
