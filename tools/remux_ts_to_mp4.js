#!/usr/bin/env node
// 将解密后的 MPEG-TS 转封装为浏览器可直接播放的标准 MP4（H.264+AAC, moov 前置 fastStart）
// 依赖：npm install mediabunny
// 用法：node remux_ts_to_mp4.js <input.ts> <output.mp4>
import { Input, Output, Mp4OutputFormat, ALL_FORMATS, FilePathSource, FilePathTarget, Conversion } from 'mediabunny';

const [inFile, outFile] = process.argv.slice(2);
if (!inFile || !outFile) {
  console.error('usage: node remux_ts_to_mp4.js <input.ts> <output.mp4>');
  process.exit(1);
}
const input = new Input({ formats: ALL_FORMATS, source: new FilePathSource(inFile) });
const tracks = await input.getTracks();
for (const t of tracks) {
  console.log('track', t.type, t.codec, t.type === 'video' ? `${t.displayWidth}x${t.displayHeight}` : '');
}
const output = new Output({
  format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
  target: new FilePathTarget(outFile),
});
const conversion = await Conversion.init({ input, output, tracks: 'all' });
console.log('valid', conversion.isValid, 'utilized', conversion.utilizedTracks.length);
if (!conversion.isValid) process.exit(1);
await conversion.execute();
console.log('DONE', outFile);
