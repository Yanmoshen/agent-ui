// Writes dist/theme.css: the agent-ui tokens and utilities for Tailwind v4 users.
// It also tells Tailwind to scan the compiled components so their classes get generated.
import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/styles/theme.css', import.meta.url), 'utf8');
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
