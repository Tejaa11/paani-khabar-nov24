import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { listen } from './speech'
class Recognizer {
  static last: Recognizer
  onresult?: (e: unknown) => void
  onerror?: (e: unknown) => void
  onspeechstart?: () => void
  lang = ''
  constructor() {
    Recognizer.last = this
  }
  start() {}
  abort() {}
}
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', { webkitSpeechRecognition: Recognizer })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
it('selects the Gujarati locale and delivers the recognised transcript', async () => {
  const p = listen('gu', new AbortController().signal, () => {})
  expect(Recognizer.last.lang).toBe('gu-IN')
  Recognizer.last.onresult?.({
    results: [[{ transcript: 'હા', confidence: 0.9 }]],
  })
  expect(await p).toEqual({ transcript: 'હા', confidence: 0.9 })
})
it('returns silence after six seconds', async () => {
  const p = listen('hi', new AbortController().signal, () => {})
  await vi.advanceTimersByTimeAsync(6000)
  expect(await p).toEqual({ silence: true })
})
it('aborts a microphone request when the caller types or hangs up', async () => {
  const ctrl = new AbortController(),
    p = listen('en', ctrl.signal, () => {})
  ctrl.abort()
  await expect(p).rejects.toMatchObject({ name: 'AbortError' })
})
