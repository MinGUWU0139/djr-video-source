# 18岁 App（liga.ptkcq.wdbry）视频源

- 版本：2.1.1
- 架构：Flutter（libapp.so）/ 加固壳 libefazq.so + assets/vmopaor.xez
- API 主域：`https://eigts.rlkfus.cn`
- 前缀：`/api/app`

## 响应解密

业务响应形如 `{"code":200,"data":"<base64>","hash":true,"msg":"...","time":"...","tip":""}`。

`hash:true` 时 `data` 解密流程（见 `18sui/a18_crypto.js`）：

1. Base64 解码为字节串
2. 前 12 字节参与 KDF
3. KDF：`sha256` 三次，固定种子 `65dc07d1b7915c6b2937432b091837a7`
   - `L = seed(32B) + input(12B)`；`half = L.length ~/ 2`
   - `H1 = sha256(L)`；`D1 = H1[8:24]`
   - `H2 = sha256(D1 + L[0:half])`
   - `H3 = sha256(L[half:] + D1)`
   - `key = H2[0:8] + H3[8:24] + H2[24:32]`（32B）
   - `iv = H3[0:4] + H2[12:20] + H3[28:32]`（16B）
4. 剩余字节 AES-256-CBC 解密 → JSON

## 视频源调用链

1. 访客登录（响应需解密）
```
POST https://eigts.rlkfus.cn/api/app/mine/login
Content-Type: application/json
{"devId":"testdevice123"}
```
解密后取 `token`（不是 `webToken`）。

2. 后续请求头（raw token，不要 Bearer）
```
Authorization: <token>
```

3. 视频列表
```
GET /api/app/vid/home/new/list?pageNumber=1&pageSize=10&sortType=0
Authorization: <token>
```

4. 视频详情（拿签名 `sourceURL`）
```
GET /api/app/vid/info?videoID=<视频ID>
Authorization: <token>
```

5. 真实 m3u8 接口
```
GET https://eigts.rlkfus.cn/api/app/vid/h5/m3u8/<sourceURL>?token=<token>&c=
```
返回 HLS；分片为 AES-128 加密，`#EXT-X-KEY` URI 为 `/api/app/vid/sec`，IV 通常全 0。

6. 分片密钥
```
GET https://eigts.rlkfus.cn/api/app/vid/sec?token=<token>
```
返回 16 字节 AES-128 key；分片用 AES-128-CBC（IV 全 0）解密得到 TS（0x47 同步）。

7. CDN 线路
`GET /api/app/ping/domain`（需 token）解密后 `sourceList` 中 `type=VID` 的 `domain[].url`，当前有：
- `https://rs2sts.pjrwfe.cn`
- `https://sjljsla.lkkwip.cn`

域名可能随时变化，以 `/api/app/ping/domain` 返回为准。

## 脚本

- `18sui/a18_crypto.js` — 响应解密与 KDF
- `18sui/a18_source.js` — 登录、视频列表、详情、m3u8 地址构造

用法：
```sh
node 18sui/a18_source.js list 10 0
node 18sui/a18_source.js get <videoID>
```
