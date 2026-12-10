const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId },
    actorModel: { type: String, default: 'System' },
    actorName: { type: String, default: 'System' },
    role: { type: String, default: 'system' },
    action: { type: String, required: true, index: true },
    description: { type: String, default: '' },
    entity: { type: String, default: '' },
    entityId: { type: String, default: '' },
    ip: { type: String, default: '' },
  },
  { timestamps: true }
);

activityLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
