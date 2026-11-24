import type { Lang } from '../core'

type Result = { transcript: string; confidence: number } | { silence: true }
interface Recognition {
  lang: string
  interimResults: boolean
  onresult:
    | ((e: {
        results: ArrayLike<
          ArrayLike<{ transcript: string; confidence: number }>
        >
      }) => void)
    | null
  onerror: ((e: { error: string }) => void) | null
  onspeechstart: (() => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}
const locales = { en: 'en-IN', hi: 'hi-IN', gu: 'gu-IN' }
const api = () =>
  (window as SpeechWindow).SpeechRecognition ??
  (window as SpeechWindow).webkitSpeechRecognition
export const hasRecognition = () => Boolean(api())
export function listen(
  lang: Lang,
  signal: AbortSignal,
  onSpeech: () => void,
  timeout = 6000,
): Promise<Result> {
  return new Promise((resolve, reject) => {
    const Ctor = api()
    if (!Ctor || signal.aborted) {
      reject(new Error('Microphone unavailable'))
      return
    }
    const rec = new Ctor()
    let timer: ReturnType<typeof setTimeout> | undefined
    function finish(value: Result | Error) {
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      rec.onend = null
      rec.onerror = null
      rec.onresult = null
      rec.onspeechstart = null
      try {
        rec.abort()
      } catch {
        /* an ended session needs no cleanup */
      }
      if (value instanceof Error) reject(value)
      else resolve(value)
    }
    const abort = () => finish(new DOMException('Cancelled', 'AbortError'))
    signal.addEventListener('abort', abort, { once: true })
    rec.lang = locales[lang]
    rec.interimResults = false
    rec.onspeechstart = () => {
      clearTimeout(timer)
      onSpeech()
      timer = setTimeout(() => finish({ silence: true }), 15000)
    }
    rec.onresult = (e) => {
      const r = e.results[0]?.[0]
      finish(
        r?.transcript
          ? { transcript: r.transcript, confidence: r.confidence }
          : { silence: true },
      )
    }
    rec.onerror = (e) =>
      finish(e.error === 'no-speech' ? { silence: true } : new Error(e.error))
    rec.onend = () => finish({ silence: true })
    timer = setTimeout(() => finish({ silence: true }), timeout)
    try {
      rec.start()
    } catch {
      finish(new Error('Microphone unavailable'))
    }
  })
}
export function stopSpeaking() {
  window.speechSynthesis?.cancel()
}
export function speak(
  text: string,
  lang: Lang,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis
    if (!synth || signal.aborted) {
      resolve()
      return
    }
    const utter = new SpeechSynthesisUtterance(text)
    const voices = synth.getVoices()
    const voice =
      voices.find((v) => v.lang.replace('_', '-') === locales[lang]) ??
      voices.find((v) => v.lang.startsWith(lang)) ??
      (lang === 'gu' ? voices.find((v) => v.lang.startsWith('hi')) : undefined)
    if (lang === 'gu' && !voices.some((v) => v.lang.startsWith('gu')))
      console.info('Gujarati voice unavailable. Installed voice locales:', [
        ...new Set(voices.map((v) => v.lang)),
      ])
    utter.lang = voice?.lang ?? locales[lang]
    if (voice) utter.voice = voice
    let finished = false
    const done = () => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
      resolve()
    }
    const cancel = () => {
      done()
      synth.cancel()
    }
    const timer = setTimeout(cancel, 18000)
    utter.onend = done
    utter.onerror = done
    signal.addEventListener('abort', cancel, { once: true })
    try {
      synth.speak(utter)
    } catch {
      done()
    }
  })
}
