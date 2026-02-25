const fs = require('fs');
const path = require('path');

const indexPath = path.join(__dirname, '..', 'assets', 'pokemon', 'index.js');
const dir = path.dirname(indexPath);

const content = fs.readFileSync(indexPath, 'utf8');

const re = /require\(\'\.\/([^']+\.png)'\)/g;
const missing = [];
const found = new Set();
let m;
while ((m = re.exec(content)) !== null) {
  const file = m[1];
  found.add(file);
  const p = path.join(dir, file);
  if (!fs.existsSync(p)) missing.push(file);
}

console.log('Total requires found:', found.size);
if (missing.length === 0) {
  console.log('All referenced files exist.');
} else {
  console.log('Missing files (' + missing.length + '):');
  missing.forEach(f => console.log(' -', f));
}

// Also show a few examples around Birdo
console.log('\nExample presence checks:');
['Birdo_front.png','Goombastak_front.png','GoombaStack_front.png','Yoshi_front.png'].forEach(f => {
  const p = path.join(dir, f);
  console.log(f, fs.existsSync(p));
});
