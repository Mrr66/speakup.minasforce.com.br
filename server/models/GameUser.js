import mongoose from 'mongoose'

const sessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  lastUsedAt: { type: Date, default: Date.now },
}, { _id: false })

const phaseResultSchema = new mongoose.Schema({
  phase: { type: Number, required: true, min: 1, max: 33 },
  mode: { type: String, enum: ['pronunciation', 'listening'], required: true },
  bestScore: { type: Number, required: true, min: 0, max: 100 },
  attempts: { type: Number, default: 1, min: 1 },
  completedAt: { type: Date, default: Date.now },
  lastPlayedAt: { type: Date, default: Date.now },
}, { _id: false })

const gameUserSchema = new mongoose.Schema({
  name: { type: String, trim: true, maxlength: 80 },
  phone: { type: String, unique: true, sparse: true, index: true },
  anonymous: { type: Boolean, default: false },
  lastAccessAt: { type: Date, default: Date.now, index: true },
  studyTimeSeconds: { type: Number, default: 0, min: 0 },
  studyActivity: {
    active: { type: Boolean, default: false },
    lastHeartbeatAt: { type: Date, default: null },
  },
  sessions: { type: [sessionSchema], default: [] },
  progress: {
    completedPhases: { type: Number, default: 0, min: 0, max: 33 },
    stars: { type: Number, default: 0, min: 0 },
    xp: { type: Number, default: 0, min: 0 },
    selectedMaster: { type: String, enum: ['helena', 'luna', 'merlin', null], default: null },
  },
  notifications: {
    welcomeSentAt: { type: Date, default: null },
    studyRemindersEnabled: { type: Boolean, default: false },
    inactivityReminderSentAt: { type: Date, default: null },
  },
  phaseResults: { type: [phaseResultSchema], default: [] },
}, { timestamps: true })

gameUserSchema.index({ 'sessions.tokenHash': 1 })
gameUserSchema.index({ anonymous: 1, 'notifications.studyRemindersEnabled': 1, lastAccessAt: 1, 'notifications.inactivityReminderSentAt': 1 })

export const GameUser = mongoose.model('GameUser', gameUserSchema)
