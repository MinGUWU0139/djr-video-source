#!/usr/bin/env node
// 自动获取 JMComic3 最新 API 线路：拉取并解密 newsvr 配置
// 用法: node jm3_hosts.js [--json]
const https = require('https');
const crypto = require('crypto');

const NEWSVR_URLS = [
  'https://rup4a04-c02.tos-cn-hongkong.bytepluses.com/newsvr-2025.txt',
  'https://rup4a04-c01.tos-ap-southeast-1.bytepluses.com/newsvr-2025.txt',
  'https://rup4a04-c03.tos-cn-beijing.bytepluses.com.cn/newsvr-2025.txt',
];
const FALLBACK_HOSTS = ['www.cdnutc.club', 'www.cdnutc.cc', 'www.cdngwc.net', 'www.cdngwc.club', 'www.cdnbtd.me'];

function fetchText(url, redirects = 3) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const rq = https.get({
      hostname: u.hostname,
      path: u.pathname + u.search,
      headers: { 'User-Agent': 'okhttp/4.12.0' },
      timeout: 15000,
    }, r => {
      if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location && redirects > 0) {
        r.resume();
        return resolve(fetchText(new URL(r.headers.location, url).toString(), redirects - 1));
      }
      if (r.statusCode !== 200) { r.resume(); return reject(new Error('HTTP ' + r.statusCode)); }
      const ch = [];
      r.on('data', d => ch.push(d));
      r.on('end', () => resolve(Buffer.concat(ch).toString('utf8')));
    });
    rq.on('timeout', () => rq.destroy(new Error('timeout')));
    rq.on('error', reject);
  });
}

// newsvr 配置使用 AES-256-ECB 加密，key = md5("diosfjckwpqpdfjkvnqQjsik") 的 utf8 32 字节
function decryptNews(txt) {
  const key = Buffer.from(crypto.createHash('md5').update('diosfjckwpqpdfjkvnqQjsik').digest('hex'), 'utf8');
  const d = crypto.createDecipheriv('aes-256-ecb', key, null);
  const out = Buffer.concat([d.update(Buffer.from(txt.trim(), 'base64')), d.final()]).toString('utf8');
  return JSON.parse(out);
}

async function getHosts() {
  for (const url of NEWSVR_URLS) {
    try {
      const txt = await fetchText(url);
      const data = decryptNews(txt);
      const hosts = (data.Server || data.Setting || []).filter(Boolean);
      return { source: url, hosts, jm3Server: data.jm3_Server || [], raw: data };
    } catch (e) {
      console.error('[jm3_hosts] failed:', url, e.message);
    }
  }
  return {
    source: 'fallback',
    hosts: FALLBACK_HOSTS,
    jm3Server: FALLBACK_HOSTS.map((h, i) => [h, i < 4 ? `線路${i + 1}` : '線路5']),
    raw: null,
  };
}

module.exports = { getHosts, decryptNews, NEWSVR_URLS };

if (require.main === module) {
  getHosts().then(r => {
    if (process.argv.includes('--json')) {
      console.log(JSON.stringify(r, null, 2));
    } else {
      console.log('source:', r.source);
      console.log('hosts:');
      for (const h of r.hosts) console.log('  ' + h);
      console.log('jm3_Server:', JSON.stringify(r.jm3Server));
    }
  }).catch(e => { console.error('ERR', e.message); process.exit(1); });
}
