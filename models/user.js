var mongoose = require('mongoose');

var userSchema = new mongoose.Schema({
  provider: {
    type: String,
    required: true
  },
  providerId: {
    type: String,
    required: true
  },
  displayName: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

userSchema.index(
  { provider: 1, providerId: 1 },
  { unique: true }
);

module.exports = mongoose.model('User', userSchema);