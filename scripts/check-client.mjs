// Parses the client's inline script so a syntax error fails before it ships.
import {readFileSync} from 'node:fs';

const html = readFileSync('public/index.html', 'utf8');
const m = /<script>([\s\S]*)<\/script>/.exec(html);
if (!m) { console.error('no inline script found in public/index.html'); process.exit(1); }
new Function(m[1]);
console.log('client script parses');
