const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'assets', 'pokemon');
const idx = path.join(dir, 'index.js');
const content = fs.readFileSync(idx, 'utf8');
const re = /require\('\.\/([^']+\.png)'\)/g;
const referenced = new Set();
let m;
while ((m = re.exec(content)) !== null) referenced.add(m[1]);
const files = fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith('.png'));
const unref = files.filter(f => !referenced.has(f));

console.log('Referenced count', referenced.size);
console.log('PNG files in dir', files.length);
console.log('Unreferenced count', unref.length);
if (unref.length > 0) {
  console.log('\nUnreferenced files:');
  unref.forEach(f => console.log(f));
}

module.exports = { referenced, files, unref };
