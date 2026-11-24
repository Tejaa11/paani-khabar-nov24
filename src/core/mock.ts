// Temporary integration fixtures. Only the prompts listed here are recognised.
// Swap this module out for Mayank's data and Parth's tested exports at integration.
import type {
  FlowCtx,
  FlowDeps,
  FlowInput,
  FlowResult,
  FlowStateName,
  Hazard,
  Depth,
  Landmark,
  Lang,
  Parsed,
  Report,
  RouteFacts,
  Status,
} from './types'
import { label } from './phrases'
export const LANDMARKS: Landmark[] = [
  { name: 'Udhna Darwaja', lat: 21.1819, lng: 72.8371 },
  { name: 'Majura Gate', lat: 21.1816, lng: 72.819 },
  { name: 'Athwa Gate', lat: 21.1842, lng: 72.8082 },
  { name: 'Udhna Station', lat: 21.1711, lng: 72.8625 },
  { name: 'Surat Railway Station', lat: 21.2045, lng: 72.8408 },
]
export const getLandmark = (name: string) =>
  LANDMARKS.find((p) => p.name === name)
export const examples = {
  en: {
    report: 'Knee-deep water near Udhna Station',
    ask: 'From Udhna Station to Surat Railway Station?',
  },
  hi: {
    report: 'उधना स्टेशन के पास घुटने तक पानी है',
    ask: 'उधना स्टेशन से सूरत रेलवे स्टेशन तक रास्ता कैसा है?',
  },
  gu: {
    report: 'ઉધના સ્ટેશન પાસે ઘૂંટણ સુધી પાણી છે',
    ask: 'ઉધના સ્ટેશનથી સુરત રેલવે સ્ટેશન સુધી રસ્તો કેવો છે?',
  },
}
const min = 60000
let reports: Report[] = []
const storageKey = 'paani-khabar:fixture-reports:v1'
export function seed(now = Date.now()) {
  reports = LANDMARKS.slice(0, 3).map((place, i) => {
    const time = now - [8, 15, 5][i] * min
    return {
      id: 'seed-' + i,
      landmark: place.name,
      hazard: 'waterlogging',
      depth: i === 1 ? 'waist' : 'knee',
      callerIds: i === 0 ? ['sample-1', 'sample-2'] : ['sample-3'],
      createdAt: time,
      lastConfirmedAt: time,
      clearedAt: i === 2 ? time : undefined,
    }
  })
}
export function load() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (
      Array.isArray(data) &&
      data.length &&
      data.every(
        (r) =>
          r &&
          typeof r.id === 'string' &&
          getLandmark(r.landmark) &&
          r.hazard === 'waterlogging' &&
          Array.isArray(r.callerIds) &&
          Number.isFinite(r.lastConfirmedAt),
      )
    )
      reports = data
  } catch {
    /* In private browsing the demo can still use memory. */
  }
}
export function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(reports))
  } catch {
    /* memory fallback */
  }
}
export const allReports = () => reports.slice()
export function statusOf(r: Report, now = Date.now()): Status {
  if (now - Math.max(r.clearedAt ?? 0, r.lastConfirmedAt) >= 30 * min)
    return 'expired'
  return r.clearedAt !== undefined
    ? 'cleared'
    : r.callerIds.length > 1
      ? 'confirmed'
      : 'unconfirmed'
}
export const activeReports = (now = Date.now()) =>
  reports.filter((r) => statusOf(r, now) !== 'expired')
export function confirmReport(id: string, callerId: string, now = Date.now()) {
  const r = reports.find((r) => r.id === id)
  if (r) {
    r.callerIds = [...new Set([...r.callerIds, callerId])]
    r.lastConfirmedAt = now
  }
  return r
}
export function addReport(
  input: { landmark: string; hazard: Hazard; depth?: Depth; callerId: string },
  now = Date.now(),
) {
  const prior = activeReports(now).find(
    (r) =>
      !r.clearedAt &&
      r.hazard === input.hazard &&
      r.landmark === input.landmark,
  )
  if (prior) return confirmReport(prior.id, input.callerId, now)!
  const { callerId, ...fact } = input
  const r = {
    ...fact,
    id: crypto.randomUUID(),
    createdAt: now,
    lastConfirmedAt: now,
    callerIds: [callerId],
  }
  reports.push(r)
  return r
}
export function reconfirm(id: string, now = Date.now()) {
  const r = reports.find((r) => r.id === id)
  if (r) {
    r.lastConfirmedAt = now
    delete r.clearedAt
  }
}
export function markCleared(id: string, now = Date.now()) {
  const r = reports.find((r) => r.id === id)
  if (r) r.clearedAt = now
}
export function matchLandmark(text: string) {
  return LANDMARKS.filter((p) =>
    text.toLowerCase().includes(p.name.toLowerCase()),
  ).map((p) => ({ name: p.name, score: 1 }))
}
export function parseTranscript(text: string, langHint: Lang = 'en'): Parsed {
  const s = text
    .trim()
    .toLowerCase()
    .replace(/[.?!।]+$/, '')
  for (const language of ['gu', 'hi', 'en'] as const) {
    const ex = examples[language]
    if (s === ex.report.toLowerCase())
      return {
        intent: 'report',
        language,
        landmark: 'Udhna Station',
        hazard: 'waterlogging',
        depth: 'knee',
        confidence: 1,
      }
    if (s === ex.ask.toLowerCase().replace(/[?]$/, ''))
      return {
        intent: 'ask',
        language,
        landmark: 'Udhna Station',
        destination: 'Surat Railway Station',
        confidence: 1,
      }
  }
  if (['yes', 'haan', 'ha', 'हाँ', 'हां', 'હા'].includes(s))
    return { intent: 'yes', language: langHint, confidence: 1 }
  if (['no', 'nahi', 'ना', 'नहीं', 'ના'].includes(s))
    return { intent: 'no', language: langHint, confidence: 1 }
  return { intent: 'other', language: langHint, confidence: 0 }
}
// The one scripted corridor contains just Udhna Station's caller-submitted fixture.
export function routeFacts(
  start: string | undefined,
  end: string,
  rows: Report[],
  now = Date.now(),
): RouteFacts {
  const hazards = rows
    .filter(
      (r) =>
        start === 'Udhna Station' &&
        end === 'Surat Railway Station' &&
        r.landmark === start &&
        ['confirmed', 'unconfirmed'].includes(statusOf(r, now)),
    )
    .map((r) => ({
      landmark: r.landmark,
      hazard: r.hazard,
      depth: r.depth,
      ageMin: Math.floor((now - r.lastConfirmedAt) / min),
      confirmed: statusOf(r, now) === 'confirmed',
    }))
  return { hazards, noReports: !hazards.length }
}
export function buildAnswer(facts: RouteFacts, lang: Lang) {
  const h = facts.hazards[0]
  if (!h)
    return {
      en: "No recent reports on this route. I can't confirm it's clear.",
      hi: 'इस रास्ते की हाल की रिपोर्ट नहीं है। मैं रास्ता साफ़ होने की पुष्टि नहीं कर सकता।',
      gu: 'આ રસ્તાની તાજેતરની જાણ નથી. રસ્તો ખુલ્લો છે તેની ખાતરી આપી શકાતી નથી.',
    }[lang]
  const depth = h.depth ? label(h.depth, lang) : ''
  return {
    en: `${h.confirmed ? 'Two callers' : 'One caller'} reported ${depth} water near ${h.landmark} ${h.ageMin} minutes ago.`,
    hi: `${h.confirmed ? 'दो लोगों' : 'एक व्यक्ति'} ने ${h.ageMin} मिनट पहले ${h.landmark} के पास ${depth} पानी बताया।`,
    gu: `${h.confirmed ? 'બે લોકોએ' : 'એક વ્યક્તિએ'} ${h.ageMin} મિનિટ પહેલાં ${h.landmark} પાસે ${depth} પાણીની જાણ કરી.`,
  }[lang]
}
export function step(
  state: FlowStateName,
  input: FlowInput,
  ctx: FlowCtx,
  deps: FlowDeps,
): FlowResult {
  const result = (
    next: FlowStateName,
    key: FlowResult['say']['key'],
    params?: Record<string, string | number>,
    effects: FlowResult['effects'] = [],
  ): FlowResult => ({ next, say: { key, params }, ctx, effects })
  const end = () => result('goodbye', 'goodbye', {}, [{ type: 'endCall' }])
  if ('silence' in input) {
    ctx = { ...ctx, silenceCount: ctx.silenceCount + 1 }
    return ctx.silenceCount > 1 ? end() : result(state, 'silence_reprompt')
  }
  ctx = { ...ctx, lang: input.language, silenceCount: 0 }
  if (state === 'awaitConfirm' && ctx.draft?.landmark && ctx.draft.hazard) {
    if (input.intent === 'yes')
      return result('offerCallback', 'thanks_logged', {}, [
        {
          type: 'addReport',
          landmark: ctx.draft.landmark,
          hazard: ctx.draft.hazard,
          depth: ctx.draft.depth,
        },
      ])
    if (input.intent === 'no') {
      ctx = { ...ctx, draft: undefined }
      return result('awaitIntent', 'ask_landmark')
    }
  }
  if (state === 'offerCallback') {
    if (input.intent === 'yes' && ctx.draft?.landmark)
      return result('goodbye', 'goodbye', {}, [
        { type: 'scheduleCallback', landmark: ctx.draft.landmark },
        { type: 'endCall' },
      ])
    if (input.intent === 'no') return end()
  }
  if (state === 'awaitIntent' && input.intent === 'report') {
    ctx = {
      ...ctx,
      draft: {
        landmark: input.landmark,
        hazard: input.hazard,
        depth: input.depth,
      },
    }
    return result('awaitConfirm', 'read_back', {
      landmark: input.landmark!,
      hazard: input.hazard!,
      depth: input.depth!,
    })
  }
  if (state === 'awaitIntent' && input.intent === 'ask' && input.destination) {
    ctx = { ...ctx, start: input.landmark, destination: input.destination }
    return result('answered', 'answer', {
      text: deps.answerRoute(ctx.start, input.destination, ctx.lang),
    })
  }
  return result(state, 'didnt_catch')
}
