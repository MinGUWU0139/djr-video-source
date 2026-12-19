const fs=require('fs'),crypto=require('crypto');
const inFile=process.argv[2]||'classes3.dex'; const outJar=process.argv[3]||'djr_http2.jar'; const outDex=outJar.replace(/\.jar$/,'.dex');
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
const T=n=>{const i=types.indexOf(n);if(i<0)throw new Error('no type '+n);return i;};
const fid=(cls,name)=>fields.findIndex(f=>f.cls===cls&&f.name===name);
const mid=(cls,name,sig)=>{const i=methods.findIndex(m=>m.cls===cls&&m.name===name&&m.sig===sig);if(i<0)throw new Error('missing '+cls+name+sig);return i;};
const mDump=mid('Landroidx/compose/ui/text/SaversKt;','SpanStyleSaver$lambda$1','(Ljava/lang/Object;)Landroidx/compose/ui/text/SpanStyle;');
const mKeyMain=mid('Landroidx/constraintlayout/core/motion/parse/KeyParser;','main','([Ljava/lang/String;)V');
const fNP=fid('Lcom/paulkman/nova/core/security/NativeCryptoProvider;','a');
const tStrArr=T('[Ljava/lang/String;'), tByteArr=T('[B'), tHttp=T('Ljava/net/HttpURLConnection;');
const mURLInit=mid('Ljava/net/URL;','<init>','(Ljava/lang/String;)V');
const mOpen=mid('Ljava/net/URL;','openConnection','()Ljava/net/URLConnection;');
const mSetMethod=mid('Ljava/net/HttpURLConnection;','setRequestMethod','(Ljava/lang/String;)V');
const mSetProp=mid('Ljava/net/URLConnection;','setRequestProperty','(Ljava/lang/String;Ljava/lang/String;)V');
const mSetDoOut=mid('Ljava/net/URLConnection;','setDoOutput','(Z)V');
const mGetOS=mid('Ljava/net/URLConnection;','getOutputStream','()Ljava/io/OutputStream;');
const mGetIS=mid('Ljava/net/URLConnection;','getInputStream','()Ljava/io/InputStream;');
const mStrLen=mid('Ljava/lang/String;','length','()I');
const mStrBytes=mid('Ljava/lang/String;','getBytes','()[B');
const mOSWrite=mid('Ljava/io/OutputStream;','write','([B)V');
const mOSClose=mid('Ljava/io/OutputStream;','close','()V');
const mISRead=mid('Ljava/io/InputStream;','read','([BII)I');
const mISClose=mid('Ljava/io/InputStream;','close','()V');
const mBAOSInit=mid('Ljava/io/ByteArrayOutputStream;','<init>','()V');
const mBAOSWrite=mid('Ljava/io/ByteArrayOutputStream;','write','([BII)V');
const mBAOSToBytes=mid('Ljava/io/ByteArrayOutputStream;','toByteArray','()[B');
const mDec=mid('Lcom/paulkman/nova/core/security/NativeCryptoProvider;','aes128CbcDecryptResponse','([B)Ljava/lang/String;');
const mFOSInit=mid('Ljava/io/FileOutputStream;','<init>','(Ljava/lang/String;)V');
const mFOSWrite=mid('Ljava/io/FileOutputStream;','write','([B)V');
const mFOSClose=mid('Ljava/io/FileOutputStream;','close','()V');
function findCode(clsName,methodIdx){for(let ci=0;ci<cc;ci++){const o=co+ci*32;if(types[u32(o)]!==clsName)continue;const dataOff=u32(o+24);let p=dataOff;let [sf,p1]=uleb(p),[inf,p2]=uleb(p1),[dm,p3]=uleb(p2),[vm,p4]=uleb(p3);p=p4;for(let k=0;k<sf+inf;k++){let x;[x,p]=uleb(p);[x,p]=uleb(p);}for(const [g,n] of [['d',dm],['v',vm]]){let mi=0;for(let k=0;k<n;k++){let d;[d,p]=uleb(p);let a;[a,p]=uleb(p);let c;[c,p]=uleb(p);mi+=d;if(mi===methodIdx)return {codeOff:c,group:g};}}}return null;}
const kp=findCode('Landroidx/constraintlayout/core/motion/parse/KeyParser;',mKeyMain);
const dp=findCode('Landroidx/compose/ui/text/SaversKt;',mDump);
function setHdr(off,regs,ins,outs,insns){b.writeUInt16LE(regs,off);b.writeUInt16LE(ins,off+2);b.writeUInt16LE(outs,off+4);b.writeUInt16LE(0,off+6);b.writeUInt32LE(insns,off+12);}
setHdr(kp.codeOff,1,1,1,6);
[0x1071,mDump,0x0000, 0x000e, 0x0000,0x0000].forEach((u,i)=>b.writeUInt16LE(u,kp.codeOff+16+i*2));
const U=[];const labels={};const jumps=[];
const L=n=>{labels[n]=U.length;};
const c4=(A,k)=>U.push(0x12|(A<<8)|((k&0xf)<<12));
const c16=(A,k)=>U.push(0x13|(A<<8), k&0xffff);
const aget=(A,B,C)=>U.push(0x46|(A<<8), B|(C<<8));
const newInst=(A,t)=>U.push(0x22|(A<<8), t);
const newArr=(A,B,t)=>U.push(0x23|(A<<8)|(B<<12), t);
const invN=(op,cnt,regs,m)=>U.push(op|(((cnt<<4))<<8), m, regs);
const inv1=(op,A,m)=>invN(op,1,A,m);
const inv2=(op,A,B,m)=>invN(op,2,A|(B<<4),m);
const inv3=(op,A,B,C,m)=>invN(op,3,A|(B<<4)|(C<<8),m);
const inv4=(op,A,B,C,D,m)=>invN(op,4,A|(B<<4)|(C<<8)|(D<<12),m);
const moveRes=(op,A)=>U.push(op|(A<<8));
const branch=(op,A,label)=>{const pos=U.length;U.push(op|(A<<8),0);jumps.push({pos,unit:U.length-1,label,rel:pos,kind:op});};
const gotoL=label=>{const pos=U.length;U.push(0x28,0);jumps.push({pos,unit:pos,label,rel:pos,kind:0x28});};
// args: 0=method,1=url,2=h1n,3=h1v,4=h2n,5=h2v,6=h3n,7=h3v,8=h4n,9=h4v,10=body,11=outPath; p0=v29
U.push(0x1f|(28<<8), tStrArr); // check-cast v28, String[]
for(let i=0;i<12;i++){c16(0,i); aget(1+i,28,0);} // v1..v12 = args[0..11]
newInst(13,T('Ljava/net/URL;')); inv2(0x70,13,2,mURLInit);
inv1(0x6e,13,mOpen); moveRes(0x0c,14); // v14 = URLConnection
U.push(0x1f|(14<<8), tHttp); // check-cast v14, HttpURLConnection
inv2(0x6e,14,1,mSetMethod);
// 4 header pairs: (v3,v4),(v5,v6),(v7,v8),(v9,v10)
const pairs=[[3,4],[5,6],[7,8],[9,10]];
for(const [rn,rv] of pairs){ inv1(0x6e,rn,mStrLen); moveRes(0x0a,15); branch(0x3d,15,'skipH'+rn); inv3(0x6e,14,rn,rv,mSetProp); L('skipH'+rn); }
// body
inv1(0x6e,11,mStrLen); moveRes(0x0a,15); branch(0x3d,15,'noBody');
c4(15,1); inv2(0x6e,14,15,mSetDoOut);
inv1(0x6e,14,mGetOS); moveRes(0x0c,13); // v13=OutputStream (v13 URL no longer needed)
inv1(0x6e,11,mStrBytes); moveRes(0x0c,3); // v3=bytes
inv2(0x6e,13,3,mOSWrite);
inv1(0x6e,13,mOSClose);
L('noBody');
inv1(0x6e,14,mGetIS); moveRes(0x0c,13); // v13=InputStream
newInst(14,T('Ljava/io/ByteArrayOutputStream;')); inv1(0x70,14,mBAOSInit); // v14=BAOS
c16(15,8192); newArr(11,15,tByteArr); // v11=byte[8192]
c4(0,0); // offset v0=0
L('loop');
inv4(0x6e,13,11,0,15,mISRead); moveRes(0x0a,3); // v3=read
branch(0x3d,3,'done');
inv4(0x6e,14,11,0,3,mBAOSWrite);
gotoL('loop');
L('done');
inv1(0x6e,13,mISClose);
inv1(0x6e,14,mBAOSToBytes); moveRes(0x0c,11); // v11=bytes
U.push(0x62|(4<<8), fNP); // sget-object v4, NativeCryptoProvider.a
inv2(0x6e,4,11,mDec); moveRes(0x0c,4); // v4=String
inv1(0x6e,4,mStrBytes); moveRes(0x0c,11); // v11=byte[]
newInst(13,T('Ljava/io/FileOutputStream;')); inv2(0x70,13,12,mFOSInit);
inv2(0x6e,13,11,mFOSWrite);
inv1(0x6e,13,mFOSClose);
c4(0,0); U.push(0x11);
for(const j of jumps){const off=labels[j.label]-j.rel; if(j.kind===0x28){if(off<-128||off>127)throw new Error('goto range '+off); U[j.unit]=0x28|((off&0xff)<<8);} else U[j.unit]=off&0xffff;}
console.log('payload units',U.length);
const origInsns=u32(dp.codeOff+12); if(U.length>origInsns) throw new Error('payload too large '+U.length+' > '+origInsns);
setHdr(dp.codeOff,29,1,5,origInsns);
U.forEach((u,i)=>b.writeUInt16LE(u,dp.codeOff+16+i*2));
for(let i=U.length;i<origInsns;i++)b.writeUInt16LE(0,dp.codeOff+16+i*2);
const sha=crypto.createHash('sha1').update(b.slice(0x20)).digest(); sha.copy(b,0xc);
let a=1,d=0;for(let i=0xc;i<b.length;i++){a=(a+b[i])%65521;d=(d+a)%65521;} b.writeUInt32LE(((d<<16)|a)>>>0,0x8);
fs.writeFileSync(outDex,b);
const name=Buffer.from('classes.dex');function crc32(buf){let c=~0;for(let i=0;i<buf.length;i++){c^=buf[i];for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xEDB88320:0);}return (~c)>>>0;}
const crc=crc32(b);const lh=Buffer.alloc(30);lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt32LE(crc,14);lh.writeUInt32LE(b.length,18);lh.writeUInt32LE(b.length,22);lh.writeUInt16LE(name.length,26);
const cd=Buffer.alloc(46);cd.writeUInt32LE(0x02014b50,0);cd.writeUInt16LE(20,4);cd.writeUInt16LE(20,6);cd.writeUInt32LE(crc,16);cd.writeUInt32LE(b.length,20);cd.writeUInt32LE(b.length,24);cd.writeUInt16LE(name.length,28);
const cdOff=30+name.length+b.length;const eocd=Buffer.alloc(22);eocd.writeUInt32LE(0x06054b50,0);eocd.writeUInt16LE(1,8);eocd.writeUInt16LE(1,10);eocd.writeUInt32LE(cd.length+name.length,12);eocd.writeUInt32LE(cdOff,16);
fs.writeFileSync(outJar,Buffer.concat([lh,name,b,cd,name,eocd]));console.log('jar ready',outJar);
