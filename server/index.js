import crypto from 'node:crypto'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { GameUser } from './models/GameUser.js'
import { PhoneVerification } from './models/PhoneVerification.js'
import { startInactivityReminderScheduler } from './services/inactivityReminder.js'
import { createConversationTurn } from './services/groqConversation.js'
import { sendWhatsAppNotification } from './services/notifiqueMe.js'

dotenv.config()

const app = express()
const port = Number(process.env.API_PORT || 3001)
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:3000,https://dev_local.minasforce.com.br')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.set('trust proxy', 1)
app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('Origem não autorizada.'))
  },
}))
app.use(express.json({ limit: '64kb' }))
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 200, standardHeaders: 'draft-7', legacyHeaders: false }))

const authLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false })
const verificationLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false })
const conversationLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 40, standardHeaders: 'draft-7', legacyHeaders: false })
const normalizePhone = (value = '') => {
  let phone = String(value).replace(/\D/g, '').replace(/^0+/, '')
  if (phone.length === 10 || phone.length === 11) phone = `55${phone}`
  return phone
}
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex')
const hashVerificationCode = (phone, code) => crypto.createHmac('sha256', process.env.OTP_HASH_SECRET || process.env.NOTIFIQUE_SECRET_KEY).update(`${phone}:${code}`).digest('hex')
const createSession = () => {
  const token = crypto.randomBytes(32).toString('base64url')
  return { token, session: { tokenHash: hashToken(token) } }
}
const clampPhase = (value) => Math.min(33, Math.max(0, Number.parseInt(value, 10) || 0))
const validMaster = (value) => ['helena', 'luna', 'merlin'].includes(value) ? value : null
const publicUser = (user) => ({
  id: user.id,
  name: user.name || 'Aprendiz',
  phone: user.phone || null,
  anonymous: user.anonymous,
  studyTimeSeconds: Math.max(0, Math.floor(user.studyTimeSeconds || 0)),
  progress: user.progress,
  notifications: { studyRemindersEnabled: user.notifications?.studyRemindersEnabled === true },
  phaseResults: user.phaseResults,
  createdAt: user.createdAt,
})

const recordStudyHeartbeat = (user, active) => {
  const now = new Date()
  if (!user.studyActivity) user.studyActivity = { active: false, lastHeartbeatAt: null }
  const wasActive = user.studyActivity?.active === true
  const previousHeartbeat = user.studyActivity?.lastHeartbeatAt
  let addedSeconds = 0
  if (wasActive && previousHeartbeat) {
    const elapsedSeconds = Math.floor((now.getTime() - previousHeartbeat.getTime()) / 1000)
    // Um intervalo longo indica aba suspensa, celular bloqueado ou conexão perdida.
    addedSeconds = Math.min(90, Math.max(0, elapsedSeconds))
    user.studyTimeSeconds = Math.max(0, Number(user.studyTimeSeconds || 0)) + addedSeconds
  }
  user.studyActivity.active = active
  user.studyActivity.lastHeartbeatAt = now
  return addedSeconds
}

async function requireSession(req, res, next) {
  const authorization = req.get('authorization') || ''
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : ''
  if (!token) return res.status(401).json({ error: 'Sessão não encontrada.' })
  try {
    const tokenHash = hashToken(token)
    const user = await GameUser.findOne({ 'sessions.tokenHash': tokenHash })
    if (!user) return res.status(401).json({ error: 'Sessão inválida ou expirada.' })
    const session = user.sessions.find((item) => item.tokenHash === tokenHash)
    if (session) session.lastUsedAt = new Date()
    user.lastAccessAt = new Date()
    user.notifications.inactivityReminderSentAt = null
    await user.save()
    req.gameUser = user
    req.sessionTokenHash = tokenHash
    next()
  } catch (error) {
    next(error)
  }
}

app.get('/api/health', (_req, res) => res.json({ ok: true, database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }))

app.post('/api/auth/request-code', verificationLimiter, async (req, res, next) => {
  try {
    const phone = normalizePhone(req.body.phone)
    if (phone.length < 12 || phone.length > 13) return res.status(400).json({ error: 'Informe um telefone válido com DDD.' })
    const existing = await PhoneVerification.findOne({ phone })
    if (existing?.lastSentAt && Date.now() - existing.lastSentAt.getTime() < 60_000) {
      return res.status(429).json({ error: 'Aguarde um minuto antes de solicitar outro código.' })
    }

    const code = String(crypto.randomInt(100000, 1000000))
    await sendWhatsAppNotification(phone, `SpeakUp: seu código de confirmação é ${code}. Ele expira em 10 minutos. Não compartilhe este código.`)
    await PhoneVerification.findOneAndUpdate(
      { phone },
      {
        codeHash: hashVerificationCode(phone, code),
        attempts: 0,
        lastSentAt: new Date(),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
    res.json({ sent: true, expiresInSeconds: 600 })
  } catch (error) {
    next(error)
  }
})

app.post('/api/auth/verify-code', authLimiter, async (req, res, next) => {
  try {
    const phone = normalizePhone(req.body.phone)
    const code = String(req.body.code || '').replace(/\D/g, '')
    const name = String(req.body.name || '').trim().slice(0, 80)
    if (phone.length < 12 || phone.length > 13 || code.length !== 6) return res.status(400).json({ error: 'Telefone ou código inválido.' })
    const verification = await PhoneVerification.findOne({ phone })
    if (!verification || verification.expiresAt.getTime() < Date.now()) return res.status(400).json({ error: 'O código expirou. Solicite um novo código.' })

    const receivedHash = hashVerificationCode(phone, code)
    const validCode = crypto.timingSafeEqual(Buffer.from(receivedHash, 'hex'), Buffer.from(verification.codeHash, 'hex'))
    if (!validCode) {
      verification.attempts += 1
      if (verification.attempts >= 5) await verification.deleteOne()
      else await verification.save()
      return res.status(400).json({ error: verification.attempts >= 5 ? 'Muitas tentativas. Solicite um novo código.' : 'Código incorreto.' })
    }

    const initialCompletedPhases = clampPhase(req.body.initialCompletedPhases)
    const selectedMaster = validMaster(req.body.selectedMaster)
    const studyRemindersEnabled = req.body.studyRemindersEnabled === true
    const { token, session } = createSession()
    let user = await GameUser.findOne({ phone })
    const recovered = Boolean(user)
    if (!user && name.length < 2) return res.status(400).json({ error: 'Informe seu nome para criar o perfil.' })

    await verification.deleteOne()
    if (user) {
      user.sessions.push(session)
      if (user.sessions.length > 10) user.sessions = user.sessions.slice(-10)
      user.lastAccessAt = new Date()
      if (studyRemindersEnabled) user.notifications.studyRemindersEnabled = true
      user.notifications.inactivityReminderSentAt = null
      await user.save()
    } else {
      user = await GameUser.create({
        name,
        phone,
        anonymous: false,
        sessions: [session],
        progress: {
          completedPhases: initialCompletedPhases,
          stars: initialCompletedPhases * 3,
          xp: initialCompletedPhases * 100,
          selectedMaster,
        },
        notifications: { studyRemindersEnabled },
      })
      const newUserId = user._id
      void sendWhatsAppNotification(
        phone,
        `Bem-vindo ao SpeakUp, ${name}! ✨ Treinar conversação e escuta todos os dias é essencial para desenvolver confiança e compreender o inglês falado com naturalidade. Reserve alguns minutos por dia para ouvir, repetir e falar. A plataforma SpeakUp é livre para uso e totalmente gratuita. Aproveite sua jornada!`,
      ).then(async () => {
        await GameUser.updateOne({ _id: newUserId }, { $set: { 'notifications.welcomeSentAt': new Date() } })
      }).catch((error) => {
        console.error('[WhatsApp] Não foi possível enviar a mensagem de boas-vindas:', error.message)
      })
    }
    res.status(recovered ? 200 : 201).json({ token, recovered, user: publicUser(user) })
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ error: 'Este telefone já possui um perfil. Solicite um novo código para recuperá-lo.' })
    next(error)
  }
})

app.post('/api/auth/start', authLimiter, async (req, res, next) => {
  try {
    const anonymous = req.body.anonymous === true
    if (!anonymous) return res.status(400).json({ error: 'Confirme o telefone com o código enviado pelo WhatsApp.' })
    const initialCompletedPhases = clampPhase(req.body.initialCompletedPhases)
    const selectedMaster = validMaster(req.body.selectedMaster)
    const { token, session } = createSession()
    const user = await GameUser.create({
      name: 'Aprendiz anônimo',
      anonymous: true,
      sessions: [session],
      progress: {
        completedPhases: initialCompletedPhases,
        stars: initialCompletedPhases * 3,
        xp: initialCompletedPhases * 100,
        selectedMaster,
      },
    })
    res.status(201).json({ token, recovered: false, user: publicUser(user) })
  } catch (error) {
    next(error)
  }
})

app.get('/api/me', requireSession, async (req, res, next) => {
  try {
    await req.gameUser.save()
    res.json({ user: publicUser(req.gameUser) })
  } catch (error) {
    next(error)
  }
})

app.post('/api/activity/heartbeat', requireSession, async (req, res, next) => {
  try {
    const active = req.body.active === true
    const addedSeconds = recordStudyHeartbeat(req.gameUser, active)
    await req.gameUser.save()
    res.json({
      addedSeconds,
      studyTimeSeconds: Math.max(0, Math.floor(req.gameUser.studyTimeSeconds || 0)),
    })
  } catch (error) {
    next(error)
  }
})

app.post('/api/auth/logout', requireSession, async (req, res, next) => {
  try {
    recordStudyHeartbeat(req.gameUser, false)
    req.gameUser.sessions = req.gameUser.sessions.filter((session) => session.tokenHash !== req.sessionTokenHash)
    await req.gameUser.save()
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

app.patch('/api/me/preferences', requireSession, async (req, res, next) => {
  try {
    const changesMaster = req.body.selectedMaster !== undefined
    const changesReminders = typeof req.body.studyRemindersEnabled === 'boolean'
    if (!changesMaster && !changesReminders) return res.status(400).json({ error: 'Nenhuma preferência válida foi informada.' })
    if (changesMaster) {
      const selectedMaster = validMaster(req.body.selectedMaster)
      if (!selectedMaster) return res.status(400).json({ error: 'Mestre inválido.' })
      req.gameUser.progress.selectedMaster = selectedMaster
    }
    if (changesReminders) {
      if (req.gameUser.anonymous) return res.status(400).json({ error: 'Lembretes exigem uma conta vinculada ao telefone.' })
      req.gameUser.notifications.studyRemindersEnabled = req.body.studyRemindersEnabled
      req.gameUser.notifications.inactivityReminderSentAt = null
    }
    await req.gameUser.save()
    res.json({ user: publicUser(req.gameUser) })
  } catch (error) {
    next(error)
  }
})

app.get('/api/ranking', requireSession, async (req, res, next) => {
  try {
    const [ranking] = await GameUser.aggregate([
      {
        $set: {
          rankingPoints: {
            $add: [
              { $ifNull: ['$progress.xp', 0] },
              { $sum: { $ifNull: ['$phaseResults.bestScore', []] } },
            ],
          },
        },
      },
      {
        $setWindowFields: {
          sortBy: { rankingPoints: -1 },
          output: { position: { $documentNumber: {} } },
        },
      },
      {
        $project: {
          name: 1,
          anonymous: 1,
          progress: 1,
          rankingPoints: 1,
          position: 1,
        },
      },
      {
        $facet: {
          leaders: [{ $limit: 50 }],
          current: [{ $match: { _id: req.gameUser._id } }, { $limit: 1 }],
        },
      },
    ])

    const toEntry = (entry) => {
      const parts = String(entry.name || 'Aprendiz').trim().split(/\s+/)
      const displayName = entry.anonymous ? 'Aprendiz anônimo' : `${parts[0]}${parts[1] ? ` ${parts[1][0]}.` : ''}`
      return {
        id: String(entry._id),
        position: entry.position,
        displayName,
        anonymous: entry.anonymous,
        completedPhases: entry.progress?.completedPhases || 0,
        stars: entry.progress?.stars || 0,
        xp: entry.progress?.xp || 0,
        rankingPoints: entry.rankingPoints || 0,
      }
    }

    res.json({
      leaders: (ranking?.leaders || []).map(toEntry),
      current: ranking?.current?.[0] ? toEntry(ranking.current[0]) : null,
      totalPlayers: await GameUser.countDocuments(),
    })
  } catch (error) {
    next(error)
  }
})

app.post('/api/conversation/turn', conversationLimiter, requireSession, async (req, res) => {
  if (req.gameUser.progress.completedPhases < 33) {
    return res.status(403).json({ error: 'Conclua as 33 fases para desbloquear a conversação livre.' })
  }

  const transcript = String(req.body.transcript || '').replace(/\s+/g, ' ').trim().slice(0, 500)
  if (!transcript) return res.status(400).json({ error: 'Não foi possível compreender sua fala. Tente novamente.' })
  const alternatives = Array.isArray(req.body.alternatives) ? req.body.alternatives : []
  const history = Array.isArray(req.body.history) ? req.body.history : []
  const master = validMaster(req.body.master) || req.gameUser.progress.selectedMaster || 'helena'

  try {
    const turn = await createConversationTurn({ transcript, alternatives, history, master })
    return res.json({ turn })
  } catch (error) {
    console.error('[Groq] Não foi possível gerar a conversa:', error.message)
    return res.status(502).json({ error: 'O Mestre não conseguiu responder agora. Aguarde alguns segundos e tente novamente.' })
  }
})

app.post('/api/progress/complete-phase', requireSession, async (req, res, next) => {
  try {
    const phase = Number.parseInt(req.body.phase, 10)
    const score = Math.round(Number(req.body.score))
    const mode = req.body.mode
    if (!Number.isInteger(phase) || phase < 1 || phase > 33) return res.status(400).json({ error: 'Fase inválida.' })
    if (!Number.isFinite(score) || score < 80 || score > 100) return res.status(400).json({ error: 'A fase exige uma pontuação entre 80 e 100.' })
    if (!['pronunciation', 'listening'].includes(mode)) return res.status(400).json({ error: 'Modo de atividade inválido.' })
    if (phase > req.gameUser.progress.completedPhases + 1) return res.status(409).json({ error: 'Esta fase ainda não foi desbloqueada.' })

    const now = new Date()
    const previous = req.gameUser.phaseResults.find((result) => result.phase === phase)
    if (previous) {
      previous.bestScore = Math.max(previous.bestScore, score)
      previous.attempts += 1
      previous.mode = mode
      previous.lastPlayedAt = now
    } else {
      req.gameUser.phaseResults.push({ phase, mode, bestScore: score, attempts: 1, completedAt: now, lastPlayedAt: now })
    }

    const advanced = phase === req.gameUser.progress.completedPhases + 1
    if (advanced) req.gameUser.progress.completedPhases = phase
    req.gameUser.progress.stars = req.gameUser.progress.completedPhases * 3
    req.gameUser.progress.xp = req.gameUser.progress.completedPhases * 100
    await req.gameUser.save()
    res.json({ advanced, user: publicUser(req.gameUser) })
  } catch (error) {
    next(error)
  }
})

app.use((error, _req, res, _next) => {
  console.error('[API]', error)
  res.status(500).json({ error: 'Não foi possível concluir esta operação agora.' })
})

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI não foi configurada no arquivo .env.')
  process.exit(1)
}

mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
  .then(() => {
    app.listen(port, '0.0.0.0', () => console.log(`SpeakUp API disponível na porta ${port}.`))
    startInactivityReminderScheduler()
  })
  .catch((error) => {
    console.error('Falha ao conectar ao MongoDB:', error.message)
    process.exit(1)
  })
