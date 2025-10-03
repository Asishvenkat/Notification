const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  organization: {
    type: String,
    required: true,
    default: 'default-org'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for faster lookups
teamSchema.index({ organization: 1 });
teamSchema.index({ name: 1, organization: 1 }, { unique: true });

module.exports = mongoose.model('Team', teamSchema);