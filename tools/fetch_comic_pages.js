#!/usr/bin/env node
// 下载漫画章节页面密文
// 用法: node fetch_comic_pages.js <chapter.json> <outDir> [comicHost]
// chapter.json 为 GET /api/v1/comic/chapter?comic_id=... 解密后的 JSON
const fs = require('fs');
const https = require('https');
const [chapterJson, outDir, hostArg] = process.argv.slice(2);
if (!chapterJson || !outDir) {
  console.error('usage: node fetch_comic_pages.js <chapter.json> <outDir> [comicHost]');
  process.exit(1);
}
const host = hostArg || 'comic-osx1kl.ynjkwj.com';
const j = JSON.parse(fs.readFileSync(chapterJson, 'utf8'));
const pages = j.data[0].page_url;
fs.mkdirSync(outDir, { recursive: true });
const hdr = {
  'User-Agent': 'Dalvik/2.1.0 (Linux; U; Android 11; V2130A Build/RP1A.200720.012)',
  Referer: 'https://app.nova-traffic-1688.com',
};
function get(p) {
  return new Promise((res, rej) => {
    const rq = https.request({ hostname: host, path: '/' + p, headers: hdr, method: 'GET', timeout: 15000 }, r => {
      const ch = [];
      r.on('data', d => ch.push(d));
      r.on('end', () => r.statusCode === 200 ? res(Buffer.concat(ch)) : rej(new Error('HTTP ' + r.statusCode)));
    });
    rq.on('error', rej);
    rq.end();
  });
}
(async () => {
  for (let i = 0; i < pages.length; i++) {
    const b = await get(pages[i]);
    const f = `${outDir}/p${String(i).padStart(2, '0')}.bin`;
    fs.writeFileSync(f, b);
    console.log(f, b.length);
  }
  console.log('pages', pages.length);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
