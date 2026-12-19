#!/usr/bin/env node
// JMComic3 API 客户端：自动获取最新线路 + 请求签名 + AES-256-ECB 响应解密
// 用法: node jm3_api.js '/search?search_query=xxx&page=1'
const https = require('https');
const crypto = require('crypto');
const { getHosts } = require('./jm3_hosts.js');

const md5 = s => crypto.createHash('md5').update(s).digest('hex');
const TOKEN = '185Hcomic3PAPP7R';
const VERSION = '2.1.7';
let hostCache = null;

async function pickHosts() {
  if (!hostCache) hostCache = (await getHosts()).hosts;
  return hostCache;
}

function request(host, path, T) {
  return new Promise((resolve, reject) => {
    const token = md5(String(T) + TOKEN);
    const sep = path.includes('?') ? '&' : '?';
    const full = path + sep + 'lang=TW';
    const rq = https.request({
      hostname: host,
      path: full,
      method: 'GET',
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 11)',
        Tokenparam: `${T},${VERSION}`,
        Token: token,
        Accept: 'application/json',
      },
    }, r => {
      const ch = [];
      r.on('data', d => ch.push(d));
      r.on('end', () => {
        const body = Buffer.concat(ch);
        let j;
        try { j = JSON.parse(body.toString('utf8')); } catch (e) {
          return reject(new Error(`bad json (${r.statusCode}): ${body.slice(0, 120)}`));
        }
        resolve(j);
      });
    });
    rq.on('timeout', () => rq.destroy(new Error('timeout')));
    rq.on('error', reject);
    rq.end();
  });
}

function decryptResp(j, T) {
  if (!j.data) return j;
  for (const cand of [TOKEN, '18comicAPPContent']) {
    for (const tstr of [String(T), '']) {
      try {
        const key = Buffer.from(md5(tstr + cand), 'utf8');
        const d = crypto.createDecipheriv('aes-256-ecb', key, null);
        const out = Buffer.concat([d.update(Buffer.from(j.data, 'base64')), d.final()]).toString('utf8');
        j.data = JSON.parse(out);
        return j;
      } catch (e) {}
    }
  }
  return j;
}

async function api(path, host) {
  const hosts = host ? [host] : await pickHosts();
  let lastErr;
  for (const h of hosts) {
    try {
      const T = Math.floor(Date.now() / 1000);
      const j = await request(h, path, T);
      if (j.code !== 200) return j;
      return decryptResp(j, T);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('all hosts failed');
}

module.exports = { api, decryptResp };

if (require.main === module) {
  const path = process.argv[2];
  const host = process.argv[3];
  if (!path) { console.error('usage: node jm3_api.js <path-with-query> [host]'); process.exit(1); }
  api(path, host).then(j => console.log(JSON.stringify(j))).catch(e => { console.error('ERR', e.message); process.exit(1); });
}
