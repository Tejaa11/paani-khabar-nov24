import { describe, expect, it } from 'vitest'
import { parseTranscript } from '../src/core'
import { examples } from '../src/ui/examples'

describe.each(['en', 'gu', 'hi'] as const)('call station prompts in %s', (lang) => {
  it('reads back the prompted report using the local parser', () => {
    expect(parseTranscript(examples[lang].report, lang)).toMatchObject({
      intent: 'report', landmark: 'Udhna Station', hazard: 'waterlogging', depth: 'knee',
    })
  })
  it('resolves both endpoints of the prompted route', () => {
    expect(parseTranscript(examples[lang].ask, lang)).toMatchObject({
      intent: 'ask', landmark: 'Udhna Station', destination: 'Surat Railway Station',
    })
  })
})
