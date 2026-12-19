#!/usr/bin/env node
// 将原生解密后的漫画图片(含 512 字节头 + JPEG)提取 JPEG 并生成单文件 HTML 阅读页
// 用法: node build_comic_html.js <decDir> <out.html> <title> [chapterLabel]
const fs = require('fs');
const [dir, out, title, label] = process.argv.slice(2);
if (!dir || !out || !title) {
  console.error('usage: node build_comic_html.js <decDir> <out.html> <title> [chapterLabel]');
  process.exit(1);
}
const files = fs.readdirSync(dir).filter(f => f.endsWith('.bin')).sort();
const imgs = [];
for (const f of files) {
  const b = fs.readFileSync(dir + '/' + f);
  const soi = b.indexOf(Buffer.from('ffd8ff', 'hex'));
  let eoi = b.lastIndexOf(Buffer.from('ffd9', 'hex'));
  if (soi < 0 || eoi < 0) { console.warn('skip bad image', f); continue; }
  eoi += 2;
  imgs.push(b.slice(soi, eoi));
}
const headerText = `${title}${label ? ' · ' + label : ''} · 共${imgs.length}页`;
const html = `<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>html,body{margin:0;background:#111;color:#ddd;font-family:system-ui,sans-serif}header{position:sticky;top:0;z-index:2;background:#000c;backdrop-filter:blur(4px);padding:8px 12px;font-size:14px}main{max-width:780px;margin:0 auto}img{display:block;width:100%;height:auto}</style></head><body><header>${headerText}</header><main>${imgs.map(b => `<img src="data:image/jpeg;base64,${b.toString('base64')}">`).join('')}</main></body></html>`;
fs.writeFileSync(out, html);
console.log('written', out, html.length, 'pages', imgs.length);
