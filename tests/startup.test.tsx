import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import App from '../src/App';

it('renders without keys or unfinished core modules and discloses unavailable reporting', () => {
  const html = renderToStaticMarkup(<App />);
  expect(html).toContain('Paani Khabar');
  expect(html).toContain('Calling and reporting are not available yet');
  expect(html).toContain('No reports are being collected');
  expect(html).toMatch(/<button disabled="">/);
});
