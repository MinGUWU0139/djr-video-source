#!/usr/bin/env node
// 18岁 App (liga.ptkcq.wdbry) 视频源工具
// 用法:
//   node a18_source.js list [pageSize] [sortType]
//   node a18_source.js get <videoID>
const https=require('https');
const crypto=require('crypto');
const {decryptResp}=require('./a18_crypto.js');
const HOST='eigts.rlkfus.cn';
const UA='Dart/3.5';
function request(method,path,headers={},body=null,raw=false){
  return new Promise((resolve,reject)=>{
    const data=body?Buffer.from(JSON.stringify(body)):null;
    const req=https.request({hostname:HOST,path,method,timeout:15000,headers:{'User-Agent':UA,'Accept':'application/json',...(data?{'Content-Type':'application/json','Content-Length':data.length}:{ }),...headers}},res=>{
      const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>{
        const buf=Buffer.concat(chunks);
        if(raw) return resolve({status:res.statusCode,headers:res.headers,body:buf});
        try{ resolve(decryptResp(JSON.parse(buf.toString()))); }
        catch(e){ resolve({raw:buf.toString().slice(0,300)}); }
      });
    });
    req.on('error',reject); if(data) req.write(data); req.end();
  });
}
async function login(devId='testdevice123'){
  const j=await request('POST','/api/app/mine/login',{}, {devId});
  if(j.code!==200||!j.data||!j.data.token) throw new Error('login failed: '+JSON.stringify(j).slice(0,200));
  return j.data;
}
async function listNew(token,pageNumber=1,pageSize=10,sortType=0){
  const j=await request('GET',`/api/app/vid/home/new/list?pageNumber=${pageNumber}&pageSize=${pageSize}&sortType=${sortType}`,{Authorization:token});
  if(j.code!==200) throw new Error('list failed: '+JSON.stringify(j).slice(0,200));
  return j.data;
}
async function getInfo(token,videoID){
  const j=await request('GET','/api/app/vid/info?videoID='+encodeURIComponent(videoID),{Authorization:token});
  if(j.code!==200) throw new Error('info failed: '+JSON.stringify(j).slice(0,200));
  return j.data;
}
function m3u8ApiUrl(sourceURL,token){ return `/api/app/vid/h5/m3u8/${sourceURL}?token=${encodeURIComponent(token)}&c=`; }
async function fetchM3u8(sourceURL,token){ return request('GET',m3u8ApiUrl(sourceURL,token),{},null,true); }
async function fetchKey(token){ return request('GET','/api/app/vid/sec?token='+encodeURIComponent(token),{},null,true); }
module.exports={login,listNew,getInfo,m3u8ApiUrl,fetchM3u8,fetchKey,request};
if(require.main===module){
  (async()=>{
    const cmd=process.argv[2]||'list';
    const user=await login();
    const tok=user.token;
    if(cmd==='list'){
      const pageSize=Number(process.argv[3]||10), sortType=Number(process.argv[4]||0);
      const data=await listNew(tok,1,pageSize,sortType);
      for(const v of data.videos||[]) console.log(v.id+'\t'+v.title+'\t'+v.sourceURL);
    } else if(cmd==='get'){
      const id=process.argv[3]; if(!id) throw new Error('usage: node a18_source.js get <videoID>');
      const info=await getInfo(tok,id);
      const apiPath=m3u8ApiUrl(info.sourceURL,tok);
      console.log('ID:', info.id);
      console.log('标题:', info.title);
      console.log('sourceURL:', info.sourceURL);
      console.log('M3U8接口:', 'https://'+HOST+apiPath);
      console.log('m3u8(需带token): https://'+HOST+apiPath);
      console.log('Key接口: https://'+HOST+'/api/app/vid/sec?token='+encodeURIComponent(tok));
    } else { console.log('usage: node a18_source.js list [pageSize] [sortType] | get <videoID>'); }
  })().catch(e=>{console.error('ERR',e.message);process.exit(1);});
}
