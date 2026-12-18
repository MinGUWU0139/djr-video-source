const fs=require('fs'),crypto=require('crypto');
const inFile=process.argv[2]||'classes3.dex'; const outJar=process.argv[3]||'djr_patch.jar'; const outDex=outJar.replace(/\.jar$/,'.dex');
let b=fs.readFileSync(inFile);
const u32=o=>b.readUInt32LE(o),u16=o=>b.readUInt16LE(o);
const sc=u32(56),so=u32(60),tc=u32(64),to=u32(68),pc=u32(72),po=u32(76),fc=u32(80),fo=u32(84),mc=u32(88),mo=u32(92),cc=u32(96),co=u32(100);
function uleb(o){let r=0,s=0;while(1){const c=b[o++];r|=((c&127)<<s)>>>0;if(!(c&128))break;s+=7;}return [r,o];}
const strs=[];for(let i=0;i<sc;i++){let o=u32(so+i*4);let [l,o2]=uleb(o);let e=o2;while(b[e])e++;strs.push(b.slice(o2,e).toString('utf8'));}
const types=[];for(let i=0;i<tc;i++)types.push(strs[u32(to+i*4)]);
const protos=[];for(let i=0;i<pc;i++){const o=po+i*12;protos.push({ret:types[u32(o+4)],par:u32(o+8)});}
function tlist(off){if(!off)return[];const n=u32(off);let a=[];for(let i=0;i<n;i++)a.push(types[u16(off+4+i*2)]);return a;}
const fields=[];for(let i=0;i<fc;i++){const o=fo+i*8;fields.push({cls:types[u16(o)],type:types[u16(o+2)],name:strs[u32(o+4)]});}
const methods=[];for(let i=0;i<mc;i++){const o=mo+i*8;const pr=protos[u16(o+2)];methods.push({cls:types[u16(o)],name:strs[u32(o+4)],sig:'('+tlist(pr.par).join('')+')'+pr.ret});}
const T=n=>types.indexOf(n);
const fid=(cls,name)=>fields.findIndex(f=>f.cls===cls&&f.name===name);
const mid=(cls,name,sig)=>methods.findIndex(m=>m.cls===cls&&m.name===name&&m.sig===sig);
const mDump=mid('Landroidx/lifecycle/Lifecycling;','lifecycleEventObserver','(Ljava/lang/Object;)Landroidx/lifecycle/LifecycleEventObserver;');
const mKeyMain=mid('Landroidx/constraintlayout/core/motion/parse/KeyParser;','main','([Ljava/lang/String;)V');
const fNP=fid('Lcom/paulkman/nova/core/security/NativeCryptoProvider;','a');
const fOut=fid('Ljava/lang/System;','out');
const mDec=mid('Lcom/paulkman/nova/core/security/NativeCryptoProvider;','aes128CbcDecryptResponse','([B)Ljava/lang/String;');
const mB64=mid('Landroid/util/Base64;','decode','(Ljava/lang/String;I)[B');
const mPrint=mid('Ljava/io/PrintStream;','println','(Ljava/lang/String;)V');
const tStrArr=T('[Ljava/lang/String;');
console.log({mDump,mKeyMain,fNP,fOut,mDec,mB64,mPrint,tStrArr});
if([mDump,mKeyMain,fNP,fOut,mDec,mB64,mPrint,tStrArr].some(x=>x<0))throw new Error('ref missing');
function findCode(clsName,methodIdx){for(let ci=0;ci<cc;ci++){const o=co+ci*32;if(types[u32(o)]!==clsName)continue;const dataOff=u32(o+24);let p=dataOff;let [sf,p1]=uleb(p),[inf,p2]=uleb(p1),[dm,p3]=uleb(p2),[vm,p4]=uleb(p3);p=p4;for(let k=0;k<sf+inf;k++){let x;[x,p]=uleb(p);[x,p]=uleb(p);}for(const [g,n] of [['d',dm],['v',vm]]){let mi=0;for(let k=0;k<n;k++){let d;[d,p]=uleb(p);let a;[a,p]=uleb(p);let c;[c,p]=uleb(p);mi+=d;if(mi===methodIdx)return {codeOff:c,group:g};}}}return null;}
const kp=findCode('Landroidx/constraintlayout/core/motion/parse/KeyParser;',mKeyMain);
const dp=findCode('Landroidx/lifecycle/Lifecycling;',mDump);
console.log('code offsets',kp,dp);
function setHdr(off,regs,ins,outs,insns){b.writeUInt16LE(regs,off);b.writeUInt16LE(ins,off+2);b.writeUInt16LE(outs,off+4);b.writeUInt16LE(0,off+6);b.writeUInt32LE(insns,off+12);}
// KeyParser.main: invoke-static {v0}, Debug.dumpPoc(Object)V ; return; nop;nop
setHdr(kp.codeOff,1,1,1,6);
const kpIns=[0x1071,mDump,0x0000, 0x000e, 0x0000,0x0000];
kpIns.forEach((u,i)=>b.writeUInt16LE(u,kp.codeOff+16+i*2));
// Debug.dumpPoc payload
const pl=[];
const tArr=T('[Ljava/lang/String;');
pl.push(0x041f,tArr);          // check-cast v4, [Ljava/lang/String;
pl.push(0x0112);               // const/4 v1, 0
pl.push(0x0246,0x0104);        // aget-object v2, v4, v1
pl.push(0x0112);               // const/4 v1, 0 (Base64.DEFAULT)
pl.push(0x2071,mB64,0x0012);   // invoke-static {v2,v1}, Base64.decode(String,int)[B
pl.push(0x020c);               // move-result-object v2
pl.push(0x0062,fNP);           // sget-object v0, NativeCryptoProvider.a
pl.push(0x206e,mDec,0x0020);   // invoke-virtual {v0,v2}, aes...([B)String
pl.push(0x000c);               // move-result-object v0
pl.push(0x0162,fOut);          // sget-object v1, System.out
pl.push(0x206e,mPrint,0x0001); // invoke-virtual {v1,v0}, println(String)V
pl.push(0x0012,0x0011);        // const/4 v0,0; return-object v0
const origInsns=u32(dp.codeOff+12); setHdr(dp.codeOff,5,1,3,origInsns);
pl.forEach((u,i)=>b.writeUInt16LE(u,dp.codeOff+16+i*2));
for(let i=pl.length;i<origInsns;i++)b.writeUInt16LE(0,dp.codeOff+16+i*2);
// recompute checksum/sha1
const sha=crypto.createHash('sha1').update(b.slice(0x20)).digest(); sha.copy(b,0xc);
let a=1,d=0;for(let i=0xc;i<b.length;i++){a=(a+b[i])%65521;d=(d+a)%65521;} const ad=(d<<16)|a;b.writeUInt32LE(ad>>>0,0x8);
fs.writeFileSync(outDex,b);
// zip jar
const name=Buffer.from('classes.dex');function crc32(buf){let c=~0;for(let i=0;i<buf.length;i++){c^=buf[i];for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xEDB88320:0);}return (~c)>>>0;}
const crc=crc32(b);const lh=Buffer.alloc(30);lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt32LE(crc,14);lh.writeUInt32LE(b.length,18);lh.writeUInt32LE(b.length,22);lh.writeUInt16LE(name.length,26);
const cd=Buffer.alloc(46);cd.writeUInt32LE(0x02014b50,0);cd.writeUInt16LE(20,4);cd.writeUInt16LE(20,6);cd.writeUInt32LE(crc,16);cd.writeUInt32LE(b.length,20);cd.writeUInt32LE(b.length,24);cd.writeUInt16LE(name.length,28);
const cdOff=30+name.length+b.length;const eocd=Buffer.alloc(22);eocd.writeUInt32LE(0x06054b50,0);eocd.writeUInt16LE(1,8);eocd.writeUInt16LE(1,10);eocd.writeUInt32LE(cd.length+name.length,12);eocd.writeUInt32LE(cdOff,16);
fs.writeFileSync(outJar,Buffer.concat([lh,name,b,cd,name,eocd]));
console.log('patched insns',pl.length,'dex',outDex,'jar',fs.statSync(outJar).size);
