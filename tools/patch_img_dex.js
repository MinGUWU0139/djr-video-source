const fs=require('fs'),crypto=require('crypto');
const inFile=process.argv[2]||'classes3.dex'; const outJar=process.argv[3]||'djr_img.jar'; const outDex=outJar.replace(/\.jar$/,'.dex');
let b=fs.readFileSync(inFile);
const u32=o=>b.readUInt32LE(o),u16=o=>b.readUInt16LE(o);
const sc=u32(56),so=u32(60),tc=u32(64),to=u32(68),pc=u32(72),po=u32(76),fc=u32(80),fo=u32(84),mc=u32(88),mo=u32(92),cc=u32(96),co=u32(100);
function uleb(o){let r=0,s=0;while(1){const c=b[o++];r|=((c&127)<<s)>>>0;if(!(c&128))break;s+=7;}return [r,o];}
const strs=[];for(let i=0;i<sc;i++){let o=u32(so+i*4);let [l,o2]=uleb(o);let e=o2;while(b[e])e++;strs.push(b.slice(o2,e).toString('utf8'));}
const types=[];for(let i=0;i<tc;i++)types.push(strs[u32(to+i*4)]);
const protos=[];for(let i=0;i<pc;i++){const o=po+i*12;protos.push({ret:types[u32(o+4)],par:u32(o+8)});}
function tlist(off){if(!off)return[];const n=u32(off);let a=[];for(let i=0;i<n;i++)a.push(types[u16(off+4+i*2)]);return a;}
const methods=[];for(let i=0;i<mc;i++){const o=mo+i*8;const pr=protos[u16(o+2)];methods.push({cls:types[u16(o)],name:strs[u32(o+4)],sig:'('+tlist(pr.par).join('')+')'+pr.ret});}
const T=n=>types.indexOf(n);
const mid=(cls,name,sig)=>{const i=methods.findIndex(m=>m.cls===cls&&m.name===name&&m.sig===sig);if(i<0)throw new Error('missing '+cls+name+sig);return i;};
const tStrArr=T('[Ljava/lang/String;'), tFile=T('Ljava/io/File;'), tFIS=T('Ljava/io/FileInputStream;'), tFOS=T('Ljava/io/FileOutputStream;'), tByteArr=T('[B');
const mDump=mid('Landroidx/lifecycle/Lifecycling;','lifecycleEventObserver','(Ljava/lang/Object;)Landroidx/lifecycle/LifecycleEventObserver;');
const mKeyMain=mid('Landroidx/constraintlayout/core/motion/parse/KeyParser;','main','([Ljava/lang/String;)V');
const mFileInit=mid('Ljava/io/File;','<init>','(Ljava/lang/String;)V');
const mFileLen=mid('Ljava/io/File;','length','()J');
const mFisInit=mid('Ljava/io/FileInputStream;','<init>','(Ljava/io/File;)V');
const mFisRead=mid('Ljava/io/FileInputStream;','read','([BII)I');
const mFisClose=mid('Ljava/io/FileInputStream;','close','()V');
const mFosInit=mid('Ljava/io/FileOutputStream;','<init>','(Ljava/io/File;)V');
const mFosWrite=mid('Ljava/io/FileOutputStream;','write','([B)V');
const mFosClose=mid('Ljava/io/FileOutputStream;','close','()V');
const mDec=mid('Lcom/paulkman/nova/data/DecrypterKt;','aes128CBCDecrypt','([BLjava/lang/String;)[B');
function findCode(clsName,methodIdx){for(let ci=0;ci<cc;ci++){const o=co+ci*32;if(types[u32(o)]!==clsName)continue;const dataOff=u32(o+24);let p=dataOff;let [sf,p1]=uleb(p),[inf,p2]=uleb(p1),[dm,p3]=uleb(p2),[vm,p4]=uleb(p3);p=p4;for(let k=0;k<sf+inf;k++){let x;[x,p]=uleb(p);[x,p]=uleb(p);}for(const [g,n] of [['d',dm],['v',vm]]){let mi=0;for(let k=0;k<n;k++){let d;[d,p]=uleb(p);let a;[a,p]=uleb(p);let c;[c,p]=uleb(p);mi+=d;if(mi===methodIdx)return {codeOff:c,group:g};}}}return null;}
const kp=findCode('Landroidx/constraintlayout/core/motion/parse/KeyParser;',mKeyMain);
const dp=findCode('Landroidx/lifecycle/Lifecycling;',mDump);
console.log('code',kp,dp);
function setHdr(off,regs,ins,outs,insns){b.writeUInt16LE(regs,off);b.writeUInt16LE(ins,off+2);b.writeUInt16LE(outs,off+4);b.writeUInt16LE(0,off+6);b.writeUInt32LE(insns,off+12);}
setHdr(kp.codeOff,1,1,1,6);
[0x1071,mDump,0x0000, 0x000e, 0x0000,0x0000].forEach((u,i)=>b.writeUInt16LE(u,kp.codeOff+16+i*2));
// payload
const U=[];const labels={};const jumps=[];
const L=n=>{labels[n]=U.length;};
const c4=(A,k)=>U.push(0x12|(A<<8)|((k&0xf)<<12));
const aget=(A,B,C)=>U.push(0x46|(A<<8), B|(C<<8));
const newInst=(A,t)=>U.push(0x22|(A<<8), t);
const newArr=(A,B,t)=>U.push(0x23|(A<<8)|(B<<12), t);
const inv=(op,cnt,G,C,D,E,F,m)=>U.push(op|(((cnt<<4)|G)<<8), m, ((C||0)&0xf)|((D||0)<<4)|((E||0)<<8)|((F||0)<<12));
const inv1=(op,A,m)=>U.push(op|(0x10<<8), m, A&0xf);
const inv2=(op,A,B,m)=>U.push(op|(0x20<<8), m, (A&0xf)|((B&0xf)<<4));
const inv4=(op,A,B,C,D,m)=>U.push(op|(0x40<<8), m, (A&0xf)|((B&0xf)<<4)|((C&0xf)<<8)|((D&0xf)<<12));
const moveRes=(op,A)=>U.push(op|(A<<8));
const i23=(op,A,B,C)=>U.push(op|(A<<8), B|(C<<8));
const i12=(op,A,B)=>U.push(op|(A<<8)|(B<<12));
const branch=(op,A,label)=>{const pos=U.length;U.push(op|(A<<8),0);jumps.push({pos,unit:U.length-1,label,rel:pos,kind:op});};
const gotoL=label=>{const pos=U.length;U.push(0x28,0);jumps.push({pos,unit:pos,label,rel:pos,kind:0x28});};
// args[0]=inFile, args[1]=key, args[2]=outFile; p0=v11
U.push(0x1f|(11<<8), tStrArr); // check-cast v11, String[]
c4(0,0); aget(1,11,0);
c4(0,1); aget(2,11,0);
c4(0,2); aget(3,11,0);
// File in = new File(args[0])
newInst(4,tFile); inv2(0x70,4,1,mFileInit);
inv1(0x6e,4,mFileLen); moveRes(0x0b,5); i12(0x84,5,5); // length -> v5
newArr(6,5,tByteArr); // byte[] v6
newInst(7,tFIS); inv2(0x70,7,4,mFisInit);
c4(8,0); // total
L('loop');
i23(0x91,9,5,8); // v9 = v5 - v8
branch(0x3d,9,'done');
inv4(0x6e,7,6,8,9,mFisRead); moveRes(0x0a,10);
branch(0x3d,10,'done');
i23(0x90,8,8,10);
gotoL('loop');
L('done');
inv1(0x6e,7,mFisClose);
inv2(0x71,6,2,mDec); moveRes(0x0c,6);
// write output
newInst(4,tFile); inv2(0x70,4,3,mFileInit);
newInst(7,tFOS); inv2(0x70,7,4,mFosInit);
inv2(0x6e,7,6,mFosWrite);
inv1(0x6e,7,mFosClose);
c4(0,0); U.push(0x11); // return-object v0
// resolve
for(const j of jumps){const off=labels[j.label]-j.rel; if(j.kind===0x28){ if(off<-128||off>127)throw new Error('goto range '+off); U[j.unit]=0x28|((off&0xff)<<8);} else {U[j.unit]=off&0xffff;}}
console.log('payload units',U.length);
setHdr(dp.codeOff,12,1,5,125);
U.forEach((u,i)=>b.writeUInt16LE(u,dp.codeOff+16+i*2));
for(let i=U.length;i<125;i++)b.writeUInt16LE(0,dp.codeOff+16+i*2);
// checksum/signature
const sha=crypto.createHash('sha1').update(b.slice(0x20)).digest(); sha.copy(b,0xc);
let a=1,d=0;for(let i=0xc;i<b.length;i++){a=(a+b[i])%65521;d=(d+a)%65521;} b.writeUInt32LE(((d<<16)|a)>>>0,0x8);
fs.writeFileSync(outDex,b);
const name=Buffer.from('classes.dex');function crc32(buf){let c=~0;for(let i=0;i<buf.length;i++){c^=buf[i];for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xEDB88320:0);}return (~c)>>>0;}
const crc=crc32(b);const lh=Buffer.alloc(30);lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt32LE(crc,14);lh.writeUInt32LE(b.length,18);lh.writeUInt32LE(b.length,22);lh.writeUInt16LE(name.length,26);
const cd=Buffer.alloc(46);cd.writeUInt32LE(0x02014b50,0);cd.writeUInt16LE(20,4);cd.writeUInt16LE(20,6);cd.writeUInt32LE(crc,16);cd.writeUInt32LE(b.length,20);cd.writeUInt32LE(b.length,24);cd.writeUInt16LE(name.length,28);
const cdOff=30+name.length+b.length;const eocd=Buffer.alloc(22);eocd.writeUInt32LE(0x06054b50,0);eocd.writeUInt16LE(1,8);eocd.writeUInt16LE(1,10);eocd.writeUInt32LE(cd.length+name.length,12);eocd.writeUInt32LE(cdOff,16);
fs.writeFileSync(outJar,Buffer.concat([lh,name,b,cd,name,eocd]));console.log('jar ready',outJar);
