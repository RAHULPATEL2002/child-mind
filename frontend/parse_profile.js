const fs = require('fs');
const parser = require('@babel/parser');
const code = fs.readFileSync('src/pages/ProfilePage.js','utf8');

// Quick naive tag stack to find unclosed JSX tags
const voidTags = ['input','img','br','hr'];
const tagRegex = /<\/?([A-Za-z0-9\-_:]+)([^>]*)>/g;
let match;
let stack = [];
let line = 1;
const lines = code.split('\n');
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  while ((match = tagRegex.exec(l))) {
    const full = match[0];
    const name = match[1];
    const isClosing = full.startsWith('</');
    const selfClosing = full.endsWith('/>') || voidTags.includes(name.toLowerCase());
    if (!isClosing && !selfClosing) {
      stack.push({name, line: i+1});
    } else if (isClosing) {
      if (stack.length === 0) {
        console.error('Found closing tag without opening:', name, 'at line', i+1);
        process.exit(1);
      }
      const last = stack.pop();
      if (last.name !== name) {
        console.error('Tag mismatch: expected closing for', last.name, 'but found', name, 'at line', i+1);
        console.error('Last unmatched opened tag:', last);
        console.error('Current line content:', l);
        process.exit(1);
      }
    }
  }
}
if (stack.length) {
  console.error('Unclosed tags at end of scan:');
  console.error(stack);
  process.exit(1);
}

// Fallback: try babel parse to show error
try {
  parser.parse(code, { sourceType: 'module', plugins: ['jsx'] });
  console.log('OK');
} catch (e) {
  console.error('Babel parse error:', e.message);
  console.error(e.loc);
  process.exit(1);
}