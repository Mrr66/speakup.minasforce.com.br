import mongoose from 'mongoose'

const phoneVerificationSchema = new mongoose.Schema({
  phone: { type: String, required: true, unique: true, index: true },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0, min: 0 },
  lastSentAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { timestamps: true })

export const PhoneVerification = mongoose.model('PhoneVerification', phoneVerificationSchema)
