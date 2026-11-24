import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import App from '../src/App'

// Leaflet needs a browser. Its actual markers are exercised in the browser demo.
vi.mock('../src/map/ReportMap', () => ({ ReportMap: () => null }))

it('offers both callers, the call station and seeded reports without credentials', () => {
  const html = renderToStaticMarkup(<App />)
  for (const text of ['Paani Khabar', 'Start call', 'Caller A', 'Caller B', 'Type a reply', 'Udhna Darwaja', '12']) {
    expect(html).toContain(text)
  }
})
