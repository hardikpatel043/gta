// Turns dist-single/index.html into a page body for the phone preview link
// (the preview host adds its own <html>/<head>/<body> wrapper).
import { readFileSync, writeFileSync } from 'node:fs';

const [, , out] = process.argv;
const html = readFileSync(new URL('../dist-single/index.html', import.meta.url), 'utf8');
const pick = (re) => [...html.matchAll(re)].map((m) => m[0]).join('\n');
const head = pick(/<title>[\s\S]*?<\/title>|<meta name="(?:claude:viewport-fit-sides|description)"[^>]*>|<link rel="(?:preconnect|stylesheet)"[^>]*>/g);
const styles = pick(/<style[^>]*>[\s\S]*?<\/style>/g);
const scripts = pick(/<script[^>]*>[\s\S]*?<\/script>/g);
writeFileSync(out, `${head}\n${styles}\n<div id="root"></div>\n${scripts}\n`);
console.log('wrote', out);
