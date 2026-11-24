import { describe, expect, it } from 'vitest'
import { phrase } from './phrases'
import type { Lang, PhraseKey } from './types'
const prompts: PhraseKey[] = [
  'greeting',
  'didnt_catch',
  'ask_landmark',
  'ask_hazard',
  'ask_depth',
  'read_back',
  'thanks_logged',
  'offer_callback',
  'callback_prompt',
  'ask_start',
  'ask_destination',
  'pick_candidate',
  'silence_reprompt',
  'wire_warning',
  'answer',
  'goodbye',
]
describe.each(['hi', 'gu', 'en'] as Lang[])('%s prompts', (lang) => {
  it('renders every prompt and fills its parameters', () => {
    for (const prompt of prompts) {
      const text = phrase(prompt, lang, {
        text: 'Route answer',
        landmark: 'Udhna',
        hazard: 'waterlogging',
        depth: 'knee',
        candidates: 'Udhna Station, Udhna Darwaja',
      })
      expect(text.length).toBeGreaterThan(0)
      expect(text).not.toMatch(
        /[{}]|undefined|waterlogging_knee|\bsafe\b|सुरक्षित|સુરક્ષિત/,
      )
    }
  })
  it('delivers the route answer verbatim', () =>
    expect(phrase('answer', lang, { text: 'A route answer.' })).toBe(
      'A route answer.',
    ))
})
