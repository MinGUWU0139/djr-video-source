const crypto=require('crypto');
const SEED=Buffer.from('65dc07d1b7915c6b2937432b091837a7');
const sha=x=>crypto.createHash('sha256').update(x).digest();
function deriveKeyAndIv(input12){
  const L=Buffer.concat([SEED,input12]);const half=Math.floor(L.length/2);
  const H1=sha(L);const D1=H1.subarray(8,24);
  const H2=sha(Buffer.concat([D1,L.subarray(0,half)]));
  const H3=sha(Buffer.concat([L.subarray(half),D1]));
  const key=Buffer.concat([H2.subarray(0,8),H3.subarray(8,24),H2.subarray(24,32)]);
  const iv=Buffer.concat([H3.subarray(0,4),H2.subarray(12,20),H3.subarray(28,32)]);
  return {key,iv};
}
function decryptData(b64){
  const buf=Buffer.from(b64,'base64');
  if(buf.length<12||((buf.length-12)%16)!==0) throw new Error('bad ciphertext length '+buf.length);
  const {key,iv}=deriveKeyAndIv(buf.subarray(0,12));
  const d=crypto.createDecipheriv('aes-256-cbc',key,iv);
  const out=Buffer.concat([d.update(buf.subarray(12)),d.final()]);
  return JSON.parse(out.toString('utf8'));
}
function decryptResp(j){ if(j&&j.hash&&typeof j.data==='string'){ try{j.data=decryptData(j.data);}catch(e){j.decrypt_error=e.message;} } return j; }
module.exports={deriveKeyAndIv,decryptData,decryptResp};
