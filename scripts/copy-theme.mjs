// Writes dist/theme.css: the agent-ui tokens and utilities for Tailwind v4 users.
// It also tells Tailwind to scan the compiled components so their classes get generated.
import { copyFileSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), 'utf8');
// theme.css holds the tokens and utilities; the other files the component CSS.
const src = `${read('theme.css')}
${read('basics.css')}
${read('forms.css')}
${read('feedback.css')}
${read('navigation.css')}
${read('layout.css')}
${read('effects.css')}
${read('effects-entrance.css')}
${read('effects-particles.css')}
${read('effects-story.css')}
${read('effects-transform.css')}
${read('effects-stroke.css')}
${read('effects-pointer.css')}
${read('effects-hover.css')}
${read('effects-follow.css')}
${read('effects-ambient.css')}
${read('charts.css')}
${read('data-display.css')}`;
const header = `/*
 * agent-ui/theme.css — for projects that already use Tailwind CSS v4:
 *
 *   @import 'tailwindcss';
 *   @import 'agent-ui/theme.css';
 */
@source './**/*.js';

`;
writeFileSync(new URL('../dist/theme.css', import.meta.url), header + src);
console.log('wrote dist/theme.css');

// InkText's stroke data ships under the Arphic Public License: its text goes next to the data
copyFileSync(
  new URL('../src/effects/strokes/ARPHICPL.TXT', import.meta.url),
  new URL('../dist/effects/strokes/ARPHICPL.TXT', import.meta.url),
);
console.log('copied dist/effects/strokes/ARPHICPL.TXT');

// The stroke-data chunks are one JSON.parse of a string each: their source maps (about as
// large as the data) map nothing useful, so they are dropped from the package.
const dataDir = new URL('../dist/effects/strokes/data/', import.meta.url);
let maps = 0;
for (const f of readdirSync(dataDir)) {
  const file = new URL(f, dataDir);
  if (f.endsWith('.js.map')) {
    rmSync(file);
    maps++;
  } else if (f.endsWith('.js')) {
    const js = readFileSync(file, 'utf8');
    writeFileSync(file, js.replace(/\n?\/\/# sourceMappingURL=\S+\s*$/, '\n'));
  }
}
console.log(`removed ${maps} stroke-data source maps`);
