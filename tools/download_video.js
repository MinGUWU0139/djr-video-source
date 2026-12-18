// HLS (H265 fMP4) 下载 + AES-128-CBC 解密合并
// Usage: node download_video.js <host> <basePath> <h265_key_base64> <outFile> [maxSegments]
// Example: node download_video.js ori-u786zr.ffdzx.com /h265_output_prod/381005415871287296/ "e/VtXuDdQDImx6O5OutyrQ==" out.mp4 10
const https = require('https');
const fs = require('fs');
const crypto = require('crypto');
const [host, basePath0, keyB64, outFile, maxArg] = process.argv.slice(2);
if (!host || !basePath0 || !keyB64 || !outFile) {
  console.error('usage: node download_video.js <host> <basePath> <key_b64> <outFile> [maxSegments]');
  process.exit(1);
}
const base = basePath0.endsWith('/') ? basePath0 : basePath0 + '/';
const key = Buffer.from(keyB64, 'base64');
const agent = new https.Agent({ keepAlive: true, maxSockets: 16 });
const headers = {
  Host: host,
  'User-Agent': 'Dalvik/2.1.0 (Linux; U; Android 11; V2130A Build/RP1A.200720.012)',
  Referer: 'https://app.nova-traffic-1688.com'
};
function get(path, retry = 3) {
  return new Promise((resolve, reject) => {
    const rq = https.get({ hostname: host, path, headers, agent }, r => {
      if (r.statusCode !== 200) {
        r.resume();
        if (retry > 0) return setTimeout(() => get(path, retry - 1).then(resolve, reject), 400);
        return reject(new Error('HTTP ' + r.statusCode + ' ' + path));
      }
      const chunks = [];
      r.on('data', d => chunks.push(d));
      r.on('end', () => resolve(Buffer.concat(chunks)));
    });
    rq.on('error', e => {
      if (retry > 0) setTimeout(() => get(path, retry - 1).then(resolve, reject), 400);
      else reject(e);
    });
  });
}

function patchMp4Duration(file, secs) {
  const b = fs.readFileSync(file);
  const limit = Math.min(b.length, 1024 * 1024);
  function find(tag) { const arr = []; let i = 0; while ((i = b.indexOf(tag, i)) >= 0 && i < limit) { arr.push(i); i += 4; } return arr; }
  let movieScale = 1000;
  for (const idx of find("mvhd")) { const p = idx + 4, ver = b[p]; const ts = b.readUInt32BE(p + (ver ? 20 : 12)); const durOff = p + (ver ? 24 : 16); const dur = Math.round(secs * ts); if (ver) b.writeBigUInt64BE(BigInt(dur), durOff); else b.writeUInt32BE(dur, durOff); movieScale = ts; }
  for (const idx of find("tkhd")) { const p = idx + 4, ver = b[p]; const durOff = p + (ver ? 28 : 20); const dur = Math.round(secs * movieScale); if (ver) b.writeBigUInt64BE(BigInt(dur), durOff); else b.writeUInt32BE(dur, durOff); }
  for (const idx of find("mdhd")) { const p = idx + 4, ver = b[p]; const ts = b.readUInt32BE(p + (ver ? 20 : 12)); const durOff = p + (ver ? 24 : 16); const dur = Math.round(secs * ts); if (ver) b.writeBigUInt64BE(BigInt(dur), durOff); else b.writeUInt32BE(dur, durOff); }
  fs.writeFileSync(file, b);
}

function ivFromSeq(seq) {
  const b = Buffer.alloc(16);
  b.writeBigUInt64BE(BigInt(seq), 8);
  return b;
}
(async () => {
  const m3u8 = (await get(base + 'playlist.m3u8')).toString();
  const lines = m3u8.split(/\r?\n/).map(s => s.trim());
  let iv = null, keyUri = null, mapUri = null, seq = 0, totalDuration = 0;
  const segs = [];
  for (const line of lines) {
    if (line.startsWith('#EXT-X-KEY')) {
      const m = line.match(/IV=0x([0-9a-fA-F]+)/);
      if (m) iv = Buffer.from(m[1], 'hex');
      const u = line.match(/URI="([^"]+)"/);
      if (u) keyUri = u[1];
    } else if (line.startsWith('#EXT-X-MAP')) {
      const u = line.match(/URI="([^"]+)"/);
      if (u) mapUri = u[1];
    } else if (line.startsWith('#EXTINF:')) {
      totalDuration += parseFloat(line.slice(8).split(',')[0]) || 0;
    } else if (line.startsWith('#EXT-X-MEDIA-SEQUENCE:')) {
      seq = parseInt(line.split(':')[1], 10) || 0;
    } else if (line.endsWith('.m4s') || line.endsWith('.ts')) {
      segs.push({ uri: line, seq: seq++ });
    }
  }
  if (maxArg) segs.length = Math.min(segs.length, parseInt(maxArg, 10));
  const init = mapUri ? await get(base + mapUri) : Buffer.alloc(0);
  console.log('segments', segs.length, 'keyUri', keyUri, 'iv', iv ? iv.toString('hex') : '(sequence)');
  const out = fs.createWriteStream(outFile);
  out.write(init);
  const results = new Array(segs.length);
  let next = 0, writeIdx = 0, done = 0;
  const CONC = 12;
  async function worker() {
    while (true) {
      const i = next++;
      if (i >= segs.length) return;
      const enc = await get(base + segs[i].uri);
      const useIv = iv || ivFromSeq(segs[i].seq);
      const d = crypto.createDecipheriv('aes-128-cbc', key, useIv);
      d.setAutoPadding(false);
      results[i] = Buffer.concat([d.update(enc), d.final()]);
      done++;
      if (done % 100 === 0) console.log('fetched', done, '/', segs.length);
      if (i === writeIdx) {
        while (writeIdx < segs.length && results[writeIdx]) {
          out.write(results[writeIdx]);
          results[writeIdx] = null;
          writeIdx++;
        }
      }
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  await new Promise(r => out.end(r));
  if (totalDuration > 0) patchMp4Duration(outFile, totalDuration);
  console.log('DONE', segs.length, 'segments', fs.statSync(outFile).size, 'bytes', 'duration', totalDuration);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
