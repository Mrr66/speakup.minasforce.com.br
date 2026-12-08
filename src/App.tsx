import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  Clock3,
  Crown,
  ExternalLink,
  Flame,
  Headphones,
  HelpCircle,
  Lock,
  Lightbulb,
  Link2,
  LogOut,
  Menu,
  Medal,
  MessageCircle,
  Mic,
  MicOff,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Smartphone,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  WandSparkles,
} from 'lucide-react'
import { additionalLessons, listeningLessons } from './data/lessons'

type Status = 'idle' | 'listening' | 'success' | 'retry'
type FeedbackReason = 'pronunciation' | 'missing' | 'extra' | 'order' | 'substitution'
type ActivityMode = 'pronunciation' | 'listening'
type MicrophoneStatus = 'checking' | 'prompt' | 'requesting' | 'granted' | 'denied' | 'unavailable'
type JourneyAnnouncement = { title: string; description: string; nextPhase: number | null }
type PlayerProfile = {
  id: string
  name: string
  phone: string | null
  anonymous: boolean
  studyTimeSeconds: number
  progress: { completedPhases: number; stars: number; xp: number; selectedMaster: string | null }
  notifications?: { studyRemindersEnabled: boolean }
}
type RankingEntry = {
  id: string
  position: number
  displayName: string
  anonymous: boolean
  completedPhases: number
  stars: number
  xp: number
  rankingPoints: number
}
type RankingData = { leaders: RankingEntry[]; current: RankingEntry | null; totalPlayers: number }
type ConversationCorrection = {
  explanationPortuguese: string
  correctedEnglish: string
  pronunciationPortuguese: string
}
type ConversationTurn = {
  replyEnglish: string
  questionEnglish: string
  correction: ConversationCorrection | null
}
type ConversationMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  question?: string
  correction?: ConversationCorrection | null
}

const TOTAL_PHASES = 33
const PHASE_NAMES = [
  'O Grande Iniciado',
  'Mestre Ouvinte',
  'Mestre da Conversação',
  'O Grande Ouvinte sem Fronteiras',
  'O Ensinamento de Merlin',
  'O Discípulo de Hermes',
  'A Floresta dos Encantos',
  'O Vigia das Três Muralhas',
  'O Grande Arquiteto de Sua Vida',
  'Além do Oriente',
  'O eco das palavras',
  'A chave das vogais ocultas',
  'O sussurro das clareiras',
  'O guardião do ritmo natural',
  'A ponte entre dois mundos',
  'O chamado do primeiro diálogo',
  'O espelho da pronúncia viva',
  'O tecelão de frases ágeis',
  'A bússola das expressões vivas',
  'O santuário da escuta profunda',
  'O alquimista das entonações',
  'A travessia do véu de névoa',
  'O dom da resposta imediata',
  'O conselho dos antigos oradores',
  'O andarilho sem roteiro',
  'A forja da confiança plena',
  'O decifrador de sotaques',
  'O mestre das nuances ocultas',
  'A chama da eloquência serena',
  'O senhor da própria narrativa',
  'O limiar da soberania vocal',
  'O sábio da palavra livre',
  'A coroa da voz desperta',
] as const
const TTS_ENDPOINT = import.meta.env.VITE_TTS_WS_URL
const API_ENDPOINT = import.meta.env.VITE_API_URL || '/api'
const SESSION_KEY = 'speakup-session-token'
const BACKGROUND_MUSIC_URL = `${import.meta.env.BASE_URL}audio/magic-background.mp3`
const MASTER_AVATAR_URL = `${import.meta.env.BASE_URL}images/masters`
const teachers = [
  {
    id: 'helena', name: 'Helena', role: 'Mestra da confiança', avatar: `${MASTER_AVATAR_URL}/luna.webp`, color: '#c793ff', rate: 0.88,
    theme: { accent: '#8649c7', dark: '#5b278f', glow: '#d7a9ff', background: '#21122f' },
    description: 'Paciente e acolhedora. Ideal para quem sente vergonha ou insegurança ao falar.',
    introduction: 'Olá, aprendiz. Eu sou Helena, mestra da confiança. Minha missão é ajudar você a falar inglês sem medo, com calma e respeitando o seu ritmo. Cada tentativa é uma conquista. Vamos aprender juntos.',
  },
  {
    id: 'merlin', name: 'Merlin', role: 'Mestre da fluência', avatar: `${MASTER_AVATAR_URL}/merlin.webp`, color: '#e5c76e', rate: 0.9,
    theme: { accent: '#a87820', dark: '#6e480c', glow: '#f3d979', background: '#281d0d' },
    description: 'Experiente e desafiador. Ajuda a construir precisão, coragem e fluência.',
    introduction: 'Olá, aprendiz. Eu sou Merlin, mestre da fluência. Nossa jornada será desafiadora, mas cada etapa deixará sua pronúncia mais clara e poderosa. Com prática e disciplina, você dominará a magia da conversação.',
  },
  {
    id: 'luna', name: 'Luna', role: 'Mestra da escuta', avatar: `${MASTER_AVATAR_URL}/helena.webp`, color: '#79d9df', rate: 1.04,
    theme: { accent: '#197f91', dark: '#0d5969', glow: '#83e6ee', background: '#0d2731' },
    description: 'Atenta e curiosa. Ensina a perceber sons, ritmos e detalhes da fala natural.',
    introduction: 'Olá, eu sou Luna, mestra da escuta. Vou treinar seus ouvidos para reconhecer os sons, o ritmo e as palavras escondidas no inglês falado. Escute com atenção, porque cada som revela uma pista.',
  },
]
const phaseRate = (phase: number) => Math.min(0.95, Number((0.65 + (phase - 1) * (0.3 / 32)).toFixed(2)))
const masterSpeechRate = (masterId: string, language: 'pt-BR' | 'en-US' | 'en-GB', requestedRate: number) =>
  masterId === 'helena' && language === 'pt-BR' ? Math.max(0.5, Number((requestedRate * 0.84).toFixed(2))) : requestedRate
const phaseRealm = (phase: number) => phase <= 11 ? 'Floresta dos Sussurros' : phase <= 22 ? 'Biblioteca Encantada' : 'Torre da Fluência'
const phaseName = (phase: number) => PHASE_NAMES[phase - 1] || `Fase ${phase}`
const normalizeStudyTime = (value: unknown) => {
  const seconds = Number(value)
  return Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
}
const formatStudyTime = (totalSeconds: unknown = 0) => {
  const safeSeconds = normalizeStudyTime(totalSeconds)
  if (safeSeconds < 60) return `${safeSeconds}s`
  const totalMinutes = Math.floor(safeSeconds / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${totalMinutes}min`
  return minutes ? `${hours}h ${minutes}min` : `${hours}h`
}
const activityModeForPhase = (phase: number): ActivityMode => phase % 2 === 0 ? 'listening' : 'pronunciation'
const phaseIntroduction = (phase: number, translation: string, mode: ActivityMode) => mode === 'pronunciation'
  ? `Boas-vindas! Esta é a etapa número ${phase}. Hoje, você vai aprender uma expressão muito usada no dia a dia. Em português, ela significa: ${translation} Primeiro, escute com atenção. Depois, pratique cada palavra e os blocos da expressão. Quando estiver pronto, fale tudo até o final. Para concluir esta etapa, você precisa atingir pelo menos oitenta por cento de clareza.`
  : `Boas-vindas! Esta é a etapa número ${phase}. Hoje, você vai treinar a escuta e a tradução por voz. Eu vou falar uma expressão em inglês. Escute com atenção e responda, em português, o que ela significa. Você precisa atingir pelo menos oitenta por cento de precisão para concluir esta etapa.`
const exerciseInstructions = (mode: ActivityMode) => mode === 'pronunciation'
  ? 'Nesta atividade, primeiro ouça a expressão completa. Se precisar, treine cada bloco separadamente. Depois, toque no microfone e repita em inglês. Eu vou analisar sua fala e ajudar você.'
  : 'Nesta atividade, escute a expressão em inglês sem ler a tradução. Depois, toque no microfone e diga, em português, o que você entendeu. Se precisar, peça uma dica ou ouça novamente mais devagar.'
const normalizeTeacherId = (saved: string | null) => saved === 'emma' ? 'helena' : saved === 'arthur' ? 'merlin' : teachers.some((teacher) => teacher.id === saved) ? saved! : 'helena'

async function apiRequest<T>(path: string, options: RequestInit = {}, token = localStorage.getItem(SESSION_KEY)): Promise<T> {
  const response = await fetch(`${API_ENDPOINT}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'Não foi possível conectar ao servidor do jogo.')
  return data as T
}

const lessons = [
  {
    text: 'I would like a cup of coffee, please.',
    translation: 'Eu gostaria de uma xícara de café, por favor.',
    wordTranslations: ['eu', 'gostaria', 'gosto / gostaria', 'uma', 'xícara', 'de', 'café', 'por favor'],
    chunks: ['I would like', 'a cup of coffee', 'please'],
    pronunciation: 'ai wud láik a câp ov có-fi, plíz', tip: 'Conecte “would like” como um único bloco sonoro.', tipSpeech: 'Conecte o início da expressão como um único bloco sonoro, sem fazer pausa entre as palavras.', focus: 'would like',
    translationVariants: ['Eu gostaria de uma xícara de café, por favor.', 'Gostaria de uma xícara de café, por favor.', 'Eu queria uma xícara de café, por favor.', 'Eu gostaria de um café, por favor.', 'Eu quero uma xícara de café, por favor.', 'Queria um café, por favor.', 'Quero um café, por favor.', 'Me vê um café, por favor.'],
    listeningContext: 'Uma situação comum ao fazer um pedido em uma cafeteria.', listeningKeywords: ['coffee', 'please'], listeningTipSpeech: 'Imagine que você está fazendo um pedido educado em uma cafeteria. Preste atenção nas palavras que indicam a bebida e a gentileza do pedido.',
  },
  {
    text: 'Could you tell me where the station is?',
    translation: 'Você poderia me dizer onde fica a estação?',
    wordTranslations: ['poderia', 'você', 'dizer', 'me', 'onde', 'a', 'estação', 'fica'],
    chunks: ['Could you tell me', 'where the station is'],
    pronunciation: 'cudju tél mi uér dhâ stêi-shân iz', tip: 'O “could you” costuma soar como “couldja” na fala natural.', tipSpeech: 'No início da pergunta, as duas primeiras palavras se unem na fala natural. Escute e repita o bloco completo.', focus: 'could you',
    translationVariants: ['Você poderia me dizer onde fica a estação?', 'Poderia me dizer onde fica a estação?', 'Você pode me dizer onde é a estação?', 'Onde fica a estação?', 'Onde é a estação?', 'Onde está a estação?', 'Você poderia dizer onde está a estação?', 'Pode me informar onde fica a estação?'],
    listeningContext: 'Uma pergunta educada para pedir informação sobre um lugar.', listeningKeywords: ['where', 'station'], listeningTipSpeech: 'A expressão é uma pergunta educada para localizar um lugar. Preste atenção na palavra que indica onde e no local mencionado no final.',
  },
  {
    text: 'I have been studying English for six months.',
    translation: 'Eu estudo inglês há seis meses.',
    wordTranslations: ['eu', 'tenho', 'estado / sido', 'estudando', 'inglês', 'por / há', 'seis', 'meses'],
    chunks: ['I have been studying', 'English', 'for six months'],
    pronunciation: 'ai hév bin stâ-di-in ínglish fâr síks mânths', tip: 'Dê ênfase a “studying” e “six months”.', tipSpeech: 'Dê mais força ao verbo principal e ao trecho que informa há quanto tempo você estuda.', focus: 'studying',
    translationVariants: ['Eu estudo inglês há seis meses.', 'Estou estudando inglês há seis meses.', 'Eu venho estudando inglês há seis meses.', 'Faz seis meses que eu estudo inglês.', 'Estudo inglês faz seis meses.', 'Estudo inglês há meio ano.', 'Eu estudo inglês faz meio ano.', 'Estou estudando inglês faz seis meses.', 'Já faz seis meses que estudo inglês.'],
    listeningContext: 'Uma pessoa conta há quanto tempo estuda inglês.', listeningKeywords: ['studying English', 'six months'], listeningTipSpeech: 'A pessoa está falando sobre seus estudos e menciona uma duração. Preste atenção no idioma e na quantidade de meses.',
  },
]

lessons.push(...additionalLessons)

const numberWords: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
  onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezassete: 17, dezessete: 17,
  dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70,
  oitenta: 80, noventa: 90, cem: 100, cento: 100,
}
const englishTens = new Set(['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'])
const portugueseTens = new Set(['vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'])
const unitWords = new Set(['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'um', 'uma', 'dois', 'duas', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'])
const recognitionArtifactWords = new Set(['a', 'an', 'the', 'is', 'are', 'to', 'of', 'for', 'and'])

function normalizeNumbers(text: string) {
  const words = text.split(' ').filter(Boolean)
  const normalized: string[] = []
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index]
    const next = words[index + 1]
    const afterNext = words[index + 2]
    if (englishTens.has(word) && unitWords.has(next) && numberWords[next] < 10) {
      normalized.push(String(numberWords[word] + numberWords[next]))
      index += 1
    } else if (portugueseTens.has(word) && next === 'e' && unitWords.has(afterNext) && numberWords[afterNext] < 10) {
      normalized.push(String(numberWords[word] + numberWords[afterNext]))
      index += 2
    } else {
      normalized.push(numberWords[word] === undefined ? word : String(numberWords[word]))
    }
  }
  return normalized.join(' ')
}

const normalize = (text: string) => normalizeNumbers(text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim())

const enterLearningFullscreen = async () => {
  if (document.fullscreenElement || !document.documentElement.requestFullscreen) return
  try {
    await document.documentElement.requestFullscreen()
  } catch (error) {
    console.warn('[Tela cheia] O navegador não autorizou a entrada.', error)
  }
}

const leaveLearningFullscreen = async () => {
  if (!document.fullscreenElement || !document.exitFullscreen) return
  try {
    await document.exitFullscreen()
  } catch (error) {
    console.warn('[Tela cheia] Não foi possível sair automaticamente.', error)
  }
}

function wordDifference(source: string[], reference: string[]) {
  const remaining = [...source]
  return reference.filter((word) => {
    const matchIndex = remaining.indexOf(word)
    if (matchIndex < 0) return true
    remaining.splice(matchIndex, 1)
    return false
  })
}

function wordEditDistance(spoken: string[], target: string[]) {
  const previous = Array.from({ length: target.length + 1 }, (_, index) => index)
  for (let spokenIndex = 1; spokenIndex <= spoken.length; spokenIndex += 1) {
    const current = [spokenIndex]
    for (let targetIndex = 1; targetIndex <= target.length; targetIndex += 1) {
      const substitutionCost = spoken[spokenIndex - 1] === target[targetIndex - 1] ? 0 : 1
      current[targetIndex] = Math.min(
        current[targetIndex - 1] + 1,
        previous[targetIndex] + 1,
        previous[targetIndex - 1] + substitutionCost,
      )
    }
    previous.splice(0, previous.length, ...current)
  }
  return previous[target.length]
}

function removeLikelyRecognitionArtifact(spoken: string[], target: string[]) {
  for (let index = 0; index < spoken.length; index += 1) {
    const word = spoken[index]
    if (!recognitionArtifactWords.has(word)) continue
    const spokenOccurrences = spoken.filter((candidate) => candidate === word).length
    const targetOccurrences = target.filter((candidate) => candidate === word).length
    if (spokenOccurrences <= targetOccurrences) continue
    const candidate = spoken.filter((_, candidateIndex) => candidateIndex !== index)
    if (candidate.length === target.length && candidate.every((candidateWord, candidateIndex) => candidateWord === target[candidateIndex])) {
      return { words: candidate, ignoredArtifacts: [word] }
    }
  }
  return { words: spoken, ignoredArtifacts: [] as string[] }
}

function pronunciationMatch(spoken: string, target: string) {
  const rawSpokenWords = normalize(spoken).split(' ').filter(Boolean)
  const targetWords = normalize(target).split(' ').filter(Boolean)
  const { words: spokenWords, ignoredArtifacts } = removeLikelyRecognitionArtifact(rawSpokenWords, targetWords)
  const missing = wordDifference(spokenWords, targetWords)
  const extra = wordDifference(targetWords, spokenWords)
  const complete = spokenWords.length === targetWords.length && spokenWords.every((word, index) => word === targetWords[index])
  const distance = wordEditDistance(spokenWords, targetWords)
  const score = Math.max(0, Math.round((1 - distance / Math.max(spokenWords.length, targetWords.length, 1)) * 100))
  const issue: FeedbackReason = complete
    ? 'pronunciation'
    : missing.length && extra.length
      ? 'substitution'
      : missing.length
        ? 'missing'
        : extra.length
          ? 'extra'
          : 'order'
  return { score, complete, issue, missing, extra, ignoredArtifacts }
}

function missedWords(spoken: string, target: string) {
  return pronunciationMatch(spoken, target).missing
}

function pronunciationIssueTitle(issue: FeedbackReason, score: number, fallback: string) {
  if (score < 80 || issue === 'pronunciation') return fallback
  if (issue === 'missing') return 'Boa clareza, mas faltou uma palavra'
  if (issue === 'extra') return 'Boa clareza, mas houve uma palavra extra'
  if (issue === 'substitution') return 'Boa clareza, mas uma palavra foi trocada'
  return 'Boa clareza, mas corrija a ordem'
}

function pronunciationRejectionOpening(teacherId: string, score: number, issue: FeedbackReason, missing: string[], extra: string[]) {
  if (score < 20) {
    if (teacherId === 'merlin') return `Atenção. ${score} por cento está muito abaixo do nível exigido. Pare, escute cada palavra com disciplina e só tente novamente depois de compreender a expressão completa.`
    if (teacherId === 'luna') return `Atenção. Com ${score} por cento, você precisa escutar com muito mais cuidado. Concentre-se em cada palavra antes de tentar novamente.`
    return `Vamos redobrar a atenção. Você alcançou apenas ${score} por cento. Escute palavra por palavra e tente novamente somente quando reconhecer a expressão completa.`
  }
  const tone = teacherId === 'merlin'
    ? `Atenção. Sua clareza foi de ${score} por cento, mas a fase não será aprovada`
    : teacherId === 'luna'
      ? `Eu ouvi ${score} por cento de clareza, mas ainda não posso aprovar a fase`
      : `Você atingiu ${score} por cento de clareza. Foi uma boa tentativa, mas ainda não posso aprovar a fase`
  if (issue === 'missing') return `${tone}, porque ${missing.length === 1 ? 'faltou uma palavra obrigatória' : 'faltaram palavras obrigatórias'}.`
  if (issue === 'extra') return `${tone}, porque ${extra.length === 1 ? 'uma palavra foi repetida ou acrescentada' : 'algumas palavras foram repetidas ou acrescentadas'}.`
  if (issue === 'substitution') return `${tone}, porque ${missing.length === 1 ? 'uma palavra foi trocada por outra' : 'algumas palavras foram trocadas por outras'}.`
  return `${tone}, porque as palavras ficaram fora da ordem correta.`
}

function translationMatch(spoken: string, variants: string[]) {
  const spokenWords = normalize(spoken).split(' ').filter(Boolean)
  const matches = variants.map((variant) => {
    const expectedWords = normalize(variant).split(' ').filter(Boolean)
    const hits = expectedWords.filter((word) => spokenWords.includes(word)).length
    const recall = expectedWords.length ? hits / expectedWords.length : 0
    const precision = spokenWords.length ? hits / spokenWords.length : 0
    return {
      score: Math.round((recall * 0.8 + precision * 0.2) * 100),
      target: variant,
      missing: expectedWords.filter((word) => !spokenWords.includes(word)),
    }
  })
  return matches.reduce((best, match) => match.score > best.score ? match : best, matches[0] || { score: 0, target: variants[0] || '', missing: [] as string[] })
}

function pronunciationFeedback(teacherId: string, score: number) {
  const level = score < 20 ? 'critical' : score < 40 ? 'beginning' : score < 60 ? 'developing' : score < 75 ? 'progressing' : 'close'
  const feedback = {
    helena: {
      critical: { title: 'Pare e preste muita atenção', opening: 'Precisamos de muito mais atenção. Você reconheceu menos de vinte por cento. Escute cada palavra com cuidado antes de falar novamente.' },
      beginning: { title: 'Vamos tentar com calma', opening: 'Tudo bem. Esta foi uma primeira tentativa, e ainda temos bastante espaço para melhorar.' },
      developing: { title: 'Bom começo — continue', opening: 'Bom começo. Eu reconheci uma parte do que você disse, mas ainda precisamos praticar alguns sons.' },
      progressing: { title: 'Você está avançando', opening: 'Você está avançando. Boa parte da expressão já ficou clara, mas ainda faltam alguns ajustes.' },
      close: { title: 'Quase lá — mais uma vez', opening: 'Quase lá. Você já acertou a maior parte. Vamos ajustar os últimos detalhes com calma.' },
    },
    luna: {
      critical: { title: 'Escute antes de tentar novamente', opening: 'Você precisa escutar com muito mais atenção. Menos de vinte por cento da expressão ficou clara. Identifique cada palavra antes da próxima tentativa.' },
      beginning: { title: 'Vamos ouvir novamente', opening: 'Eu reconheci alguns sons, mas a expressão ainda não ficou clara. Vamos escutar com mais atenção.' },
      developing: { title: 'Ajuste os sons principais', opening: 'Algumas palavras ficaram claras, enquanto outras ainda precisam de atenção.' },
      progressing: { title: 'Faltam alguns ajustes', opening: 'Sua fala está ficando mais clara. Agora, precisamos corrigir os sons que ainda se perderam.' },
      close: { title: 'Muito perto — ajuste os detalhes', opening: 'Você está muito perto. Escute os últimos detalhes e mantenha o ritmo até o final.' },
    },
    merlin: {
      critical: { title: 'Atenção: essa tentativa não basta', opening: 'Pare. Esta tentativa ficou abaixo de vinte por cento e está muito distante do aceitável. Escute cada palavra com disciplina e não tente adivinhar a expressão.' },
      beginning: { title: 'Ainda não está correto', opening: 'Esta tentativa ainda está distante do nível exigido. Escute com atenção e refaça a expressão completa.' },
      developing: { title: 'É preciso mais precisão', opening: 'Você acertou uma parte, mas ainda falta precisão. Concentre-se em cada bloco antes de tentar novamente.' },
      progressing: { title: 'Progresso, mas ainda não basta', opening: 'Houve progresso, mas a pronúncia ainda não atingiu o nível necessário.' },
      close: { title: 'Está perto, mas ainda não foi aprovado', opening: 'Você está perto do objetivo, mas ainda não alcançou o nível exigido. Corrija os últimos detalhes.' },
    },
  }
  const teacherFeedback = feedback[teacherId as keyof typeof feedback] || feedback.helena
  return teacherFeedback[level]
}

function translationFeedback(teacherId: string, score: number) {
  const level = score < 20 ? 'critical' : score < 40 ? 'beginning' : score < 60 ? 'developing' : score < 75 ? 'progressing' : 'close'
  const feedback = {
    helena: {
      critical: { title: 'Pare e escute com atenção', opening: 'Precisamos redobrar a atenção. Você compreendeu menos de vinte por cento da mensagem. Escute cada palavra antes de responder novamente.' },
      beginning: { title: 'Vamos ouvir com calma', opening: 'Tudo bem. Você reconheceu apenas uma pequena parte do sentido. Vamos ouvir novamente com calma.' },
      developing: { title: 'Você captou uma parte', opening: 'Bom começo. Você entendeu parte da mensagem, mas ainda faltam informações importantes.' },
      progressing: { title: 'O sentido está aparecendo', opening: 'Você compreendeu boa parte da mensagem. Agora, ajuste os detalhes da tradução.' },
      close: { title: 'Quase lá — refine a tradução', opening: 'Quase lá. O sentido principal está correto. Falta apenas deixar a tradução mais completa.' },
    },
    luna: {
      critical: { title: 'Concentre-se nas palavras', opening: 'Menos de vinte por cento da mensagem foi reconhecida. Agora, escute com atenção total e procure identificar as palavras principais.' },
      beginning: { title: 'Escute as palavras-chave', opening: 'Poucos elementos da mensagem foram identificados. Vamos procurar as palavras-chave.' },
      developing: { title: 'Parte da mensagem foi reconhecida', opening: 'Você reconheceu alguns elementos, mas ainda precisa conectar melhor as informações.' },
      progressing: { title: 'Boa compreensão parcial', opening: 'A ideia principal começou a aparecer. Escute novamente para recuperar os detalhes restantes.' },
      close: { title: 'Muito perto da tradução completa', opening: 'Você entendeu quase toda a mensagem. Falta apenas um pequeno ajuste de significado.' },
    },
    merlin: {
      critical: { title: 'Resposta muito distante do esperado', opening: 'Atenção. Menos de vinte por cento não é suficiente. Pare de tentar adivinhar, escute cada palavra com disciplina e só então formule sua resposta.' },
      beginning: { title: 'A tradução ainda está distante', opening: 'A resposta ainda está distante do significado correto. Concentre-se nas palavras principais.' },
      developing: { title: 'Compreensão insuficiente', opening: 'Você identificou parte da mensagem, mas a tradução ainda não é precisa o bastante.' },
      progressing: { title: 'Bom avanço, mas faltam elementos', opening: 'Houve avanço, porém informações importantes ainda ficaram de fora da tradução.' },
      close: { title: 'Está perto, mas falta precisão', opening: 'Você está perto do significado correto, mas a tradução ainda não atingiu o nível exigido.' },
    },
  }
  const teacherFeedback = feedback[teacherId as keyof typeof feedback] || feedback.helena
  return teacherFeedback[level]
}

function App() {
  const [showJourney, setShowJourney] = useState(true)
  const [showIntroduction, setShowIntroduction] = useState(false)
  const [currentPhase, setCurrentPhase] = useState(1)
  const [completedPhases, setCompletedPhases] = useState(() => Number(localStorage.getItem('speakup-completed') || 0))
  const [teacherId, setTeacherId] = useState(() => normalizeTeacherId(localStorage.getItem('speakup-teacher')))
  const [hasChosenTeacher, setHasChosenTeacher] = useState(() => {
    const saved = localStorage.getItem('speakup-teacher')
    return saved === 'emma' || saved === 'arthur' || teachers.some((teacher) => teacher.id === saved)
  })
  const [ttsStatus, setTtsStatus] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle')
  const [lessonIndex, setLessonIndex] = useState(0)
  const [status, setStatus] = useState<Status>('idle')
  const [feedbackReason, setFeedbackReason] = useState<FeedbackReason>('pronunciation')
  const [transcript, setTranscript] = useState('')
  const [score, setScore] = useState(0)
  const [listeningErrorCount, setListeningErrorCount] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(0.65)
  const [activeWord, setActiveWord] = useState<number | null>(null)
  const [showExerciseTip, setShowExerciseTip] = useState(false)
  const [showExerciseMasterPicker, setShowExerciseMasterPicker] = useState(false)
  const [magicPracticeTheme, setMagicPracticeTheme] = useState(() => localStorage.getItem('speakup-magic-practice-theme') === 'true')
  const [journeyAnnouncement, setJourneyAnnouncement] = useState<JourneyAnnouncement | null>(null)
  const [isMainMenuOpen, setIsMainMenuOpen] = useState(false)
  const [musicMuted, setMusicMuted] = useState(() => localStorage.getItem('speakup-music-muted') === 'true')
  const [shareStatus, setShareStatus] = useState('')
  const [playerStatus, setPlayerStatus] = useState<'loading' | 'required' | 'ready'>(() => localStorage.getItem(SESSION_KEY) ? 'loading' : 'required')
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile | null>(null)
  const [playerName, setPlayerName] = useState('')
  const [playerPhone, setPlayerPhone] = useState('')
  const [studyRemindersEnabled, setStudyRemindersEnabled] = useState(false)
  const [verificationCode, setVerificationCode] = useState('')
  const [verificationStep, setVerificationStep] = useState<'identity' | 'code'>('identity')
  const [playerError, setPlayerError] = useState('')
  const [playerBusy, setPlayerBusy] = useState(false)
  const [progressSyncError, setProgressSyncError] = useState('')
  const [progressSyncing, setProgressSyncing] = useState(false)
  const [showRanking, setShowRanking] = useState(false)
  const [rankingData, setRankingData] = useState<RankingData | null>(null)
  const [rankingLoading, setRankingLoading] = useState(false)
  const [rankingError, setRankingError] = useState('')
  const [rankingNextPhase, setRankingNextPhase] = useState<number | null>(null)
  const [microphoneStatus, setMicrophoneStatus] = useState<MicrophoneStatus>('checking')
  const [microphoneIssue, setMicrophoneIssue] = useState('')
  const [showFreeMode, setShowFreeMode] = useState(false)
  const [conversationMessages, setConversationMessages] = useState<ConversationMessage[]>([])
  const [conversationStatus, setConversationStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle')
  const [conversationTranscript, setConversationTranscript] = useState('')
  const [conversationError, setConversationError] = useState('')
  const [conversationMicrophoneMuted, setConversationMicrophoneMuted] = useState(false)
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const transcriptRef = useRef('')
  const recognitionCandidatesRef = useRef<string[]>([])
  const finalRecognitionCandidatesRef = useRef<string[]>([])
  const recognitionSilenceTimerRef = useRef<number | null>(null)
  const conversationHandledRef = useRef(false)
  const conversationSequenceRef = useRef(0)
  const conversationMicrophoneMutedRef = useRef(false)
  const conversationAutoListenRef = useRef(false)
  const conversationEndRef = useRef<HTMLDivElement | null>(null)
  const evaluationHandledRef = useRef(false)
  const lastFeedbackRef = useRef('')
  const attemptRef = useRef(0)
  const exerciseSequenceRef = useRef(0)
  const ttsPlaybackIdRef = useRef(0)
  const ttsSocketRef = useRef<WebSocket | null>(null)
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null)
  const ttsResolveRef = useRef<(() => void) | null>(null)
  const musicAudioRef = useRef<HTMLAudioElement | null>(null)
  const musicAudioContextRef = useRef<AudioContext | null>(null)
  const musicGainRef = useRef<GainNode | null>(null)
  const musicTargetVolumeRef = useRef(0.15)
  const activityMode = activityModeForPhase(currentPhase)
  const lesson = activityMode === 'listening'
    ? listeningLessons[Math.max(0, Math.floor(currentPhase / 2) - 1)]
    : lessons[lessonIndex]
  const selectedTeacher = teachers.find((teacher) => teacher.id === teacherId) || teachers[0]
  const currentPronunciationMatch = pronunciationMatch(transcript, lesson.text)
  const currentMissedWords = currentPronunciationMatch.missing
  const currentExtraWords = currentPronunciationMatch.extra
  const currentFeedback = activityMode === 'pronunciation' ? pronunciationFeedback(teacherId, score) : translationFeedback(teacherId, score)
  const supported = useMemo(() => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition), [])

  useEffect(() => {
    let active = true
    let permission: PermissionStatus | null = null

    const updatePermission = () => {
      if (!active || !permission) return
      setMicrophoneStatus(permission.state === 'granted' ? 'granted' : permission.state === 'denied' ? 'denied' : 'prompt')
      if (permission.state !== 'denied') setMicrophoneIssue('')
    }

    const checkPermission = async () => {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        if (active) {
          setMicrophoneStatus('unavailable')
          setMicrophoneIssue('O microfone exige uma conexão segura HTTPS e um navegador atualizado.')
        }
        return
      }
      if (!supported) {
        if (active) {
          setMicrophoneStatus('unavailable')
          setMicrophoneIssue('Este navegador não oferece reconhecimento de voz. Abra o SpeakUp no Chrome ou Edge.')
        }
        return
      }

      try {
        permission = await navigator.permissions.query({ name: 'microphone' as PermissionName })
        updatePermission()
        permission.addEventListener('change', updatePermission)
      } catch {
        // Safari/iOS não expõe sempre a permissão pelo Permissions API.
        if (active) setMicrophoneStatus('prompt')
      }
    }

    void checkPermission()
    return () => {
      active = false
      permission?.removeEventListener('change', updatePermission)
    }
  }, [supported])

  const requestMicrophoneAccess = async () => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setMicrophoneStatus('unavailable')
      setMicrophoneIssue('Abra o SpeakUp pelo endereço HTTPS para permitir o microfone.')
      return
    }
    if (!supported) {
      setMicrophoneStatus('unavailable')
      setMicrophoneIssue('Use o Chrome ou Edge para acessar o reconhecimento de voz.')
      return
    }

    setMicrophoneStatus('requesting')
    setMicrophoneIssue('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      stream.getTracks().forEach((track) => track.stop())
      setMicrophoneStatus('granted')
    } catch (error) {
      const errorName = error instanceof DOMException ? error.name : ''
      if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
        setMicrophoneStatus('unavailable')
        setMicrophoneIssue('Nenhum microfone foi encontrado. Conecte ou ative um microfone e tente novamente.')
      } else if (errorName === 'NotReadableError' || errorName === 'TrackStartError') {
        setMicrophoneStatus('denied')
        setMicrophoneIssue('O microfone está sendo usado por outro aplicativo. Feche-o e tente novamente.')
      } else {
        setMicrophoneStatus('denied')
        setMicrophoneIssue('O acesso foi bloqueado pelo navegador. Libere o microfone nas permissões do site.')
      }
    }
  }

  const applyPlayerProfile = (profile: PlayerProfile) => {
    setPlayerProfile({ ...profile, studyTimeSeconds: normalizeStudyTime(profile.studyTimeSeconds) })
    setCompletedPhases(profile.progress.completedPhases)
    localStorage.setItem('speakup-completed', String(profile.progress.completedPhases))
    if (profile.progress.selectedMaster) {
      const master = normalizeTeacherId(profile.progress.selectedMaster)
      setTeacherId(master)
      setHasChosenTeacher(true)
      localStorage.setItem('speakup-teacher', master)
    }
    setPlayerStatus('ready')
  }

  useEffect(() => {
    const token = localStorage.getItem(SESSION_KEY)
    if (!token) return
    let cancelled = false
    void apiRequest<{ user: PlayerProfile }>('/me', {}, token)
      .then(({ user }) => { if (!cancelled) applyPlayerProfile(user) })
      .catch(() => {
        if (cancelled) return
        localStorage.removeItem(SESSION_KEY)
        setPlayerError('Sua sessão terminou. Informe o telefone para recuperar sua jornada ou jogue anonimamente.')
        setPlayerStatus('required')
      })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (playerStatus !== 'ready') return
    const token = localStorage.getItem(SESSION_KEY)
    if (!token) return
    let disposed = false

    const heartbeat = async (active: boolean) => {
      try {
        const result = await apiRequest<{ studyTimeSeconds: number }>('/activity/heartbeat', {
          method: 'POST',
          body: JSON.stringify({ active }),
        }, token)
        if (!disposed) {
          setPlayerProfile((profile) => profile ? {
            ...profile,
            studyTimeSeconds: Math.max(
              normalizeStudyTime(profile.studyTimeSeconds),
              normalizeStudyTime(result.studyTimeSeconds),
            ),
          } : profile)
        }
      } catch (error) {
        console.error('[Tempo de estudo] Não foi possível sincronizar a atividade.', error)
      }
    }

    const finishActivePeriod = () => {
      void fetch(`${API_ENDPOINT}/activity/heartbeat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ active: false }),
        keepalive: true,
      }).catch(() => { /* A próxima atividade corrige um pulso interrompido. */ })
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void heartbeat(true)
      else finishActivePeriod()
    }

    void heartbeat(document.visibilityState === 'visible')
    const clock = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      setPlayerProfile((profile) => profile ? {
        ...profile,
        studyTimeSeconds: normalizeStudyTime(profile.studyTimeSeconds) + 1,
      } : profile)
    }, 1_000)
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void heartbeat(true)
    }, 60_000)
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('pagehide', finishActivePeriod)

    return () => {
      disposed = true
      window.clearInterval(clock)
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('pagehide', finishActivePeriod)
      if (document.visibilityState === 'visible') finishActivePeriod()
    }
  }, [playerStatus])

  const acceptPlayerSession = (response: { token: string; user: PlayerProfile }) => {
    localStorage.setItem(SESSION_KEY, response.token)
    applyPlayerProfile(response.user)
    setVerificationCode('')
    setVerificationStep('identity')
  }

  const startPlayerSession = async (anonymous: boolean) => {
    setPlayerError('')
    setPlayerBusy(true)
    try {
      const savedMaster = localStorage.getItem('speakup-teacher')
      const response = await apiRequest<{ token: string; recovered: boolean; user: PlayerProfile }>('/auth/start', {
        method: 'POST',
        body: JSON.stringify({
          anonymous,
          name: anonymous ? undefined : playerName,
          phone: anonymous ? undefined : playerPhone,
          initialCompletedPhases: Number(localStorage.getItem('speakup-completed') || 0),
          selectedMaster: savedMaster ? normalizeTeacherId(savedMaster) : null,
        }),
      }, null)
      acceptPlayerSession(response)
    } catch (error) {
      setPlayerError(error instanceof Error ? error.message : 'Não foi possível iniciar sua jornada.')
    } finally {
      setPlayerBusy(false)
    }
  }

  const requestVerificationCode = async () => {
    setPlayerError('')
    setPlayerBusy(true)
    try {
      await apiRequest<{ sent: boolean; expiresInSeconds: number }>('/auth/request-code', {
        method: 'POST',
        body: JSON.stringify({ phone: playerPhone }),
      }, null)
      setVerificationCode('')
      setVerificationStep('code')
    } catch (error) {
      setPlayerError(error instanceof Error ? error.message : 'Não foi possível enviar o código pelo WhatsApp.')
    } finally {
      setPlayerBusy(false)
    }
  }

  const verifyPhoneCode = async () => {
    setPlayerError('')
    setPlayerBusy(true)
    try {
      const savedMaster = localStorage.getItem('speakup-teacher')
      const response = await apiRequest<{ token: string; recovered: boolean; user: PlayerProfile }>('/auth/verify-code', {
        method: 'POST',
        body: JSON.stringify({
          name: playerName,
          phone: playerPhone,
          code: verificationCode,
          initialCompletedPhases: Number(localStorage.getItem('speakup-completed') || 0),
          selectedMaster: savedMaster ? normalizeTeacherId(savedMaster) : null,
          studyRemindersEnabled,
        }),
      }, null)
      acceptPlayerSession(response)
    } catch (error) {
      setPlayerError(error instanceof Error ? error.message : 'Não foi possível confirmar o código.')
    } finally {
      setPlayerBusy(false)
    }
  }

  const stopTTS = useCallback(() => {
    // Invalida tambem callbacks que ja estavam na fila do WebSocket antigo.
    // Fechar o socket e pausar o audio, sozinhos, nao impedem um onmessage
    // atrasado de criar outro elemento de audio depois da troca de tela.
    ttsPlaybackIdRef.current += 1
    const socket = ttsSocketRef.current
    ttsSocketRef.current = null
    socket?.close()
    const audio = ttsAudioRef.current
    ttsAudioRef.current = null
    if (audio) {
      audio.onended = null
      audio.onerror = null
      audio.pause()
      audio.src = ''
    }
    const resolveCurrentTTS = ttsResolveRef.current
    ttsResolveRef.current = null
    resolveCurrentTTS?.()
    setTtsStatus('idle')
  }, [])

  const playTTS = useCallback((text: string, rate = 1, language: 'pt-BR' | 'en-US' | 'en-GB' = 'pt-BR', masterId = teacherId) => new Promise<void>((resolve) => {
    stopTTS()
    const playbackId = ttsPlaybackIdRef.current
    const isCurrentPlayback = () => ttsPlaybackIdRef.current === playbackId
    ttsResolveRef.current = resolve
    setTtsStatus('loading')
    const socket = new WebSocket(TTS_ENDPOINT)
    ttsSocketRef.current = socket
    const audioQueue: string[] = []
    let isPlaying = false
    let receivedLastChunk = false
    let finished = false

    const finish = (status: 'idle' | 'error' = 'idle') => {
      if (finished) return
      finished = true
      socket.close()
      if (ttsSocketRef.current === socket) ttsSocketRef.current = null
      if (isCurrentPlayback()) {
        ttsAudioRef.current = null
        if (ttsResolveRef.current === resolve) ttsResolveRef.current = null
        setTtsStatus(status)
      }
      resolve()
    }

    const playNextChunk = async () => {
      if (!isCurrentPlayback() || isPlaying || finished) return
      const audioBase64 = audioQueue.shift()
      if (!audioBase64) {
        if (receivedLastChunk) finish()
        return
      }

      isPlaying = true
      const audio = new Audio(`data:audio/wav;base64,${audioBase64}`)
      audio.volume = 1
      ttsAudioRef.current = audio
      setTtsStatus('playing')
      audio.onended = () => {
        isPlaying = false
        if (ttsAudioRef.current === audio) ttsAudioRef.current = null
        if (!isCurrentPlayback()) return
        void playNextChunk()
      }
      audio.onerror = () => {
        if (isCurrentPlayback()) finish('error')
      }
      try {
        await audio.play()
      } catch (error) {
        console.error('[TTS] Falha ao reproduzir áudio', error)
        finish('error')
      }
    }

    socket.onopen = () => {
      if (!isCurrentPlayback()) {
        socket.close()
        return
      }
      socket.send(JSON.stringify({
        text,
        language,
        teacher: masterId,
        speed: masterSpeechRate(masterId, language, rate),
        stream: true,
      }))
    }
    socket.onmessage = (event) => {
      if (!isCurrentPlayback()) return
      try {
        const data = JSON.parse(event.data)
        if (data.error || !data.audio_base64) throw new Error(data.error || 'Resposta sem áudio')
        audioQueue.push(data.audio_base64)
        // O servidor legado não enviava is_last; nesse caso a resposta é um
        // único WAV e deve ser tratada como o último bloco.
        receivedLastChunk = data.is_last !== false
        void playNextChunk()
      } catch (error) {
        console.error('[TTS]', error)
        finish('error')
      }
    }
    socket.onerror = () => {
      if (isCurrentPlayback()) finish('error')
    }
  }), [stopTTS, teacherId])

  const presentMaster = (teacher: typeof teachers[number]) => {
    setTeacherId(teacher.id)
    void playTTS(teacher.introduction, teacher.rate, 'pt-BR', teacher.id)
  }

  const confirmTeacher = () => {
    stopTTS()
    localStorage.setItem('speakup-teacher', teacherId)
    setHasChosenTeacher(true)
    void apiRequest<{ user: PlayerProfile }>('/me/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ selectedMaster: teacherId }),
    }).then(({ user }) => setPlayerProfile(user)).catch((error) => console.error('[Progresso] Não foi possível salvar o Mestre.', error))
  }

  const changeExerciseMaster = async (teacher: typeof teachers[number]) => {
    exerciseSequenceRef.current += 1
    stopTTS()
    setTeacherId(teacher.id)
    setShowExerciseMasterPicker(false)
    localStorage.setItem('speakup-teacher', teacher.id)
    try {
      const { user } = await apiRequest<{ user: PlayerProfile }>('/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ selectedMaster: teacher.id }),
      })
      setPlayerProfile(user)
    } catch (error) {
      console.error('[Progresso] Não foi possível salvar a troca de Mestre.', error)
    }
    await playTTS(`Agora eu, ${teacher.name}, vou guiar você nesta atividade. Vamos continuar.`, teacher.rate, 'pt-BR', teacher.id)
  }

  const cancelTeacherChange = () => {
    stopTTS()
    setTeacherId(normalizeTeacherId(localStorage.getItem('speakup-teacher')))
    setHasChosenTeacher(true)
  }

  const applyMusicLevel = (targetVolume: number, muted: boolean) => {
    const audio = musicAudioRef.current
    const audioContext = musicAudioContextRef.current
    const gain = musicGainRef.current
    musicTargetVolumeRef.current = targetVolume
    if (!audio) return

    audio.muted = muted
    if (gain && audioContext) {
      audio.volume = 1
      gain.gain.cancelScheduledValues(audioContext.currentTime)
      gain.gain.setValueAtTime(targetVolume, audioContext.currentTime)
    } else {
      audio.volume = targetVolume
    }

    if (muted || targetVolume === 0) audio.pause()
  }

  const toggleMusic = () => {
    const nextMuted = !musicMuted
    localStorage.setItem('speakup-music-muted', String(nextMuted))
    setMusicMuted(nextMuted)

    if (nextMuted) {
      applyMusicLevel(0, true)
      return
    }

    const baseVolume = showJourney || showIntroduction ? 0.15 : 0.03
    const targetVolume = status === 'listening' ? 0 : ttsStatus === 'loading' || ttsStatus === 'playing' ? Math.min(baseVolume, 0.05) : baseVolume
    applyMusicLevel(targetVolume, targetVolume === 0)
    const audio = musicAudioRef.current
    const audioContext = musicAudioContextRef.current
    if (targetVolume > 0 && audio) {
      const resumePromise = audioContext?.state === 'suspended' ? audioContext.resume() : Promise.resolve()
      const playPromise = audio.play()
      void Promise.all([resumePromise, playPromise])
        .catch((error) => console.warn('[Música] O Safari ainda não autorizou a reprodução', error))
    }
  }

  const toggleStudyReminders = async () => {
    if (!playerProfile || playerProfile.anonymous) return
    const enabled = !playerProfile.notifications?.studyRemindersEnabled
    try {
      const { user } = await apiRequest<{ user: PlayerProfile }>('/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ studyRemindersEnabled: enabled }),
      })
      setPlayerProfile(user)
      setShareStatus(enabled ? 'Lembretes de estudo ativados.' : 'Lembretes de estudo desativados.')
    } catch (error) {
      setShareStatus(error instanceof Error ? error.message : 'Não foi possível alterar os lembretes.')
    }
  }

  const copyAppLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin)
      setShareStatus('Link copiado!')
    } catch {
      setShareStatus('Não foi possível copiar o link.')
    }
  }

  const shareApp = async () => {
    setShareStatus('')
    if (!navigator.share) {
      await copyAppLink()
      return
    }
    try {
      await navigator.share({
        title: 'SpeakUp — Inglês Mágico',
        text: 'Venha praticar inglês comigo em uma jornada de fala e escuta!',
        url: window.location.origin,
      })
      setShareStatus('Aplicativo compartilhado!')
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setShareStatus('Não foi possível compartilhar.')
    }
  }

  const logoutPlayer = async () => {
    if (playerProfile?.anonymous && !window.confirm('Você está jogando anonimamente. Ao sair, não será possível recuperar esta jornada em outro dispositivo. Deseja continuar?')) return
    setIsMainMenuOpen(false)
    stopTTS()
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
    } catch (error) {
      console.warn('[Sessão] Não foi possível invalidar a sessão no servidor.', error)
    } finally {
      localStorage.removeItem(SESSION_KEY)
      localStorage.removeItem('speakup-completed')
      localStorage.removeItem('speakup-teacher')
      setPlayerProfile(null)
      setPlayerName('')
      setPlayerPhone('')
      setVerificationCode('')
      setVerificationStep('identity')
      setPlayerError('')
      setCompletedPhases(0)
      setTeacherId('helena')
      setHasChosenTeacher(false)
      setShowJourney(true)
      setShowIntroduction(false)
      setJourneyAnnouncement(null)
      setShowRanking(false)
      setRankingData(null)
      setStatus('idle')
      setPlayerStatus('required')
      void leaveLearningFullscreen()
    }
  }

  const openRanking = async (nextPhase: number | null = null) => {
    setIsMainMenuOpen(false)
    setRankingNextPhase(nextPhase)
    setRankingError('')
    setRankingLoading(true)
    setShowRanking(true)
    setShowJourney(true)
    setShowIntroduction(false)
    try {
      const data = await apiRequest<RankingData>('/ranking')
      setRankingData(data)
    } catch (error) {
      setRankingError(error instanceof Error ? error.message : 'Não foi possível carregar o ranking.')
    } finally {
      setRankingLoading(false)
    }
  }

  useEffect(() => () => stopTTS(), [stopTTS])

  useEffect(() => {
    if (microphoneStatus === 'granted') return
    recognitionRef.current?.stop()
    recognitionRef.current = null
    stopTTS()
    setStatus('idle')
  }, [microphoneStatus, stopTTS])

  useEffect(() => {
    const audio = new Audio()
    audio.crossOrigin = 'anonymous'
    audio.src = BACKGROUND_MUSIC_URL
    audio.loop = true
    audio.preload = 'auto'
    musicAudioRef.current = audio

    const SafariAudioContext = (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    const AudioContextConstructor = window.AudioContext || SafariAudioContext
    let audioContext: AudioContext | null = null
    let gain: GainNode | null = null
    if (AudioContextConstructor) {
      try {
        audioContext = new AudioContextConstructor()
        const source = audioContext.createMediaElementSource(audio)
        gain = audioContext.createGain()
        gain.gain.value = musicTargetVolumeRef.current
        source.connect(gain)
        gain.connect(audioContext.destination)
        musicAudioContextRef.current = audioContext
        musicGainRef.current = gain
        audio.volume = 1
      } catch (error) {
        console.warn('[Música] Controle avançado de volume indisponível', error)
        audio.volume = musicTargetVolumeRef.current
      }
    } else {
      audio.volume = musicTargetVolumeRef.current
    }
    audio.muted = musicTargetVolumeRef.current === 0

    let starting = false
    const removeActivationListeners = () => {
      window.removeEventListener('pointerdown', activateMusic)
      window.removeEventListener('touchend', activateMusic)
      window.removeEventListener('click', activateMusic)
      window.removeEventListener('keydown', activateMusic)
    }
    const activateMusic = () => {
      if (musicTargetVolumeRef.current <= 0 || audio.muted || starting || !audio.paused) return
      starting = true
      const resumePromise = audioContext?.state === 'suspended' ? audioContext.resume() : Promise.resolve()
      const playPromise = audio.play()
      void Promise.all([resumePromise, playPromise])
        .then(() => { starting = false })
        .catch((error) => {
          starting = false
          console.warn('[Música] O navegador ainda não autorizou a reprodução', error)
        })
    }
    window.addEventListener('pointerdown', activateMusic)
    window.addEventListener('touchend', activateMusic)
    window.addEventListener('click', activateMusic)
    window.addEventListener('keydown', activateMusic)
    return () => {
      removeActivationListeners()
      audio.pause()
      audio.src = ''
      gain?.disconnect()
      void audioContext?.close()
      musicAudioRef.current = null
      musicGainRef.current = null
      musicAudioContextRef.current = null
    }
  }, [])

  useEffect(() => {
    const baseVolume = showJourney || showIntroduction ? 0.15 : 0.03
    const targetVolume = musicMuted || status === 'listening' ? 0 : ttsStatus === 'loading' || ttsStatus === 'playing' ? Math.min(baseVolume, 0.05) : baseVolume
    musicTargetVolumeRef.current = targetVolume
    const audio = musicAudioRef.current
    if (audio) {
      applyMusicLevel(targetVolume, targetVolume === 0)
      const audioContext = musicAudioContextRef.current
      if (targetVolume > 0 && audio.paused) {
        void (audioContext?.state === 'suspended' ? audioContext.resume() : Promise.resolve())
          .then(() => audio.play())
          .catch(() => { /* Um novo toque do usuário tentará novamente. */ })
      }
    }
  }, [musicMuted, showIntroduction, showJourney, status, ttsStatus])

  useEffect(() => {
    if (status !== 'retry') return
    const feedbackKey = `${currentPhase}-${activityMode}-${attemptRef.current}`
    if (lastFeedbackRef.current === feedbackKey) return
    lastFeedbackRef.current = feedbackKey

    const missing = missedWords(transcript, lesson.text)
    const pronunciationResult = pronunciationMatch(transcript, lesson.text)
    const extra = pronunciationResult.extra
    const feedback = activityMode === 'pronunciation' ? pronunciationFeedback(teacherId, score) : translationFeedback(teacherId, score)
    const feedbackSequence = exerciseSequenceRef.current
    let cancelled = false
    const interrupted = () => cancelled || exerciseSequenceRef.current !== feedbackSequence
    const explain = async () => {
      if (activityMode === 'listening') {
        await playTTS(feedback.opening, 0.95)
        if (interrupted()) return
        await playTTS(`Sua tradução alcançou ${score} por cento de precisão.`, 0.95)
        if (interrupted()) return
        if (transcript) {
          await playTTS(`Eu entendi a seguinte resposta: ${transcript}`, 0.95)
          if (interrupted()) return
        }
        if (listeningErrorCount >= 10) {
          await playTTS('Você já tentou algumas vezes. Agora a expressão em inglês está escrita na tela para ajudar você a reconhecer as palavras e preparar a tradução.', 0.95)
          if (interrupted()) return
        }
        await playTTS('Escute novamente a expressão em inglês.', 0.95)
        if (interrupted()) return
        await playTTS(lesson.text, playbackRate, 'en-US')
        if (interrupted()) return
        await playTTS(lesson.listeningTipSpeech, 0.95)
        return
      }
      if (feedbackReason !== 'pronunciation') {
        await playTTS(pronunciationRejectionOpening(teacherId, score, feedbackReason, missing, extra), 0.95)
        if (interrupted()) return
        if (feedbackReason === 'missing') {
          await playTTS(missing.length === 1 ? 'Faltou esta palavra.' : 'Faltaram estas palavras.', 0.95)
          if (interrupted()) return
          await playTTS(missing.join('. '), 0.68, 'en-US')
          if (interrupted()) return
        } else if (feedbackReason === 'extra') {
          await playTTS(extra.length === 1 ? 'Você acrescentou ou repetiu esta palavra.' : 'Você acrescentou ou repetiu estas palavras.', 0.95)
          if (interrupted()) return
          await playTTS(extra.join('. '), 0.68, 'en-US')
          if (interrupted()) return
        } else if (feedbackReason === 'substitution') {
          await playTTS(missing.length === 1 ? 'A frase esperava esta palavra.' : 'A frase esperava estas palavras.', 0.95)
          if (interrupted()) return
          await playTTS(missing.join('. '), 0.68, 'en-US')
          if (interrupted()) return
          await playTTS(extra.length === 1 ? 'Mas eu ouvi esta palavra no lugar.' : 'Mas eu ouvi estas palavras no lugar.', 0.95)
          if (interrupted()) return
          await playTTS(extra.join('. '), 0.68, 'en-US')
          if (interrupted()) return
        } else {
          await playTTS('Todas as palavras foram reconhecidas, mas elas precisam ser ditas na ordem apresentada.', 0.95)
          if (interrupted()) return
        }
        await playTTS('Agora, ouça a expressão completa e tente falar até o final.', 0.95)
        if (interrupted()) return
      } else if (transcript) {
        await playTTS(feedback.opening, 0.95)
        if (interrupted()) return
        await playTTS('Eu entendi o seguinte.', 0.95)
        if (interrupted()) return
        await playTTS(transcript, 0.72, 'en-US')
        if (interrupted()) return
        await playTTS(`Sua clareza foi de ${score} por cento. Agora, ouça a pronúncia correta.`, 0.95)
        if (interrupted()) return
      } else {
        await playTTS(feedback.opening, 0.95)
        if (interrupted()) return
        await playTTS('Eu não consegui entender o que você disse. Agora, ouça a pronúncia correta.', 0.95)
        if (interrupted()) return
      }
      await playTTS(lesson.text, 0.65, 'en-US')
      if (interrupted()) return
      await playTTS('Preste atenção em cada som. Depois, tente novamente.', 0.95)
    }
    void explain()
    return () => { cancelled = true }
  }, [activityMode, currentPhase, feedbackReason, lesson.listeningTipSpeech, lesson.text, listeningErrorCount, playTTS, playbackRate, score, status, teacherId, transcript])

  const speak = (text = lesson.text, rate = playbackRate) => {
    exerciseSequenceRef.current += 1
    setActiveWord(null)
    void playTTS(text, rate, 'en-US')
  }

  const speakWord = (word: string, index: number) => {
    const cleanWord = word.replace(/[^a-zA-Z'-]/g, '')
    exerciseSequenceRef.current += 1
    setActiveWord(index)
    void playTTS(cleanWord, 0.72, 'en-US')
  }

  const evaluateSpeech = (candidates: string[]) => {
    const available = candidates.filter((candidate) => normalize(candidate))
    if (!available.length) available.push(transcriptRef.current)

    if (activityMode === 'listening') {
      return available
        .map((candidate) => ({ transcript: candidate, ...translationMatch(candidate, lesson.translationVariants) }))
        .reduce((best, candidate) => candidate.score > best.score ? candidate : best, { transcript: '', score: 0, target: lesson.translation, missing: [] as string[] })
    }

    return available
      .map((candidate) => ({ transcript: candidate, ...pronunciationMatch(candidate, lesson.text) }))
      .reduce(
        (best, candidate) => candidate.score > best.score || (candidate.complete && !best.complete) ? candidate : best,
        { transcript: '', score: 0, complete: false, issue: 'missing' as FeedbackReason, missing: [] as string[], extra: [] as string[], ignoredArtifacts: [] as string[] },
      )
  }

  const applySpeechEvaluation = (candidates: string[]) => {
    if (evaluationHandledRef.current) return
    evaluationHandledRef.current = true
    const evaluation = evaluateSpeech(candidates)
    const passed = activityMode === 'listening'
      ? evaluation.score >= 80
      : 'complete' in evaluation && evaluation.score >= 80 && evaluation.complete
    transcriptRef.current = evaluation.transcript
    setTranscript(evaluation.transcript)
    setScore(evaluation.score)
    setFeedbackReason(passed || activityMode === 'listening' || !('issue' in evaluation) ? 'pronunciation' : evaluation.issue)
    if (activityMode === 'listening') {
      setListeningErrorCount((current) => passed ? 0 : current + 1)
    } else if (passed) {
      setPlaybackRate(0.8)
    }
    setStatus(passed ? 'success' : 'retry')
  }

  const startListening = () => {
    exerciseSequenceRef.current += 1
    stopTTS()
    attemptRef.current += 1
    evaluationHandledRef.current = false
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) return
    const recognition = new Recognition()
    recognition.lang = activityMode === 'pronunciation' ? 'en-US' : 'pt-BR'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 5
    recognition.onresult = (event) => {
      const results = Array.from({ length: event.results.length }, (_, index) => event.results[index])
      const alternativeCount = Math.min(5, Math.max(...results.map((result) => result.length)))
      const alternatives = Array.from({ length: alternativeCount }, (_, alternativeIndex) => results
        .map((result) => result[Math.min(alternativeIndex, result.length - 1)]?.transcript || result[0]?.transcript || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim())
      const current = alternatives[0] || ''
      recognitionCandidatesRef.current = alternatives
      if (results.every((result) => result.isFinal)) finalRecognitionCandidatesRef.current = alternatives
      transcriptRef.current = current
      setTranscript(current)
      if (recognitionSilenceTimerRef.current !== null) window.clearTimeout(recognitionSilenceTimerRef.current)
      recognitionSilenceTimerRef.current = window.setTimeout(() => recognition.stop(), 2600)
    }
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicrophoneStatus('denied')
        setMicrophoneIssue('O navegador bloqueou o microfone. Libere a permissão do site para continuar.')
      } else if (event.error === 'audio-capture') {
        setMicrophoneStatus('unavailable')
        setMicrophoneIssue('Não foi possível acessar um microfone neste dispositivo.')
      }
      setStatus('retry')
    }
    recognition.onend = () => {
      if (recognitionSilenceTimerRef.current !== null) window.clearTimeout(recognitionSilenceTimerRef.current)
      recognitionSilenceTimerRef.current = null
      if (recognitionRef.current === recognition) recognitionRef.current = null
      const candidates = recognitionCandidatesRef.current.length
        ? recognitionCandidatesRef.current
        : finalRecognitionCandidatesRef.current
      applySpeechEvaluation(candidates)
    }
    recognitionRef.current = recognition
    setTranscript('')
    transcriptRef.current = ''
    recognitionCandidatesRef.current = []
    finalRecognitionCandidatesRef.current = []
    setScore(0)
    setStatus('listening')
    recognition.start()
  }

  const stopListening = () => {
    if (recognitionSilenceTimerRef.current !== null) window.clearTimeout(recognitionSilenceTimerRef.current)
    recognitionSilenceTimerRef.current = null
    recognitionRef.current?.stop()
  }

  const nextLesson = () => {
    setLessonIndex((current) => (current + 1) % lessons.length)
    setStatus('idle')
    setTranscript('')
    transcriptRef.current = ''
    recognitionCandidatesRef.current = []
    finalRecognitionCandidatesRef.current = []
    setScore(0)
    setListeningErrorCount(0)
    setActiveWord(null)
    setShowExerciseTip(false)
    setShowExerciseMasterPicker(false)
    setPlaybackRate(0.65)
  }

  const startPhase = (phase: number) => {
    if (phase > completedPhases + 1) return
    void enterLearningFullscreen()
    setJourneyAnnouncement(null)
    const phaseLesson = activityModeForPhase(phase) === 'listening'
      ? listeningLessons[Math.max(0, Math.floor(phase / 2) - 1)]
      : lessons[(phase - 1) % lessons.length]
    setCurrentPhase(phase)
    setLessonIndex((phase - 1) % lessons.length)
    setPlaybackRate(phaseRate(phase))
    setStatus('idle')
    setTranscript('')
    recognitionCandidatesRef.current = []
    finalRecognitionCandidatesRef.current = []
    setScore(0)
    setListeningErrorCount(0)
    setActiveWord(null)
    setShowExerciseTip(false)
    setShowExerciseMasterPicker(false)
    setShowJourney(false)
    setShowIntroduction(true)
    void playTTS(phaseIntroduction(phase, phaseLesson.translation, activityModeForPhase(phase)), 0.95)
  }

  const speakIntroduction = () => {
    void playTTS(phaseIntroduction(currentPhase, lesson.translation, activityMode), 0.95)
  }

  const beginExercise = () => {
    stopTTS()
    setShowIntroduction(false)
    const sequenceId = exerciseSequenceRef.current + 1
    exerciseSequenceRef.current = sequenceId
    const introduceActivity = async () => {
      await playTTS(exerciseInstructions(activityMode), 0.95)
      if (exerciseSequenceRef.current !== sequenceId || activityMode !== 'listening') return
      await playTTS('Agora, escute a expressão em inglês.', 0.95)
      if (exerciseSequenceRef.current !== sequenceId) return
      await playTTS(lesson.text, playbackRate, 'en-US')
    }
    void introduceActivity()
  }

  const returnToJourney = () => {
    exerciseSequenceRef.current += 1
    stopTTS()
    setShowExerciseMasterPicker(false)
    setShowJourney(true)
    setShowIntroduction(false)
    void leaveLearningFullscreen()
  }

  const explainExercise = () => {
    exerciseSequenceRef.current += 1
    void playTTS(exerciseInstructions(activityMode), 0.95)
  }

  const toggleExerciseTip = () => {
    exerciseSequenceRef.current += 1
    const shouldShow = !showExerciseTip
    setShowExerciseTip(shouldShow)
    if (shouldShow) void playTTS(activityMode === 'listening' ? lesson.listeningTipSpeech : lesson.tipSpeech, 0.95)
  }

  const toggleMagicPracticeTheme = () => {
    setMagicPracticeTheme((enabled) => {
      const nextEnabled = !enabled
      localStorage.setItem('speakup-magic-practice-theme', String(nextEnabled))
      return nextEnabled
    })
  }

  const completeAndContinue = async () => {
    if (status !== 'success') return
    setProgressSyncError('')
    setProgressSyncing(true)
    let completedForFirstTime = currentPhase > completedPhases
    let newCompleted = Math.max(completedPhases, currentPhase)
    try {
      const response = await apiRequest<{ advanced: boolean; user: PlayerProfile }>('/progress/complete-phase', {
        method: 'POST',
        body: JSON.stringify({ phase: currentPhase, score, mode: activityMode }),
      })
      completedForFirstTime = response.advanced
      newCompleted = response.user.progress.completedPhases
      setPlayerProfile(response.user)
    } catch (error) {
      setProgressSyncError(error instanceof Error ? error.message : 'Não foi possível salvar a fase.')
      setProgressSyncing(false)
      return
    }
    setCompletedPhases(newCompleted)
    localStorage.setItem('speakup-completed', String(newCompleted))
    setShowJourney(true)
    void leaveLearningFullscreen()
    setProgressSyncing(false)
    if (completedForFirstTime) {
      const nextPhase = currentPhase < TOTAL_PHASES ? currentPhase + 1 : null
      setJourneyAnnouncement(null)
      void openRanking(nextPhase)
      if (nextPhase) {
        void playTTS(`Parabéns! Você concluiu a etapa número ${currentPhase}. Veja agora sua posição no ranking. Depois, clique em continuar para iniciar a etapa número ${nextPhase}, chamada ${phaseName(nextPhase)}.`, 0.95)
      } else {
        void playTTS('Parabéns! Você concluiu todas as trinta e três etapas. Veja sua posição final no ranking. O modo de conversação livre foi desbloqueado.', 0.95)
      }
    }
  }

  const conversationMessageId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  const speakConversationTurn = async (turn: ConversationTurn, sequenceId: number) => {
    if (turn.correction) {
      await playTTS(`Uma pequena correção. ${turn.correction.explanationPortuguese} ${turn.correction.pronunciationPortuguese}`, 0.95, 'pt-BR')
      if (conversationSequenceRef.current !== sequenceId) return
      await playTTS(turn.correction.correctedEnglish, 0.82, 'en-US')
      if (conversationSequenceRef.current !== sequenceId) return
    }
    await playTTS(`${turn.replyEnglish} ${turn.questionEnglish}`, 0.92, 'en-US')
    if (conversationSequenceRef.current === sequenceId) {
      conversationAutoListenRef.current = !conversationMicrophoneMutedRef.current
      setConversationStatus('idle')
    }
  }

  const sendConversationTurn = async (transcriptText: string, alternatives: string[]) => {
    const userMessage: ConversationMessage = { id: conversationMessageId(), role: 'user', content: transcriptText }
    const previousMessages = conversationMessages
    setConversationMessages((messages) => [...messages, userMessage])
    setConversationStatus('thinking')
    setConversationError('')
    try {
      const { turn } = await apiRequest<{ turn: ConversationTurn }>('/conversation/turn', {
        method: 'POST',
        body: JSON.stringify({
          transcript: transcriptText,
          alternatives,
          master: teacherId,
          history: previousMessages.slice(-8).map((message) => ({
            role: message.role,
            content: message.role === 'assistant' ? `${message.content} ${message.question || ''}`.trim() : message.content,
          })),
        }),
      })
      const assistantMessage: ConversationMessage = {
        id: conversationMessageId(),
        role: 'assistant',
        content: turn.replyEnglish,
        question: turn.questionEnglish,
        correction: turn.correction,
      }
      setConversationMessages((messages) => [...messages, assistantMessage])
      setConversationStatus('speaking')
      const sequenceId = conversationSequenceRef.current + 1
      conversationSequenceRef.current = sequenceId
      void speakConversationTurn(turn, sequenceId)
    } catch (error) {
      setConversationStatus('idle')
      setConversationError(error instanceof Error ? error.message : 'O Mestre não conseguiu responder. Tente novamente.')
    }
  }

  const startFreeConversationListening = () => {
    if (conversationMicrophoneMutedRef.current) return
    conversationSequenceRef.current += 1
    stopTTS()
    setConversationError('')
    setConversationTranscript('')
    conversationHandledRef.current = false
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) {
      setConversationError('Use Chrome, Edge ou Safari com reconhecimento de voz disponível.')
      return
    }

    const recognition = new Recognition()
    recognition.lang = 'en-US'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 5
    recognition.onresult = (event) => {
      const results = Array.from({ length: event.results.length }, (_, index) => event.results[index])
      const alternativeCount = Math.min(5, Math.max(...results.map((result) => result.length)))
      const alternatives = Array.from({ length: alternativeCount }, (_, alternativeIndex) => results
        .map((result) => result[Math.min(alternativeIndex, result.length - 1)]?.transcript || result[0]?.transcript || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim())
      recognitionCandidatesRef.current = alternatives
      const current = alternatives[0] || ''
      setConversationTranscript(current)
      if (recognitionSilenceTimerRef.current !== null) window.clearTimeout(recognitionSilenceTimerRef.current)
      recognitionSilenceTimerRef.current = window.setTimeout(() => recognition.stop(), 2400)
    }
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicrophoneStatus('denied')
        setMicrophoneIssue('O navegador bloqueou o microfone. Libere a permissão do site para continuar.')
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setConversationError('Não consegui acessar sua voz. Tente novamente.')
      }
    }
    recognition.onend = () => {
      if (recognitionSilenceTimerRef.current !== null) window.clearTimeout(recognitionSilenceTimerRef.current)
      recognitionSilenceTimerRef.current = null
      if (recognitionRef.current !== recognition) return
      recognitionRef.current = null
      if (conversationHandledRef.current) return
      conversationHandledRef.current = true
      const alternatives = recognitionCandidatesRef.current
      const current = alternatives[0]?.trim() || ''
      if (!current) {
        setConversationStatus('idle')
        setConversationError('Não consegui compreender. Fale novamente, um pouco mais perto do microfone.')
        return
      }
      void sendConversationTurn(current, alternatives)
    }
    recognitionCandidatesRef.current = []
    recognitionRef.current = recognition
    setConversationStatus('listening')
    try {
      recognition.start()
    } catch {
      recognitionRef.current = null
      setConversationStatus('idle')
      setConversationError('Não foi possível iniciar o microfone automaticamente. Ative-o e tente novamente.')
    }
  }

  const stopFreeConversationListening = () => {
    if (recognitionSilenceTimerRef.current !== null) window.clearTimeout(recognitionSilenceTimerRef.current)
    recognitionSilenceTimerRef.current = null
    recognitionRef.current?.stop()
  }

  const replayFreeCorrection = (text: string) => {
    const sequenceId = conversationSequenceRef.current + 1
    conversationSequenceRef.current = sequenceId
    setConversationStatus('speaking')
    void playTTS(text, 0.78, 'en-US').then(() => {
      if (conversationSequenceRef.current === sequenceId) {
        conversationAutoListenRef.current = !conversationMicrophoneMutedRef.current
        setConversationStatus('idle')
      }
    })
  }

  const toggleFreeConversationMicrophone = () => {
    const willMute = !conversationMicrophoneMutedRef.current
    conversationMicrophoneMutedRef.current = willMute
    setConversationMicrophoneMuted(willMute)
    setConversationError('')
    if (willMute) {
      conversationAutoListenRef.current = false
      conversationHandledRef.current = true
      recognitionCandidatesRef.current = []
      if (recognitionSilenceTimerRef.current !== null) window.clearTimeout(recognitionSilenceTimerRef.current)
      recognitionSilenceTimerRef.current = null
      const activeRecognition = recognitionRef.current
      recognitionRef.current = null
      activeRecognition?.stop()
      setConversationTranscript('')
      if (conversationStatus === 'listening') setConversationStatus('idle')
    } else if (conversationStatus === 'idle') {
      conversationAutoListenRef.current = true
    }
  }

  const openFreeConversation = () => {
    if (completedPhases < TOTAL_PHASES) return
    const greeting = `Congratulations on completing your journey! I'm ${selectedTeacher.name}.`
    const question = 'What would you like to talk about today?'
    setConversationMessages([{ id: conversationMessageId(), role: 'assistant', content: greeting, question }])
    setConversationTranscript('')
    setConversationError('')
    conversationMicrophoneMutedRef.current = false
    conversationAutoListenRef.current = false
    setConversationMicrophoneMuted(false)
    setConversationStatus('speaking')
    setShowJourney(false)
    setShowFreeMode(true)
    void enterLearningFullscreen()
    const sequenceId = conversationSequenceRef.current + 1
    conversationSequenceRef.current = sequenceId
    void playTTS(`${greeting} ${question}`, 0.92, 'en-US').then(() => {
      if (conversationSequenceRef.current === sequenceId) {
        conversationAutoListenRef.current = !conversationMicrophoneMutedRef.current
        setConversationStatus('idle')
      }
    })
  }

  const closeFreeConversation = () => {
    conversationSequenceRef.current += 1
    conversationHandledRef.current = true
    if (recognitionSilenceTimerRef.current !== null) window.clearTimeout(recognitionSilenceTimerRef.current)
    recognitionSilenceTimerRef.current = null
    recognitionRef.current?.stop()
    recognitionRef.current = null
    stopTTS()
    conversationMicrophoneMutedRef.current = false
    conversationAutoListenRef.current = false
    setConversationMicrophoneMuted(false)
    setConversationStatus('idle')
    setShowFreeMode(false)
    setShowJourney(true)
    void leaveLearningFullscreen()
  }

  useEffect(() => {
    if (!showFreeMode) return
    conversationEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [conversationMessages, conversationStatus, showFreeMode])

  useEffect(() => {
    if (!showFreeMode || conversationStatus !== 'idle' || conversationMicrophoneMuted || !conversationAutoListenRef.current) return
    conversationAutoListenRef.current = false
    const timer = window.setTimeout(() => {
      if (!conversationMicrophoneMutedRef.current) startFreeConversationListening()
    }, 350)
    return () => window.clearTimeout(timer)
  }, [conversationMicrophoneMuted, conversationStatus, showFreeMode])

  if (microphoneStatus !== 'granted') return (
    <div className="magic-app microphone-gate">
      <header className="magic-topbar">
        <div className="magic-brand"><span><WandSparkles size={22} /></span><div>SpeakUp<small>Academia de Inglês Mágico</small></div></div>
      </header>
      <main className="microphone-gate-main">
        <section className="microphone-gate-card" aria-live="polite">
          <div className={`microphone-gate-icon ${microphoneStatus}`}>
            {microphoneStatus === 'denied' || microphoneStatus === 'unavailable' ? <Lock size={34} /> : <Mic size={36} />}
          </div>
          {microphoneStatus === 'checking' ? <>
            <span>PREPARANDO SUA JORNADA</span>
            <h1>Verificando o microfone...</h1>
            <p>Precisamos ouvir sua voz para treinar conversação e escuta.</p>
          </> : microphoneStatus === 'requesting' ? <>
            <span>PERMISSÃO DO NAVEGADOR</span>
            <h1>Aguardando sua autorização...</h1>
            <p>Escolha <b>Permitir</b> na mensagem exibida pelo navegador.</p>
          </> : <>
            <span>MICROFONE NECESSÁRIO</span>
            <h1>{microphoneStatus === 'prompt' ? 'Antes de começar, libere sua voz.' : 'O microfone está bloqueado.'}</h1>
            <p>O SpeakUp é focado em fala e escuta. Sem acesso ao microfone não é possível realizar as atividades.</p>
            {microphoneIssue && <div className="microphone-issue" role="alert">{microphoneIssue}</div>}
            {(microphoneStatus === 'denied' || microphoneStatus === 'unavailable') && <div className="microphone-help">
              <strong>Como liberar o microfone</strong>
              <ol>
                <li>Toque no cadeado ou no ícone ao lado do endereço do site.</li>
                <li>Abra <b>Permissões</b> ou <b>Configurações do site</b>.</li>
                <li>Em <b>Microfone</b>, escolha <b>Permitir</b>.</li>
                <li>Volte para esta tela e toque em verificar novamente.</li>
              </ol>
              <small>No iPhone/iPad: toque em <b>aA → Ajustes do Site → Microfone → Permitir</b>.</small>
            </div>}
            <button type="button" onClick={() => void requestMicrophoneAccess()}>
              <Mic size={19} /> {microphoneStatus === 'prompt' ? 'Permitir acesso ao microfone' : 'Verificar novamente'}
            </button>
            <small className="microphone-privacy">O microfone é utilizado somente durante os exercícios de voz.</small>
          </>}
        </section>
      </main>
    </div>
  )

  if (playerStatus !== 'ready') return (
    <div className="magic-app player-gate">
      <header className="magic-topbar">
        <div className="magic-brand"><span><WandSparkles size={22} /></span><div>SpeakUp<small>Academia de Inglês Mágico</small></div></div>
      </header>
      <main className="player-gate-main">
        {playerStatus === 'loading' ? <section className="player-loading" aria-live="polite">
          <div className="player-gate-orb"><Sparkles size={30} /></div>
          <h1>Recuperando sua jornada...</h1>
          <p>Estamos buscando suas fases, estrelas e conquistas.</p>
        </section> : <section className="player-gate-card">
          <div className="player-gate-copy">
            <span><Sparkles size={14} /> ANTES DE COMEÇAR</span>
            <h1>Como você quer guardar sua jornada?</h1>
            <p>Informe seu telefone para continuar de onde parou em qualquer dispositivo.</p>
            <div className="recovery-benefit"><Smartphone size={23} /><div><strong>Jogue no celular ou no computador</strong><small>Use o mesmo número para recuperar fases, estrelas, XP e histórico.</small></div></div>
          </div>
          <form className="player-form" onSubmit={(event) => { event.preventDefault(); void (verificationStep === 'identity' ? requestVerificationCode() : verifyPhoneCode()) }}>
            {verificationStep === 'identity' ? <>
              <label>Seu nome <small>necessário apenas no primeiro acesso</small><input type="text" value={playerName} onChange={(event) => setPlayerName(event.target.value)} placeholder="Como devemos chamar você?" maxLength={80} autoComplete="name" /></label>
              <label>Telefone com DDD<input type="tel" value={playerPhone} onChange={(event) => setPlayerPhone(event.target.value.replace(/\D/g, '').slice(0, 13))} placeholder="31999999999" autoComplete="tel" inputMode="numeric" maxLength={13} /></label>
              <label className="study-reminder-consent"><input type="checkbox" checked={studyRemindersEnabled} onChange={(event) => setStudyRemindersEnabled(event.target.checked)} /><span><strong>Quero receber lembretes de estudo</strong><small>Se eu ficar 4 dias sem acessar, o Mestre poderá me chamar no WhatsApp para continuar praticando.</small></span></label>
              <p className="player-privacy">Enviaremos um código de confirmação pelo WhatsApp. Seu número será usado para identificar e recuperar seu progresso e, somente com a opção acima marcada, enviar lembretes de estudo.</p>
              {playerError && <p className="player-error" role="alert">{playerError}</p>}
              <button className="player-primary" type="submit" disabled={playerBusy}>{playerBusy ? 'Enviando código...' : 'Receber código pelo WhatsApp'} <MessageCircle size={18} /></button>
              <div className="player-divider"><span>ou</span></div>
              <button className="player-anonymous" type="button" disabled={playerBusy} onClick={() => void startPlayerSession(true)}>Jogar de forma anônima</button>
              <small className="anonymous-warning">No modo anônimo, o progresso fica ligado somente a este navegador e não poderá ser recuperado em outro dispositivo.</small>
            </> : <>
              <div className="verification-heading"><MessageCircle size={24} /><div><strong>Confira seu WhatsApp</strong><small>Enviamos um código de 6 números para {playerPhone}.</small></div></div>
              <label>Código de confirmação<input className="verification-code-input" type="text" value={verificationCode} onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus /></label>
              <p className="player-privacy">O código expira em 10 minutos e pode ser usado somente uma vez.</p>
              {playerError && <p className="player-error" role="alert">{playerError}</p>}
              <button className="player-primary" type="submit" disabled={playerBusy || verificationCode.length !== 6}>{playerBusy ? 'Confirmando...' : 'Confirmar e continuar'} <WandSparkles size={18} /></button>
              <div className="verification-actions">
                <button type="button" disabled={playerBusy} onClick={() => void requestVerificationCode()}>Reenviar código</button>
                <button type="button" disabled={playerBusy} onClick={() => { setVerificationStep('identity'); setVerificationCode(''); setPlayerError('') }}>Alterar telefone</button>
              </div>
            </>}
          </form>
        </section>}
      </main>
    </div>
  )

  if (showFreeMode) return (
    <div className="free-conversation-page" style={{'--master-accent': selectedTeacher.theme.accent, '--master-glow': selectedTeacher.theme.glow, '--master-background': selectedTeacher.theme.background} as React.CSSProperties}>
      <header className="free-conversation-topbar">
        <button type="button" onClick={closeFreeConversation}><ArrowLeft size={18} /> Voltar ao mapa</button>
        <div><img src={selectedTeacher.avatar} alt="" /><span><small>CONVERSAÇÃO LIVRE</small><strong>{selectedTeacher.name}</strong></span></div>
        <span className={`free-conversation-state ${conversationStatus}`}>{conversationStatus === 'listening' ? 'Ouvindo você' : conversationStatus === 'thinking' ? 'Pensando...' : conversationStatus === 'speaking' ? 'Falando' : 'Pronto'}</span>
      </header>
      <main className="free-conversation-main">
        <section className="free-conversation-heading">
          <span><Sparkles size={14} /> MODO LIVRE DESBLOQUEADO</span>
          <h1>Converse como em um encontro real.</h1>
          <p>Fale em inglês. Seu Mestre responderá, manterá a conversa e explicará em português quando houver algo importante para corrigir.</p>
        </section>
        <section className="conversation-thread" aria-live="polite">
          {conversationMessages.map((message) => <article key={message.id} className={`conversation-message ${message.role}`}>
            <div className="conversation-message-author">{message.role === 'assistant' ? <img src={selectedTeacher.avatar} alt="" /> : <span>{(playerProfile?.name || 'A').charAt(0).toUpperCase()}</span>}</div>
            <div className="conversation-message-content">
              <small>{message.role === 'assistant' ? selectedTeacher.name : 'Você'}</small>
              {message.role === 'assistant' ? <>
                <p lang="en">{message.content}</p>
                {message.correction && <div className="conversation-correction">
                  <span><Lightbulb size={15} /> CORREÇÃO DO MESTRE</span>
                  <p>{message.correction.explanationPortuguese}</p>
                  <strong lang="en">“{message.correction.correctedEnglish}”</strong>
                  {message.correction.pronunciationPortuguese && <em>{message.correction.pronunciationPortuguese}</em>}
                  <button type="button" onClick={() => replayFreeCorrection(message.correction!.correctedEnglish)}><Volume2 size={15} /> Ouvir forma correta</button>
                </div>}
                {message.question && <p className="conversation-question" lang="en">{message.question}</p>}
              </> : <p lang="en">{message.content}</p>}
            </div>
          </article>)}
          {conversationStatus === 'thinking' && <article className="conversation-message assistant pending"><div className="conversation-message-author"><img src={selectedTeacher.avatar} alt="" /></div><div className="conversation-message-content"><small>{selectedTeacher.name}</small><p><Sparkles size={15} /> Preparando uma resposta curta...</p></div></article>}
          <div ref={conversationEndRef} />
        </section>
        <section className="free-conversation-controls">
          {conversationTranscript && conversationStatus === 'listening' && <p className="live-conversation-transcript">“{conversationTranscript}”</p>}
          {conversationError && <p className="free-conversation-error" role="alert">{conversationError}</p>}
          <div className="free-conversation-control-buttons">
            <button
              type="button"
              className={`conversation-listen-button ${conversationStatus === 'listening' ? 'recording' : ''}`}
              disabled={conversationStatus === 'thinking' || conversationStatus === 'speaking' || conversationMicrophoneMuted}
              onClick={conversationStatus === 'listening' ? stopFreeConversationListening : startFreeConversationListening}
              aria-label={conversationStatus === 'listening' ? 'Concluir resposta' : 'Começar a falar'}
            >
              {conversationStatus === 'listening' ? <Pause size={27} /> : conversationStatus === 'thinking' ? <Sparkles size={27} /> : <Mic size={29} />}
            </button>
            <button type="button" className={`conversation-mute-button ${conversationMicrophoneMuted ? 'muted' : ''}`} onClick={toggleFreeConversationMicrophone} aria-pressed={conversationMicrophoneMuted} aria-label={conversationMicrophoneMuted ? 'Ativar microfone' : 'Silenciar microfone'} title={conversationMicrophoneMuted ? 'Ativar microfone' : 'Silenciar microfone'}>
              {conversationMicrophoneMuted ? <Mic size={19} /> : <MicOff size={19} />}
            </button>
          </div>
          <div className="free-conversation-control-copy"><strong>{conversationMicrophoneMuted ? 'Microfone silenciado' : conversationStatus === 'listening' ? 'Estou ouvindo...' : conversationStatus === 'thinking' ? 'Seu Mestre está pensando...' : conversationStatus === 'speaking' ? 'Seu Mestre está falando...' : 'Preparando o microfone...'}</strong><small>{conversationMicrophoneMuted ? 'Ative o microfone para continuar a conversa.' : conversationStatus === 'listening' ? 'Fale naturalmente e faça uma pequena pausa ao terminar.' : conversationStatus === 'speaking' ? 'O microfone abrirá automaticamente quando ele terminar.' : 'A conversa continuará automaticamente.'}</small></div>
        </section>
      </main>
    </div>
  )

  if (showRanking) {
    const currentIsListed = Boolean(rankingData?.leaders.some((entry) => entry.id === rankingData.current?.id))
    return <div className="magic-app ranking-page">
      <header className="magic-topbar">
        <div className="magic-brand"><span><WandSparkles size={22} /></span><div>SpeakUp<small>Academia de Inglês Mágico</small></div></div>
        {!rankingNextPhase && <button className="intro-map-button" onClick={() => setShowRanking(false)}><ArrowLeft size={17} /> Voltar ao mapa</button>}
      </header>
      <main className={`ranking-main ${rankingNextPhase ? 'with-fixed-action' : ''}`}>
        <section className="ranking-hero">
          <div className="ranking-crown"><Crown size={34} /></div>
          <div><span>HALL DOS APRENDIZES</span><h1>{rankingNextPhase ? 'Fase concluída. Veja sua posição!' : 'Ranking da jornada'}</h1><p>Pratique todos os dias, conquiste XP e avance entre os grandes aprendizes da Academia.</p></div>
          {rankingData?.current && <div className="current-rank-badge"><small>SUA POSIÇÃO</small><strong>#{rankingData.current.position}</strong><span>{rankingData.current.rankingPoints} pontos</span></div>}
        </section>

        <section className="ranking-board" aria-live="polite">
          {rankingLoading && <div className="ranking-state"><Sparkles size={28} /><strong>Consultando o grimório...</strong><span>Estamos calculando as posições.</span></div>}
          {!rankingLoading && rankingError && <div className="ranking-state error"><strong>Não foi possível abrir o ranking</strong><span>{rankingError}</span><button onClick={() => void openRanking(rankingNextPhase)}>Tentar novamente</button></div>}
          {!rankingLoading && !rankingError && rankingData && <>
            <div className="ranking-summary"><div><Trophy size={18} /><span><strong>{rankingData.totalPlayers}</strong> aprendizes no ranking</span></div><small>XP + melhores pontuações</small></div>
            <div className="ranking-table-heading"><span>POSIÇÃO</span><span>APRENDIZ</span><span>FASES</span><span>ESTRELAS</span><span>XP</span><span>PONTOS</span></div>
            <div className="ranking-list">
              {rankingData.leaders.map((entry) => <div key={entry.id} className={`ranking-row ${entry.id === rankingData.current?.id ? 'current' : ''} ${entry.position <= 3 ? `podium podium-${entry.position}` : ''}`}>
                <span className="rank-position">{entry.position === 1 ? <Crown size={20} /> : entry.position <= 3 ? <Medal size={19} /> : `#${entry.position}`}</span>
                <span className="rank-player"><i>{entry.displayName.charAt(0).toUpperCase()}</i><strong>{entry.displayName}</strong>{entry.id === rankingData.current?.id && <em>VOCÊ</em>}</span>
                <span>{entry.completedPhases}/33</span><span><Star size={14} fill="currentColor" /> {entry.stars}</span><span>{entry.xp}</span><strong>{entry.rankingPoints}</strong>
              </div>)}
              {!currentIsListed && rankingData.current && <div className="ranking-separator"><span>•••</span></div>}
              {!currentIsListed && rankingData.current && <div className="ranking-row current">
                <span className="rank-position">#{rankingData.current.position}</span>
                <span className="rank-player"><i>{rankingData.current.displayName.charAt(0).toUpperCase()}</i><strong>{rankingData.current.displayName}</strong><em>VOCÊ</em></span>
                <span>{rankingData.current.completedPhases}/33</span><span><Star size={14} fill="currentColor" /> {rankingData.current.stars}</span><span>{rankingData.current.xp}</span><strong>{rankingData.current.rankingPoints}</strong>
              </div>}
            </div>
          </>}
        </section>

        <div className={`ranking-actions ${rankingNextPhase ? 'fixed-next-phase' : ''}`}>
          <button onClick={() => { setShowRanking(false); if (rankingNextPhase) startPhase(rankingNextPhase); else setShowJourney(true) }}>
            {rankingNextPhase ? <>Continuar para a fase {rankingNextPhase} <WandSparkles size={18} /></> : <>Voltar ao mapa <ArrowLeft size={18} /></>}
          </button>
        </div>
      </main>
    </div>
  }

  if (showJourney && !hasChosenTeacher) return (
    <div className="magic-app master-choice-screen">
      <header className="magic-topbar">
        <div className="magic-brand"><span><WandSparkles size={22} /></span><div>SpeakUp<small>Academia de Inglês Mágico</small></div></div>
        {localStorage.getItem('speakup-teacher') && <button className="intro-map-button" onClick={cancelTeacherChange}><ArrowLeft size={17} /> Voltar ao mapa</button>}
      </header>
      <main className="master-choice-main">
        <section className="master-choice-card">
          <div className="master-choice-heading">
            <span>PASSO 1 DE 2 · ESCOLHA SEU MESTRE</span>
            <h1>Quem vai guiar sua jornada?</h1>
            <p>Conheça cada personalidade, ouça sua voz e escolha quem acompanhará o seu aprendizado.</p>
          </div>
          <div className="teacher-options master-choice-options">
            {teachers.map((teacher) => <button key={teacher.id} className={teacherId === teacher.id ? 'selected' : ''} onClick={() => void presentMaster(teacher)}>
              <i style={{'--teacher-color': teacher.color} as React.CSSProperties}><img src={teacher.avatar} alt={`Retrato de ${teacher.name}`} /></i><span><strong>{teacher.name}</strong><small>{teacher.role}</small><em>{teacher.description}</em><b><Volume2 size={13} /> Conhecer e ouvir a voz</b></span>{teacherId === teacher.id && <Check size={16} />}
            </button>)}
          </div>
          <div className="master-choice-confirm">
            <div><small>SEU MESTRE</small><strong>{selectedTeacher.name}</strong><span>{selectedTeacher.role}</span></div>
            <button onClick={confirmTeacher}>Continuar para o mapa <WandSparkles size={18} /></button>
          </div>
        </section>
      </main>
    </div>
  )

  const freeModeCard = <article className={`free-mode ${completedPhases >= TOTAL_PHASES ? 'unlocked' : ''}`}>
    <div><Sparkles size={30} /></div>
    <span>{completedPhases >= TOTAL_PHASES ? 'DESBLOQUEADO' : 'RECOMPENSA FINAL'}</span>
    <h3>Conversação Livre</h3>
    <p>Converse em inglês com seu Mestre, receba correções curtas e pratique situações reais.</p>
    <button disabled={completedPhases < TOTAL_PHASES} onClick={openFreeConversation}>{completedPhases >= TOTAL_PHASES ? 'Entrar no modo livre' : <><Lock size={15}/> Complete as 33 fases</>}</button>
  </article>

  if (showJourney) return (
    <div className="magic-app">
      <header className="magic-topbar">
        <div className="magic-brand"><span><WandSparkles size={22} /></span><div>SpeakUp<small>Academia de Inglês Mágico</small></div></div>
        <div className="player-stats">
          <div><Flame size={18} /><b>7</b><span>dias</span></div>
          <div><Star size={18} fill="currentColor" /><b>{completedPhases * 3}</b><span>estrelas</span></div>
          <div className="xp"><Sparkles size={18} /><b>{completedPhases * 100}</b><span>XP</span></div>
          <div className="study-time" title="Tempo ativo de estudo"><Clock3 size={18} /><b>{formatStudyTime(playerProfile?.studyTimeSeconds)}</b><span>estudados</span></div>
          <div className="journey-menu-wrap">
            <button className="journey-menu-button" onClick={() => { setShareStatus(''); setIsMainMenuOpen((open) => !open) }} aria-expanded={isMainMenuOpen} aria-haspopup="menu"><Menu size={18} /><span>{selectedTeacher.name}<small>Menu</small></span></button>
            {isMainMenuOpen && <>
              <button className="menu-backdrop" onClick={() => setIsMainMenuOpen(false)} aria-label="Fechar menu" />
              <div className="main-menu-panel" role="menu">
                <div className="main-menu-heading"><span>MENU PRINCIPAL</span><strong>Olá, {playerProfile?.anonymous ? 'aprendiz' : playerProfile?.name || 'aprendiz'}!</strong></div>
                <button onClick={toggleMusic} role="menuitem">{musicMuted ? <Volume2 size={19} /> : <VolumeX size={19} />}<span><strong>{musicMuted ? 'Ativar música' : 'Silenciar música'}</strong><small>{musicMuted ? 'A trilha está desligada' : 'A voz do mestre continuará ativa'}</small></span></button>
                {!playerProfile?.anonymous && <button onClick={() => void toggleStudyReminders()} role="menuitem"><MessageCircle size={19} /><span><strong>{playerProfile?.notifications?.studyRemindersEnabled ? 'Desativar lembretes' : 'Ativar lembretes de estudo'}</strong><small>{playerProfile?.notifications?.studyRemindersEnabled ? 'Não receber cobranças pelo WhatsApp' : 'Receber uma mensagem após 4 dias ausente'}</small></span></button>}
                <button onClick={() => { setIsMainMenuOpen(false); stopTTS(); setHasChosenTeacher(false) }} role="menuitem"><WandSparkles size={19} /><span><strong>Trocar mestre</strong><small>Escolher outro guia para a jornada</small></span></button>
                <button onClick={() => void openRanking()} role="menuitem"><Trophy size={19} /><span><strong>Ranking dos aprendizes</strong><small>Ver sua posição na Academia</small></span></button>
                <button onClick={() => void shareApp()} role="menuitem"><Share2 size={19} /><span><strong>Compartilhar aplicativo</strong><small>Abrir redes sociais e aplicativos</small></span></button>
                <button onClick={() => void copyAppLink()} role="menuitem"><Link2 size={19} /><span><strong>Copiar link</strong><small>Enviar o endereço manualmente</small></span></button>
                <a href="https://wa.me/5531989715963?text=Ol%C3%A1%21%20Encontrei%20um%20problema%20no%20SpeakUp%20e%20gostaria%20de%20relatar%20o%20bug%3A%20" target="_blank" rel="noreferrer" role="menuitem"><MessageCircle size={19} /><span><strong>Relatar um bug</strong><small>Enviar o problema pelo WhatsApp</small></span><ExternalLink size={14} /></a>
                <div className="social-menu-heading"><span>SIGA O DESENVOLVEDOR</span></div>
                <a href="https://www.facebook.com/MarcosRafaelRodrigues.369" target="_blank" rel="noreferrer" role="menuitem"><Users size={19} /><span><strong>Facebook</strong><small>Marcos Rafael Rodrigues</small></span><ExternalLink size={14} /></a>
                <a href="https://www.tiktok.com/@marcos.rafael.mg" target="_blank" rel="noreferrer" role="menuitem"><Music2 size={19} /><span><strong>TikTok</strong><small>@marcos.rafael.mg</small></span><ExternalLink size={14} /></a>
                <a href="https://www.instagram.com/marcos.rafael.mg/" target="_blank" rel="noreferrer" role="menuitem"><Camera size={19} /><span><strong>Instagram</strong><small>@marcos.rafael.mg</small></span><ExternalLink size={14} /></a>
                {shareStatus && <p className="share-status" aria-live="polite">{shareStatus}</p>}
                <button className="menu-logout" onClick={() => void logoutPlayer()} role="menuitem"><LogOut size={19} /><span><strong>Sair da conta</strong><small>{playerProfile?.anonymous ? 'Encerrar esta jornada anônima' : 'Desconectar deste dispositivo'}</small></span></button>
              </div>
            </>}
          </div>
        </div>
      </header>
      <main className="journey-page">
        <section className="journey-hero">
          <div className="moon" />
          <div className="hero-copy">
            <span className="magic-label"><Sparkles size={15} /> PASSO 2 DE 2 · SUA JORNADA MÁGICA</span>
            <h1>Domine o inglês.<br/><em>Desbloqueie sua voz.</em></h1>
            <p>Complete as 33 fases, conquiste estrelas e prove que está pronto para conversar livremente.</p>
            <div className="hero-progress"><div><span>Progresso da jornada</span><b>{completedPhases} / 33 fases</b></div><div className="magic-progress"><i style={{width: `${completedPhases / 33 * 100}%`}} /></div></div>
          </div>
          <div className="wizard-card" aria-hidden="true"><div className="wizard-hat">✦</div><div className="orb"><Volume2 size={34} /></div><span>Ouça. Pratique. Evolua.</span></div>
        </section>

        {journeyAnnouncement && <section className="unlock-banner" aria-live="polite">
          <div className="unlock-icon"><Check size={24} /></div>
          <div><span>CONQUISTA DESBLOQUEADA</span><h2>{journeyAnnouncement.title}</h2><p>{journeyAnnouncement.description}</p></div>
          {journeyAnnouncement.nextPhase && <button onClick={() => startPhase(journeyAnnouncement.nextPhase!)}>Continuar jornada <WandSparkles size={18} /></button>}
        </section>}

        <section className="realm-heading">
          <div><span>MAPA DE APRENDIZADO</span><h2>{phaseRealm(Math.min(completedPhases + 1, 33))}</h2></div>
          <p>Velocidade atual <b>{phaseRate(Math.min(completedPhases + 1, 33)).toFixed(2)}×</b></p>
        </section>

        <section className="phase-map">
          {completedPhases >= TOTAL_PHASES && freeModeCard}
          {Array.from({length: TOTAL_PHASES}, (_, index) => {
            const phase = index + 1
            const completed = phase <= completedPhases
            const available = phase === completedPhases + 1
            const locked = phase > completedPhases + 1
            return <button key={phase} className={`phase-node ${completed ? 'completed' : ''} ${available ? 'available' : ''}`} disabled={locked} onClick={() => startPhase(phase)}>
              <span className="phase-icon">{locked ? <Lock size={19} /> : completed ? <Check size={22} /> : <WandSparkles size={23} />}</span>
              <span className="phase-copy"><small>FASE {phase}</small><strong>{phaseName(phase)}</strong><em>{phaseRate(phase).toFixed(2)}×</em></span>
              <span className="phase-stars">{[1,2,3].map(star => <Star key={star} size={14} fill={completed ? 'currentColor' : 'none'} />)}</span>
            </button>
          })}
          {completedPhases < TOTAL_PHASES && freeModeCard}
        </section>
      </main>
    </div>
  )

  if (showIntroduction) return (
    <div className="lesson-intro-page">
      <header className="magic-topbar">
        <div className="magic-brand"><span><WandSparkles size={22} /></span><div>SpeakUp<small>Academia de Inglês Mágico</small></div></div>
        <button className="intro-map-button" onClick={returnToJourney}><ArrowLeft size={17} /> Voltar ao mapa</button>
      </header>
      <main className="intro-main">
        <div className="intro-breadcrumb"><Sparkles size={14} /> {phaseRealm(currentPhase)} · Fase {currentPhase} · {phaseName(currentPhase)}</div>
        <section className="teacher-lesson">
          <aside className="teacher-panel">
            <div className="teacher-portrait" style={{'--teacher-color': selectedTeacher.color} as React.CSSProperties}><img src={selectedTeacher.avatar} alt={`Retrato de ${selectedTeacher.name}`} /></div>
            <span>MESTRE {selectedTeacher.name.toUpperCase()}</span>
            <h1>Antes do desafio,<br/><em>vamos aprender.</em></h1>
            <p>Eu vou explicar esta frase passo a passo. Ouça, observe e pratique sem pressa.</p>
            <button onClick={speakIntroduction} disabled={ttsStatus === 'loading'}><Volume2 size={18} /> {ttsStatus === 'loading' ? 'Preparando áudio...' : 'Ouvir explicação'}</button>
          </aside>

          <article className="lesson-board">
            <div className="board-heading"><div><span>OBJETIVO DA FASE</span><h2>{activityMode === 'pronunciation' ? 'Pronunciar uma frase do dia a dia' : 'Ouvir e traduzir uma expressão'}</h2></div><div className="rate-rune"><small>VELOCIDADE</small><strong>{phaseRate(currentPhase).toFixed(2)}×</strong></div></div>
            <div className="teacher-message"><span>1</span><div><strong>{activityMode === 'pronunciation' ? 'Conheça a frase' : 'Prepare seus ouvidos'}</strong><p>{activityMode === 'pronunciation' ? 'Use esta expressão em situações reais. Toque nas palavras para ouvir individualmente durante o exercício.' : 'O Mestre falará em inglês. Escute com atenção e responda dizendo o significado em português.'}</p></div></div>
            {activityMode === 'pronunciation' ? <div className="intro-phrase"><small>EM INGLÊS</small><strong>“{lesson.text}”</strong><small>EM PORTUGUÊS</small><p>{lesson.translation}</p></div> : <div className="intro-listening-card"><Headphones size={28} /><div><small>DESAFIO DE ESCUTA</small><strong>A expressão ficará oculta</strong><p>Você ouvirá a frase somente em áudio para treinar a compreensão real.</p></div></div>}
            <div className="teacher-message"><span>2</span><div><strong>{activityMode === 'pronunciation' ? 'Observe a pronúncia' : 'Escute na velocidade da fase'}</strong><p>{activityMode === 'pronunciation' ? 'Esta escrita é uma aproximação dos sons para quem fala português.' : 'Você pode repetir o áudio e usar uma dica de contexto sem revelar a tradução completa.'}</p></div></div>
            {activityMode === 'pronunciation' ? <div className="pronunciation-scroll"><Volume2 size={19} /><div><small>PRONÚNCIA GUIADA</small><strong>{lesson.pronunciation}</strong></div><button onClick={() => speak(lesson.text)} aria-label="Ouvir frase em inglês"><Play size={17} fill="currentColor" /></button></div> : <div className="pronunciation-scroll listening-preview"><Headphones size={19} /><div><small>PRÉVIA DE ESCUTA</small><strong>{phaseRate(currentPhase).toFixed(2)}× · sem texto na tela</strong></div><button onClick={() => playTTS(lesson.text, playbackRate, 'en-US')} aria-label="Ouvir expressão em inglês"><Play size={17} fill="currentColor" /></button></div>}
            <div className="teacher-message"><span>3</span><div><strong>Como completar a fase</strong><p>{activityMode === 'pronunciation' ? <>Ouça a frase, treine os blocos e fale quando estiver pronto. Alcance pelo menos <b>80% de clareza</b> para conquistar 3 estrelas.</> : <>Ouça, compreenda e fale a tradução em português. Alcance pelo menos <b>80% de precisão</b> para conquistar 3 estrelas.</>}</p></div></div>
            <div className="intro-actions"><div><Lightbulb size={18} /><span><b>Dica de {selectedTeacher.name}:</b> {activityMode === 'pronunciation' ? lesson.tip : lesson.listeningContext}</span></div><button onClick={beginExercise}>Começar exercício <WandSparkles size={18} /></button></div>
          </article>
        </section>
      </main>
    </div>
  )

  return (
    <div
      className={`app-shell ${magicPracticeTheme ? 'practice-magic-theme' : ''}`}
      style={{
        '--master-accent': selectedTeacher.theme.accent,
        '--master-accent-dark': selectedTeacher.theme.dark,
        '--master-glow': selectedTeacher.theme.glow,
        '--master-background': selectedTeacher.theme.background,
      } as React.CSSProperties}
    >
      <header className="exercise-topbar">
        <button className="exercise-back" onClick={returnToJourney} aria-label="Voltar ao mapa"><ArrowLeft size={19} /> Mapa</button>
        <div className="brand" aria-label="SpeakUp">
          <span className="brand-mark"><Volume2 size={22} /></span>
          <span>Speak<span>Up</span></span>
        </div>
        <div className="exercise-phase"><span>FASE {currentPhase}</span><strong>{phaseName(currentPhase)}</strong></div>
      </header>

      <main id="practice" className="focused-practice-main">
        <div className="progress-row">
          <span>Fase {currentPhase} de {TOTAL_PHASES}</span>
          <div className="progress-track"><div style={{ width: `${(currentPhase / TOTAL_PHASES) * 100}%` }} /></div>
          <strong>{activityMode === 'pronunciation' ? 'Conversação' : 'Ouvinte'}</strong>
        </div>

        <section className="practice-grid">
          <article className="coach-card">
            <div className="coach-profile">
              <button className="coach-master-button" type="button" onClick={() => { stopTTS(); setShowExerciseMasterPicker((visible) => !visible) }} aria-expanded={showExerciseMasterPicker} disabled={status === 'listening'} title="Trocar Mestre">
                <span className="coach-avatar" style={{'--teacher-color': selectedTeacher.color} as React.CSSProperties}><img src={selectedTeacher.avatar} alt={`Mestre ${selectedTeacher.name}`} /><span className="online" /></span>
                <span className="coach-master-name"><strong>{selectedTeacher.name}</strong><small>Seu mestre · trocar</small></span>
                <ChevronDown size={16} />
              </button>
              <div className="coach-help-actions">
                <button onClick={explainExercise}><HelpCircle size={16} /> Como fazer</button>
                <button className={showExerciseTip ? 'active' : ''} onClick={toggleExerciseTip}><Lightbulb size={16} /> Dica</button>
                <button className={`magic-theme-button ${magicPracticeTheme ? 'active' : ''}`} onClick={toggleMagicPracticeTheme} aria-pressed={magicPracticeTheme}><WandSparkles size={16} /> Tema mágico</button>
              </div>
            </div>

            {showExerciseMasterPicker && <div className="exercise-master-picker" aria-label="Escolha quem vai guiar esta atividade">
              <span>QUEM VAI GUIAR VOCÊ?</span>
              <div>{teachers.map((teacher) => <button type="button" key={teacher.id} className={teacher.id === teacherId ? 'selected' : ''} onClick={() => void changeExerciseMaster(teacher)}>
                <i style={{'--teacher-color': teacher.color} as React.CSSProperties}><img src={teacher.avatar} alt="" /></i>
                <span><strong>{teacher.name}</strong><small>{teacher.role}</small></span>
                {teacher.id === teacherId && <Check size={15} />}
              </button>)}</div>
            </div>}

            {showExerciseTip && <div className="inline-master-tip">
              <div><Lightbulb size={17} /><span><b>Dica de {selectedTeacher.name}</b>{activityMode === 'pronunciation' ? lesson.tip : lesson.listeningContext}</span></div>
              {activityMode === 'pronunciation' ? <button onClick={() => speak(lesson.focus)}><Play size={14} fill="currentColor" /> Ouvir “{lesson.focus}”</button> : <>
                <p className="listening-keywords"><b>Palavras-chave:</b> {lesson.listeningKeywords.join(' · ')}</p>
                <button onClick={() => speak(lesson.text, Math.max(0.5, playbackRate - 0.15))}><Play size={14} fill="currentColor" /> Ouvir mais devagar</button>
              </>}
            </div>}

            <div className="instruction">{activityMode === 'pronunciation' ? 'OUÇA E REPITA' : 'ESCUTE E TRADUZA'}</div>
            {activityMode === 'pronunciation' ? <>
            <h2 className="interactive-sentence">
              <span aria-hidden="true">“</span>
              {lesson.text.split(' ').map((word, index) => <span key={`${word}-${index}`}>
                <button
                  type="button"
                  className={activeWord === index ? 'speaking' : ''}
                  onClick={() => speakWord(word, index)}
                  aria-label={`Ouvir a pronúncia de ${word.replace(/[^a-zA-Z'-]/g, '')}`}
                  title={`Ouvir “${word.replace(/[^a-zA-Z'-]/g, '')}”`}
                >{word}</button>{index < lesson.text.split(' ').length - 1 ? ' ' : ''}
              </span>)}
              <span aria-hidden="true">”</span>
            </h2>
            <div className={`sentence-translation ${activeWord !== null ? 'word-selected' : ''}`} aria-live="polite">
              {activeWord !== null ? <>
                <span>{lesson.text.split(' ')[activeWord].replace(/[^a-zA-Z'-]/g, '')}</span>
                <b>=</b>
                <strong>{lesson.wordTranslations[activeWord]}</strong>
              </> : <>
                <span>TRADUÇÃO</span>
                <strong>{lesson.translation}</strong>
              </>}
            </div>
            <div className="phrase-chunks">
              <span>TREINE POR PARTES</span>
              <div>
                {lesson.chunks.map((chunk, index) => <button type="button" key={chunk} onClick={() => speak(chunk)}>
                  <Volume2 size={14} /> <b>{index + 1}</b> {chunk}
                </button>)}
              </div>
            </div>
            </> : <div className="listening-challenge">
              <div className="listening-orb"><Headphones size={32} /></div>
              <span>EXPRESSÃO OCULTA</span>
              <h2>Ouça com atenção</h2>
              <p>Depois, diga em português o que você compreendeu.</p>
              {listeningErrorCount >= 10 && <div className="listening-reveal" role="status" aria-live="polite">
                <small>AJUDA LIBERADA</small>
                <strong>“{lesson.text}”</strong>
                <p>Agora leia a expressão, escute novamente e diga o significado em português.</p>
              </div>}
            </div>}
            <div className="playback-controls">
              <button className="listen-button" onClick={() => speak()}>
                <span><Volume2 size={22} /></span>
                {activityMode === 'pronunciation' ? 'Ouvir novamente' : 'Ouvir expressão'}
              </button>
              <button className={`speed-button ${playbackRate < 0.9 ? 'selected' : ''}`} onClick={() => setPlaybackRate((rate) => rate === 0.65 ? 0.8 : rate === 0.8 ? 0.95 : 0.65)}>
                <span>{playbackRate.toFixed(2).replace(/0$/, '')}×</span> {playbackRate === 0.65 ? 'Iniciante' : playbackRate === 0.8 ? 'Treino' : 'Natural'} <ChevronDown size={16} />
              </button>
            </div>

            <div className="divider" />

            <div className={`voice-zone ${status}`}>
              {status === 'idle' && <>
                <button className="mic-button" onClick={startListening} disabled={!supported}><Mic size={30} /></button>
                <h3>{supported ? (activityMode === 'pronunciation' ? 'Toque para falar' : 'Toque para responder') : 'Use Chrome ou Edge para ativar o microfone'}</h3>
                <p>{activityMode === 'pronunciation' ? 'Fale a frase em inglês. Eu vou ouvir e ajudar.' : 'Diga em português o significado da expressão que você ouviu.'}</p>
              </>}
              {status === 'listening' && <>
                <button className="mic-button recording" onClick={stopListening}><Pause size={28} /></button>
                <h3>{activityMode === 'pronunciation' ? 'Estou ouvindo...' : 'Estou ouvindo sua tradução...'}</h3>
                <p>{transcript || (activityMode === 'pronunciation' ? 'Pode falar a frase agora' : 'Pode responder em português')}</p>
                <div className="wave"><i /><i /><i /><i /><i /><i /><i /></div>
              </>}
              {(status === 'success' || status === 'retry') && <>
                <div className={`result-icon ${status}`}>{status === 'success' ? <Check /> : <RotateCcw />}</div>
                <h3>{status === 'success' ? teacherId === 'merlin' ? 'Aprovado — bom trabalho!' : 'Muito bem! Você conseguiu.' : activityMode === 'pronunciation' ? pronunciationIssueTitle(feedbackReason, score, currentFeedback.title) : currentFeedback.title}</h3>
                <p className="transcript">“{transcript || 'Não consegui identificar sua fala.'}”</p>
                {status === 'retry' && <div className="correct-speech">
                  {activityMode === 'pronunciation' ? <>
                    <span>{feedbackReason === 'missing'
                      ? `${currentMissedWords.length === 1 ? `Faltou a palavra: ${currentMissedWords[0]}.` : `Faltaram as palavras: ${currentMissedWords.join(', ')}.`} Diga a frase completa:`
                      : feedbackReason === 'extra'
                        ? `${currentExtraWords.length === 1 ? `Você acrescentou ou repetiu a palavra: ${currentExtraWords[0]}.` : `Você acrescentou ou repetiu as palavras: ${currentExtraWords.join(', ')}.`} Diga somente a frase completa:`
                        : feedbackReason === 'substitution'
                          ? `Você disse ${currentExtraWords.join(', ')} no lugar de ${currentMissedWords.join(', ')}. Diga a frase correta:`
                          : feedbackReason === 'order'
                            ? 'Todas as palavras apareceram, mas ficaram fora da ordem. Diga a frase na ordem correta:'
                            : 'Você precisa pronunciar assim:'}</span>
                    <strong>“{lesson.text}”</strong>
                  </> : <span>Sua resposta ainda precisa de alguns ajustes. Use a pista do Mestre, escute novamente e tente preservar o sentido da expressão.</span>}
                </div>}
                {status === 'success' && activityMode === 'listening' && <div className="correct-speech success-translation"><span>TRADUÇÃO RECONHECIDA</span><strong>{lesson.translation}</strong></div>}
                {status === 'success' && activityMode === 'pronunciation' && currentPronunciationMatch.ignoredArtifacts.length > 0 && <div className="correct-speech success-translation">
                  <span>AJUSTE AUTOMÁTICO DO RECONHECIMENTO</span>
                  <strong>Desconsideramos uma repetição de “{currentPronunciationMatch.ignoredArtifacts.join(', ')}” inserida pelo reconhecimento de voz.</strong>
                </div>}
                <div className="score-line"><span>{activityMode === 'pronunciation' ? 'Clareza da pronúncia' : 'Precisão da tradução'}</span><strong>{score}%</strong></div>
                {status === 'retry' && <div className="pronunciation-help">
                  {activityMode === 'pronunciation' ? <>
                    <span>COMO PRONUNCIAR</span>
                    <strong>{lesson.pronunciation}</strong>
                    {transcript && missedWords(transcript, lesson.text).length > 0 && <p>Pratique: <b>{missedWords(transcript, lesson.text).slice(0, 4).join(' · ')}</b></p>}
                    <button onClick={() => speak(lesson.text, 0.62)}><Volume2 size={17} /> Ouvir pronúncia lentamente</button>
                  </> : <>
                    <span>PISTA DO MESTRE</span>
                    <strong>{lesson.listeningContext}</strong>
                    <p>Palavras-chave: <b>{lesson.listeningKeywords.join(' · ')}</b></p>
                    <button onClick={() => speak(lesson.text, Math.max(0.5, playbackRate - 0.15))}><Headphones size={17} /> Ouvir mais devagar</button>
                  </>}
                </div>}
                <button className="try-button" onClick={startListening}><Mic size={18} /> {activityMode === 'pronunciation' ? 'Falar novamente' : 'Responder novamente'}</button>
              </>}
            </div>
          </article>

        </section>

        <div className="bottom-actions">
          {progressSyncError && <p className="progress-sync-error" role="alert">{progressSyncError}</p>}
          <button className="continue" onClick={status === 'success' ? () => void completeAndContinue() : nextLesson} disabled={status !== 'success' || progressSyncing}>{progressSyncing ? 'Salvando progresso...' : status === 'success' ? 'Concluir fase' : activityMode === 'pronunciation' && score >= 80 ? 'Corrija a frase completa para avançar' : 'Alcance 80% para avançar'} <span>{status === 'success' ? <Check size={18} /> : <Lock size={16}/>}</span></button>
        </div>
      </main>
    </div>
  )
}

export default App
