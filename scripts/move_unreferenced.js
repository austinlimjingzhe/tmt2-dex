const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'assets', 'pokemon');
const idx = path.join(dir, 'index.js');
if (!fs.existsSync(idx)) {
  console.error('index.js not found at', idx);
  process.exit(1);
}

const content = fs.readFileSync(idx, 'utf8');
const re = /require\('\.\/([^']+\.png)'\)/g;
const referenced = new Set();
let m;
while ((m = re.exec(content)) !== null) referenced.add(m[1]);

const files = fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith('.png'));
const unref = files.filter(f => !referenced.has(f));

if (unref.length === 0) {
  console.log('No unreferenced PNGs found. Nothing to move.');
  process.exit(0);
}

const backupDir = path.join(dir, '_unreferenced_backup');
fs.mkdirSync(backupDir, { recursive: true });

console.log('Moving', unref.length, 'files to', backupDir);
unref.forEach(f => {
  const src = path.join(dir, f);
  const dest = path.join(backupDir, f);
  try {
    fs.renameSync(src, dest);
    console.log('Moved', f);
  } catch (err) {
    console.error('Failed to move', f, err.message);
  }
});

console.log('Done.');
