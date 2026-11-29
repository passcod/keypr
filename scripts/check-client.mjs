// Parses the client's inline module script so a syntax error fails before it ships.
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

const html = readFileSync('public/index.html', 'utf8');
const m = /<script type="module">([\s\S]*)<\/script>/.exec(html);
if (!m) { console.error('no inline module script found in public/index.html'); process.exit(1); }
const r = spawnSync(process.execPath, ['--check', '--input-type=module', '-'], {input: m[1], encoding: 'utf8'});
if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
console.log('client script parses');
