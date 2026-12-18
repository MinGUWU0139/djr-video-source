#!/usr/bin/env node
// 修正 fMP4 的 mvhd/tkhd/mdhd 时长字段，解决拼接/转封装后进度条读不出时长的问题
// Usage: node fix_mp4_duration.js <file.mp4> <seconds>   (seconds 可为 151.296 或 2:31.296)
const fs = require('fs');
const [file, secArg] = process.argv.slice(2);
if (!file || !secArg) {
  console.error('usage: node fix_mp4_duration.js <file.mp4> <seconds>');
  process.exit(1);
}
function parseSec(s) {
  s = String(s).trim();
  if (s.includes(':')) {
    const p = s.split(':').map(Number);
    return p.length === 2 ? p[0] * 60 + p[1] : p[0] * 3600 + p[1] * 60 + p[2];
  }
  return parseFloat(s);
}
const secs = parseSec(secArg);
const b = fs.readFileSync(file);
const limit = Math.min(b.length, 1024 * 1024);
function find(tag) {
  const arr = [];
  let i = 0;
  while ((i = b.indexOf(tag, i)) >= 0 && i < limit) { arr.push(i); i += 4; }
  return arr;
}
let movieScale = 1000;
for (const idx of find('mvhd')) {
  const p = idx + 4, ver = b[p];
  const tsOff = p + (ver ? 20 : 12);
  const ts = b.readUInt32BE(tsOff);
  const durOff = p + (ver ? 24 : 16);
  const dur = Math.round(secs * ts);
  if (ver) b.writeBigUInt64BE(BigInt(dur), durOff); else b.writeUInt32BE(dur, durOff);
  if (movieScale === 1000 || true) movieScale = ts;
  console.log('mvhd', 'timescale', ts, 'duration', dur);
}
for (const idx of find('tkhd')) {
  const p = idx + 4, ver = b[p];
  const durOff = p + (ver ? 28 : 20);
  const dur = Math.round(secs * movieScale);
  if (ver) b.writeBigUInt64BE(BigInt(dur), durOff); else b.writeUInt32BE(dur, durOff);
  console.log('tkhd', 'duration', dur);
}
for (const idx of find('mdhd')) {
  const p = idx + 4, ver = b[p];
  const ts = b.readUInt32BE(p + (ver ? 20 : 12));
  const durOff = p + (ver ? 24 : 16);
  const dur = Math.round(secs * ts);
  if (ver) b.writeBigUInt64BE(BigInt(dur), durOff); else b.writeUInt32BE(dur, durOff);
  console.log('mdhd', 'timescale', ts, 'duration', dur);
}
fs.writeFileSync(file, b);
console.log('patched', file, 'duration', secs, 's');
