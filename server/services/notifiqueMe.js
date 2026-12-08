import { isValidBrazilianPhone, normalizeBrazilianPhone } from '../utils/phone.js'

const LOGIN_URL = 'https://api.notifique-me.com/api/Login/autenticar/v1'
const NOTIFICATION_URL = 'https://api.notifique-me.com/api/Notificacao/v1'

let cachedToken = ''
let cachedTokenExpiresAt = 0

function tokenExpiration(token) {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'))
    return Number(payload.exp || 0) * 1000
  } catch {
    return Date.now() + 15 * 60 * 1000
  }
}

function extractToken(data) {
  if (typeof data === 'string') return data.replace(/^"|"$/g, '')
  return data?.token || data?.accessToken || data?.access_token || data?.data?.token || data?.data?.accessToken || ''
}

async function responseData(response) {
  const text = await response.text()
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

async function authenticate() {
  if (cachedToken && cachedTokenExpiresAt > Date.now() + 60_000) return cachedToken
  const clientId = process.env.NOTIFIQUE_CLIENT_ID
  const secretKey = process.env.NOTIFIQUE_SECRET_KEY
  if (!clientId || !secretKey) throw new Error('As credenciais da API Notifique-me não foram configuradas.')

  const url = new URL(LOGIN_URL)
  url.searchParams.set('clienteId', clientId)
  url.searchParams.set('secreteKey', secretKey)
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '',
    signal: AbortSignal.timeout(15_000),
  })
  const data = await responseData(response)
  if (!response.ok) throw new Error(`Falha ao autenticar na API Notifique-me (${response.status}).`)
  const token = extractToken(data)
  if (!token) throw new Error('A API Notifique-me não retornou um token reconhecível.')
  cachedToken = token
  cachedTokenExpiresAt = tokenExpiration(token)
  return token
}

export async function sendWhatsAppNotification(phone, message) {
  const normalizedPhone = normalizeBrazilianPhone(phone)
  if (!isValidBrazilianPhone(normalizedPhone)) throw new Error('O telefone informado para o WhatsApp é inválido.')
  const token = await authenticate()
  const response = await fetch(NOTIFICATION_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      Msg: message,
      Numero: Number(normalizedPhone),
      Status: 0,
      ClienteId: process.env.NOTIFIQUE_CLIENT_ID,
    }),
    signal: AbortSignal.timeout(15_000),
  })
  const data = await responseData(response)
  if (!response.ok) {
    if (response.status === 401) {
      cachedToken = ''
      cachedTokenExpiresAt = 0
    }
    throw new Error(`Falha ao enviar a mensagem pelo WhatsApp (${response.status}).`)
  }
  return data
}
