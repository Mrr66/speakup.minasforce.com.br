import { GameUser } from '../models/GameUser.js'
import { sendWhatsAppNotification } from './notifiqueMe.js'

const FOUR_DAYS_MS = 4 * 24 * 60 * 60 * 1000
const DEFAULT_INTERVAL_MS = 60 * 60 * 1000
const DEFAULT_BATCH_SIZE = 25

let checking = false

const eligibleUsers = (cutoff) => ({
  anonymous: false,
  phone: { $exists: true, $nin: [null, ''] },
  'notifications.studyRemindersEnabled': true,
  'notifications.inactivityReminderSentAt': null,
  $or: [
    { lastAccessAt: { $lte: cutoff } },
    { lastAccessAt: { $exists: false }, updatedAt: { $lte: cutoff } },
  ],
})

function reminderMessage(user) {
  const firstName = String(user.name || 'aprendiz').trim().split(/\s+/)[0]
  const platformUrl = process.env.PLATFORM_URL || 'https://dev_local.minasforce.com.br/'
  return `Olá, ${firstName}! Sentimos sua falta no SpeakUp. Já se passaram 4 dias desde seu último estudo. Para desenvolver conversação e escuta em inglês, é importante praticar um pouco todos os dias. Volte hoje, continue sua jornada e não deixe seu progresso esfriar: ${platformUrl}`
}

export async function sendInactivityReminders() {
  if (checking) return { checked: false, sent: 0 }
  checking = true
  const cutoff = new Date(Date.now() - FOUR_DAYS_MS)
  const batchSize = Math.max(1, Number.parseInt(process.env.INACTIVITY_REMINDER_BATCH_SIZE || '', 10) || DEFAULT_BATCH_SIZE)
  let sent = 0

  try {
    for (let index = 0; index < batchSize; index += 1) {
      const claimedAt = new Date()
      const user = await GameUser.findOneAndUpdate(
        eligibleUsers(cutoff),
        { $set: { 'notifications.inactivityReminderSentAt': claimedAt } },
        { new: true, sort: { lastAccessAt: 1, updatedAt: 1 } },
      )
      if (!user) break

      try {
        await sendWhatsAppNotification(user.phone, reminderMessage(user))
        sent += 1
      } catch (error) {
        await GameUser.updateOne(
          { _id: user._id, 'notifications.inactivityReminderSentAt': claimedAt },
          { $set: { 'notifications.inactivityReminderSentAt': null } },
        )
        console.error(`[WhatsApp] Falha no lembrete de inatividade para ${user.id}:`, error.message)
      }
    }
    return { checked: true, sent }
  } finally {
    checking = false
  }
}

export function startInactivityReminderScheduler() {
  if (process.env.INACTIVITY_REMINDERS_ENABLED !== 'true') {
    console.log('[Lembretes] Cobranças por inatividade estão desativadas.')
    return null
  }

  const intervalMinutes = Math.max(5, Number.parseInt(process.env.INACTIVITY_REMINDER_INTERVAL_MINUTES || '', 10) || 60)
  const run = () => void sendInactivityReminders()
    .then(({ sent }) => {
      if (sent) console.log(`[Lembretes] ${sent} cobrança(s) de inatividade enviada(s).`)
    })
    .catch((error) => console.error('[Lembretes] Falha ao verificar alunos inativos:', error))

  const initialTimer = setTimeout(run, 15_000)
  initialTimer.unref()
  const interval = setInterval(run, Math.max(DEFAULT_INTERVAL_MS / 12, intervalMinutes * 60 * 1000))
  interval.unref()
  console.log(`[Lembretes] Verificação de inatividade ativa a cada ${intervalMinutes} minuto(s).`)
  return interval
}
