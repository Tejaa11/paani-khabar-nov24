import { useEffect, useRef, useState } from 'react'
import {
  addReport,
  allReports,
  buildAnswer,
  load,
  markCleared,
  parseTranscript,
  phrase,
  reconfirm,
  routeFacts,
  seed,
  step,
} from '../core'
import type { FlowCtx, FlowStateName, Lang, Parsed } from '../core'
import { hasRecognition, listen, speak, stopSpeaking } from '../voice/speech'

export const languages: Record<Lang, string> = {
  hi: 'Hindi',
  gu: 'Gujarati',
  en: 'English',
}
type Callback = {
  id: string
  landmark: string
  caller: string
  lang: Lang
  due: number
}
type Notes = {
  offset: number
  callbacks: Callback[]
  sources: Record<string, Lang>
}
const key = 'paani-khabar:call-session:v1'
function readNotes(): Notes {
  try {
    const x = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (
      x &&
      Number.isFinite(x.offset) &&
      Array.isArray(x.callbacks) &&
      x.sources &&
      typeof x.sources === 'object'
    )
      return x
  } catch {
    /* storage is optional */
  }
  return { offset: 0, callbacks: [], sources: {} }
}
type Message = {
  who: 'You' | 'Paani Khabar'
  text: string
  lang: Lang
  badge?: string
}
type Session = {
  state: FlowStateName
  ctx: FlowCtx
  reportId?: string
  callback?: Callback
  reportLang?: Lang
  unclear: number
}
type Phase =
  | 'Ready'
  | 'Listening'
  | 'Thinking'
  | 'Speaking'
  | 'Type a reply'
  | 'Call ended'
const context = (callerId: string, lang: Lang): FlowCtx => ({
  callerId,
  lang,
  lowConfidenceCount: 0,
  yesNoUnclearCount: 0,
  silenceCount: 0,
})
export function useCall() {
  const [notes, setNotes] = useState(readNotes)
  const meta = useRef(notes)
  const [caller, setCaller] = useState('A'),
    [language, setLanguage] = useState<Lang>('hi')
  const [phase, setPhase] = useState<Phase>('Ready'),
    [active, setActive] = useState(false)
  const [messages, setMessages] = useState<Message[]>([]),
    [understood, setUnderstood] = useState<Parsed>()
  const [error, setError] = useState(''),
    [route, setRoute] = useState<string[]>()
  const [reports, setReports] = useState(() => {
    load()
    seed(Date.now() + notes.offset)
    return allReports()
  })
  const [clock, setClock] = useState(Date.now)
  const session = useRef<Session | null>(null),
    ctrl = useRef(new AbortController())
  const typed = useRef(false)
  const now = () => Date.now() + meta.current.offset
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 10000)
    return () => {
      clearInterval(t)
      ctrl.current.abort()
    }
  }, [])
  function update(update: Partial<Notes>) {
    meta.current = { ...meta.current, ...update }
    setNotes(meta.current)
    try {
      localStorage.setItem(key, JSON.stringify(meta.current))
    } catch {
      /* keep in memory */
    }
  }
  function interrupt() {
    ctrl.current.abort()
    stopSpeaking()
    ctrl.current = new AbortController()
    return ctrl.current.signal
  }
  function close() {
    interrupt()
    session.current = null
    setActive(false)
    setPhase('Call ended')
  }
  function append(
    who: Message['who'],
    text: string,
    lang: Lang,
    badge?: string,
  ) {
    setMessages((m) => [...m, { who, text, lang, badge }])
  }
  function persist() {
    setReports(allReports())
    setClock(Date.now())
  }
  async function hear(signal: AbortSignal) {
    const s = session.current
    if (!s || signal.aborted || typed.current) return
    if (!hasRecognition()) {
      setError("Couldn't hear you. Type instead.")
      setPhase('Type a reply')
      return
    }
    setPhase('Listening')
    try {
      const input = await listen(s.ctx.lang, signal, stopSpeaking)
      if (!signal.aborted)
        void receive('silence' in input ? undefined : input.transcript, false)
    } catch {
      if (!signal.aborted) {
        typed.current = true
        setError("Couldn't hear you. Type instead.")
        setPhase('Type a reply')
      }
    }
  }
  async function say(text: string, lang: Lang, finish = false, badge?: string, onComplete?: () => void) {
    const signal = interrupt()
    append('Paani Khabar', text, lang, badge)
    setPhase('Speaking')
    // Run a listener alongside synthesis. Actual caller speech interrupts the utterance.
    const guard = new AbortController()
    const cancelGuard = () => guard.abort()
    signal.addEventListener('abort', cancelGuard, { once: true })
    let barging = false
    if (!finish && !typed.current && hasRecognition()) {
      void listen(
        lang,
        guard.signal,
        () => {
          barging = true
          stopSpeaking()
          setPhase('Listening')
        },
        19000,
      )
        .then((input) => {
          if (!guard.signal.aborted && !signal.aborted && barging)
            void receive(
              'silence' in input ? undefined : input.transcript,
              false,
            )
        })
        .catch(() => {
          if (barging && !guard.signal.aborted && !signal.aborted) {
            typed.current = true
            setPhase('Type a reply')
            setError("Couldn't hear you. Type instead.")
          }
        })
    }
    await speak(text, lang, signal)
    if (signal.aborted) return
    if (barging) return
    cancelGuard()
    signal.removeEventListener('abort', cancelGuard)
    if (finish) {
      close()
      return
    }
    if (onComplete) {
      onComplete()
      return
    }
    if (typed.current) setPhase('Type a reply')
    else void hear(signal)
  }
  function begin(cb?: Callback) {
    interrupt()
    const lang = cb?.lang ?? language,
      id = cb?.caller ?? caller
    setCaller(id)
    setLanguage(lang)
    setMessages([])
    setUnderstood(undefined)
    setRoute(undefined)
    setError('')
    if (cb) update({ callbacks: meta.current.callbacks.filter(item => item !== cb) })
    session.current = {
      state: 'awaitIntent',
      ctx: context(id, lang),
      callback: cb,
      unclear: 0,
    }
    typed.current = false
    setActive(true)
    void say(
      cb
        ? phrase('callback_prompt', lang, { landmark: cb.landmark })
        : phrase('greeting', lang),
      lang,
    )
  }
  function useText() {
    if (session.current) {
      typed.current = true
      interrupt()
      setPhase('Type a reply')
    }
  }
  function receive(text?: string, fromKeyboard = true) {
    const s = session.current
    if (!s || (text !== undefined && !text.trim())) return
    interrupt()
    if (fromKeyboard) typed.current = true
    setError('')
    setPhase('Thinking')
    const parsed =
      text === undefined ? undefined : parseTranscript(text, s.ctx.lang)
    if (parsed) {
      setUnderstood(parsed)
      append('You', text!, parsed.language)
    }
    if (s.callback) {
      const cb = s.callback
      if (parsed?.intent === 'yes' || parsed?.intent === 'no') {
        if (parsed.intent === 'yes') reconfirm(cb.id, now())
        else markCleared(cb.id, now())
        persist()
      } else if (++s.unclear < 2) {
        void say(
          phrase('callback_prompt', cb.lang, { landmark: cb.landmark }),
          cb.lang,
        )
        return
      }
      void say(phrase('goodbye', cb.lang), cb.lang, true)
      return
    }
    if (parsed?.intent === 'report' && parsed.hazard) s.reportLang = parsed.language
    let badge: string | undefined
    const result = step(s.state, parsed ?? { silence: true }, s.ctx, {
      answerRoute(start, end, lang) {
        if (!start) return phrase('ask_start', lang)
        const rows = allReports(),
          time = now(),
          facts = routeFacts(start, end, rows, time)
        if (start) setRoute([start, end])
        const h = facts.hazards[0]
        const source =
          h &&
          rows.find(
            (r) =>
              r.landmark === h.landmark &&
              r.hazard === h.hazard &&
              !r.clearedAt &&
              Math.floor((time - r.lastConfirmedAt) / 60000) === h.ageMin,
          )
        const origin = source && meta.current.sources[source.id]
        badge = origin
          ? `Reported in ${languages[origin]} · Answered in ${languages[lang]}`
          : `Answered in ${languages[lang]}`
        return buildAnswer(facts, lang)
      },
    })
    s.state = result.next
    s.ctx = result.ctx
    setLanguage(s.ctx.lang)
    // A route requires two endpoints. Keep the destination for the next turn.
    if (result.next === 'answered' && !s.ctx.start && s.ctx.destination) {
      s.state = 'collectRoute'
      void say(phrase('ask_start', s.ctx.lang), s.ctx.lang)
      return
    }
    for (const effect of result.effects) {
      if (effect.type === 'addReport') {
        const r = addReport({ ...effect, callerId: s.ctx.callerId }, now())
        s.reportId = r.id
        update({
          sources: {
            ...meta.current.sources,
            [r.id]: meta.current.sources[r.id] ?? s.reportLang ?? s.ctx.lang,
          },
        })
        persist()
      }
      if (effect.type === 'scheduleCallback' && s.reportId) {
        const cb = {
          id: s.reportId,
          landmark: effect.landmark,
          caller: s.ctx.callerId,
          lang: s.ctx.lang,
          due: now() + 1200000,
        }
        update({
          callbacks: [
            ...meta.current.callbacks.filter((x) => x.id !== cb.id || x.caller !== cb.caller),
            cb,
          ],
        })
      }
    }
    let out = phrase(result.say.key, s.ctx.lang, result.say.params)
    if (result.say.key === 'wire_warning' && result.next === 'readBack') {
      // Advance the non-interactive warning turn only after speech completes.
      void say(out, s.ctx.lang, false, badge, () => {
        if (session.current !== s || s.state !== 'readBack') return
        const readback = step('readBack', {
          intent: 'other', language: s.ctx.lang, confidence: 0,
        }, s.ctx, { answerRoute: () => '' })
        s.state = readback.next
        s.ctx = readback.ctx
        void say(phrase(readback.say.key, s.ctx.lang, readback.say.params), s.ctx.lang)
      })
      return
    }
    if (result.effects.some(effect => effect.type === 'addReport'))
      out = phrase('thanks_logged', s.ctx.lang) + ' ' + out
    if (result.effects.some(effect => effect.type === 'scheduleCallback'))
      out = phrase('goodbye', s.ctx.lang)
    if (result.next === 'answered') out += ' ' + phrase('goodbye', s.ctx.lang)
    void say(
      out,
      s.ctx.lang,
      result.next === 'answered' ||
        result.effects.some((e) => e.type === 'endCall'),
      badge,
    )
  }
  function fastForward() {
    if (session.current) return
    const offset = meta.current.offset + 1200000
    update({ offset })
    setClock(Date.now())
  }
  useEffect(() => {
    if (session.current) return
    const due = notes.callbacks.find(item => item.due <= clock + notes.offset)
    if (due) begin(due)
  }, [active, clock, notes.callbacks, notes.offset])
  return {
    caller,
    setCaller,
    language,
    setLanguage,
    active,
    phase,
    messages,
    understood,
    error,
    route,
    reports,
    now: clock + notes.offset,
    callbacks: notes.callbacks,
    begin: () => begin(),
    close,
    useText,
    receive,
    fastForward,
    callback: !!session.current?.callback,
    state: session.current?.state,
  }
}
