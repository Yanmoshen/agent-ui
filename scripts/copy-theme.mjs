// Writes dist/theme.css: the agent-ui tokens and utilities for Tailwind v4 users.
// It also tells Tailwind to scan the compiled components so their classes get generated.
import { readFileSync, writeFileSync } from 'node:fs';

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
${read('effects-particles.css')}`;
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
