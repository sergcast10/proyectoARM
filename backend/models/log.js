// models/log.js
const mongoose = require('mongoose');
 
const logSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' },
  nickname: String,
  action: String,
  timestamp: { type: Date, default: Date.now },
  ip: String,
  userAgent: String
});

module.exports = mongoose.model('log', logSchema);