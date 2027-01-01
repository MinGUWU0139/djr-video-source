# API 文档（djr / 東京熱 Copycat）

## 基本信息

- package: `plmj.plu.qubxn.eaic`
- versionName: `8.99`, versionCode: `1`
- station: `{"id":9,"mode":"Copycat","name":"tokyohot","chinese_name":"東京熱"}`
- API base host 示例：`https://tokyohot-api-d8zs3u.hledou.com`
- 响应默认加密：`Content-Type: application/json+encrypted`，响应头 `encode: 1`，body 为 AES-128-CBC 密文（见 `CRYPTO.md`）

## 通用请求头

| Header | 值 | 说明 |
|---|---|---|
| `User-Agent` | `okhttp/4.12.0` 或 App WebView UA | 普通请求 |
| `SiteId` | `9` | 站点 id（`ga.w1` 枚举 Djr） |
| `SiteAuthority` | `djr.asia` | 站点 authority |
| `cookei`（注意拼写） | `md5(deviceId + "+android")` | `NativeCryptoProvider.generateDeviceCookie(deviceId)` 非空时发送 |
| `Referer` | `https://app.nova-traffic-1688.com` | CDN / 部分接口 Referer ACL 需要 |
| `AuthDog` | `Bearer <access_token>` | 需要登录的接口使用（不是 Authorization） |

## 1. 系统初始化（无需登录）

- `GET /api/v1/system/domain` → 域名配置
  - 字段：`domain_original`（4 条 ori 线路）、`domain_preview`、`domain_picture`、`domain_comic`、`domain_novel`、`domain_adminKey`、`domain_mps_backup`
- `GET /api/v1/system/station` → 站点信息（id=9, mode=Copycat, name=tokyohot）

## 2. 游客设备登录

`POST /api/v1/member/device`

Headers（关键，缺一会返回 `{"error":{"code":400,"message":"Hail Hydra!"}}`）：
- `cookei: md5(deviceId + "+android")`
- `SiteId: 9`
- `SiteAuthority: djr.asia`

Body（字段名为 app 实际序列化名）：
```json
{
  "apkenc": ",,vLBJrUb4OJU9CdNgC2Y8q2eMcqywLc4XxwFgKEOp8pE=",
  "appId": "dlopln.bzilx.nyct.jcm",
  "device": "vivo V2130A",
  "device_id": "<uuid-v4>",
  "device_type": "android",
  "inviteCode": "x0l7",
  "isFirst": 1,
  "osVersion": "11",
  "version": "99.99"
}
```
字段来源：
- `apkenc`：AndroidManifest `<meta-data android:name="apkenc">` 值
- `appId`：`ga/q.c` 常量 `dlopln.bzilx.nyct.jcm`
- `inviteCode`：AndroidManifest `agent_invite_code` = `x0l7`（可为空再试）
- `version`：由 versionName `8.99` 计算：`parseInt(8.99 按 "." 分割最后一段) + "." + 同值` = `99.99`
- `device`：`Build.BRAND + " " + Build.MODEL`
- `osVersion`：`Build.VERSION.RELEASE`

Response（解密后）：`access_token`（JWT）、`token_type: Bearer`、`expires_at`、`invite_code` 等。

JWT payload 含 `user_id`、`site`、`role`、`version`、`source`、`ip`、`show_id` 等。

## 3. 视频查询

`GET /api/v1/video`（Header `AuthDog: Bearer <access_token>`）

Query 参数（节选）：`current`, `pageSize`, `id`, `detail`, `actor_ids`, `category_ids`, `payment_type`, `producer_ids`, `region_ids`, `tag_ids`, `title`, `video_code`, `sortby`, `only_count`, `watch_history`, `buy_history`, `favorite_history`, `like_history`, `recommend`, `on_shelf_at_begin`, `is_specify_video_code`, `special_search`, `hot_days` 等。

示例：
```
GET /api/v1/video?current=1&pageSize=5&detail=1&video_code=MUDR-390-UNCENSORED-LEAK
```

响应关键字段：
- `id`（如 `381005415871287296`）
- `title`, `video_code`, `video_length`, `payment_type`, `buy_video`, `show_payment`, `view_count`
- `highres_url`: `/h264_output/<id>/playlist.m3u8`
- `h265_url`: `h265_output_prod/<id>/playlist.m3u8`
- `h265_key`: Base64 的 16 字节 AES-128 密钥（用于 H265 播放列表分片解密）
- `coverphoto_h`, `preview_url`, `producer_*`, `actor_ids`, `tag_ids` 等

## 3.1 标签系统（Tag）

djr 原版的标签系统独立于分类/地区/演员，走 `/api/v1/video/tag` 列表接口，再用 `tag_ids` 过滤内容。

### 标签列表

`GET /api/v1/video/tag`（Header `AuthDog: Bearer <access_token>`）

Query 参数（均来自 DEX 中 Retrofit 注解）：

| 参数 | 说明 |
|---|---|
| `current` | 页码，默认 1 |
| `pageSize` | 每页数量 |
| `id` | 标签 id |
| `level` | 标签层级；原版 UI 中有 `FirstLevelTag` / `SecondLevelTags` 的一级/二级结构 |
| `parent_id` / `parentName` | 按父标签筛选子标签 |
| `promote` | 推荐/推广标记 |
| `name` | 标签名搜索 |
| `type` | 标签类型 |

解密后的 `Tag` 模型（`com.paulkman.nova.data.json.Tag`）：

- `id`：标签 id（字符串）
- `name`：标签名
- `iconPath`：标签图标路径
- `promote`：推荐/推广标记（整数）

原版还保留 `parentName`、`parentId`、`tagNames` 以及一级标签分组、二级标签推荐（`recommends`）结构；分组本身是客户端 UI 层模型，接口返回的是标签列表。

### 按标签筛选内容

- 视频：`GET /api/v1/video?...&tag_ids=<id>`，`tag_ids` 可与 `actor_ids`、`category_ids`、`producer_ids`、`region_ids` 等一起作为过滤条件
- 短视频：`GET /api/v1/video/short` 同样支持 `tag_ids`
- 漫画：`GET /api/v1/comic` 支持 `tag_ids`；漫画模型返回 `tagIds` 与 `tagNames`
- 小说：`GET /api/v1/novel` 支持 `tag_ids`；小说模型返回 `tagIds` 与 `tagNames`

### 脚本（djr_tags.sh）

```sh
sh djr/djr_tags.sh list [level] [pageSize]       # 标签列表，如 list 1 100
sh djr/djr_tags.sh raw '<query>'                # 自定义标签查询，如 current=1&pageSize=100&level=2&parent_id=xxx
sh djr/djr_tags.sh videos <tag_id> [current] [pageSize]
sh djr/djr_tags.sh rawtag '<query>'             # 自定义视频查询
```

`list` / `raw` 会把解密后的 JSON 写到 `/data/local/tmp/djr_tags.json`，`videos` / `rawtag` 写到 `/data/local/tmp/djr_tag_videos.json`，同时打印标签 `id / name / promote / iconPath` 或视频 `id / video_code / title`。

## 4. 视频 CDN 与解密下载

- `domain_original` 主机（示例）：
  - `https://ori-u786zr.ffdzx.com`
  - `https://ori-mfuk6l.phidxs.com`
  - `https://ori-fccfrx.ytwoqi.com`
  - `https://ori-3zaj93.nbbjhfg.com`
- CDN 必须带 Header：`Referer: https://app.nova-traffic-1688.com`（否则返回 403 `denied by Referer ACL`）
- H264 播放列表：`/h264_output/<id>/playlist.m3u8`，`#EXT-X-KEY` URI 为 `key://<video_code>_<rand>.key`（需客户端特殊处理）
- H265 播放列表：`/h265_output_prod/<id>/playlist.m3u8`
  - `#EXT-X-MAP:URI="init.mp4"`
  - `#EXT-X-KEY:METHOD=AES-128,URI="hls.key",IV=0x...`（key 不在文件里，直接使用详情接口的 `h265_key` Base64 解码）
  - 分片 `segment_000.m4s ... segment_1435.m4s`
- 解密：AES-128-CBC，key=`base64_decode(h265_key)`，IV=播放列表中的 `IV`，PKCS 填充关闭（`setAutoPadding(false)`）
- 合并：`init.mp4` + 所有解密后的 `.m4s` 顺序拼接即 fMP4（可直接播放）
- 下载脚本：`node tools/download_video.js <host> <base_path> <h265_key_b64> <out.mp4> [max_segments]`

示例：
```
node tools/download_video.js ori-u786zr.ffdzx.com /h265_output_prod/381005415871287296/ "e/VtXuDdQDImx6O5OutyrQ==" out.mp4 10
```
最后参数 10 = 只下前 10 片（约 60 秒）；不传则下完整视频。

## 5. 其它接口

详见 `docs/endpoints.txt`（由 DEX 注解解析得到），包括：
- `api/v1/video/region`, `api/v1/video/actor`, `api/v1/video/tag`, `api/v1/video/producer`, `api/v1/video/share/{videoId}?resource=`, `api/v1/video/short`, `api/v1/video/short/waterfall`
- `api/v1/member_video/like`, `api/v1/member_video/favorite`, `api/v1/member_video/buy_video`, `/api/v1/member_video/watch_video`
- 漫画/小说接口若干

## 备注

- 需要登录的接口统一用 `AuthDog: Bearer <token>`。
- `member/device` 的三个自定义 Header 名称即 `cookei`、`SiteId`、`SiteAuthority`（源码注解原文如此，`cookei` 为拼写错误）。
- 直接请求未带正确 Header 时，服务端返回 `{"error":{"code":400,"message":"Hail Hydra!"}}`。

## 6. 时长/进度条修复（重要）

HLS 的 `init.mp4` 中 `mvhd/tkhd/mdhd` 时长字段通常是 `0`；用 `mux.js` 把 TS 转成 fMP4 时则可能写成 `0xFFFFFFFF`。直接拼接后播放器通常读不出进度条/总时长。

- `tools/download_video.js` 已自动统计 m3u8 的 `#EXTINF` 总和并回写 `mvhd/tkhd/mdhd`（tkhd 用 movie timescale，mdhd 用各自 media timescale）。
- TS 分片经 mux.js 转封装的情况，用 `tools/fix_mp4_duration.js <file.mp4> <秒数>` 补一次时长。
- 秒数可从接口的 `video_length` 得到（如 `2:31.296`）。

## 7. 浏览器可直接播放的标准 MP4

用 mux.js 得到的 fMP4（moov 带 mvex）兼容性一般；要“点开就能在浏览器里播、能拖进度条”，应输出**非分段标准 MP4（fast-start，moov 在文件开头）**。

注意：HLS 的 AES-128-CBC 分片带 **PKCS#7 填充**，解密时要用 Node 默认的 `autoPadding=true`（不要设 `false`），否则每个 TS 分片尾部会残留填充字节，导致后续分片同步错位。

流程：
1. 解密 TS 分片并去填充 → 拼接为 `.ts`。
2. `npm install mediabunny`
3. `node tools/remux_ts_to_mp4.js in.ts out.mp4`

脚本使用 `Mp4OutputFormat({ fastStart: 'in-memory' })` 并 `Conversion` 直接拷贝 H.264/AAC 码流（不重编码），生成的 MP4 结构为 `ftyp + moov + mdat`，Chrome/系统浏览器直接打开即可播放与拖动进度条。

## 8. 漫画（Comic）

漫画接口使用同样的加密响应与 `AuthDog: Bearer <token>`。

- 漫画列表/搜索：`GET /api/v1/comic?current=1&pageSize=10&detail=1&title=<关键词>`
  - 返回字段：`id`、`title`、`comic_code`、`chapter_count`、`cover_url`、`payment_type` 等（总数约 7 万+）
- 漫画详情：`GET /api/v1/comic?id=<comicId>&detail=1`
- 章节列表：`GET /api/v1/comic/chapter?current=1&pageSize=50&comic_id=<comicId>`
  - 每项含 `id`（章节 id）、`prefix_name`（如“第1話”）、`page_url`（图片路径数组）
- 章节图片密钥：`POST /api/v1/comic/chapter/key/<chapterId>`
  - 响应解密后为 `{"key":"16字符密钥"}`
- 漫画图片 CDN：`domain_comic` 列表，如
  - `https://comic-osx1kl.ynjkwj.com`
  - `https://comic-uu91i8.hwhmpk.com`
  - 请求 `https://<comicHost>/<page_url>`，必须带 `Referer: https://app.nova-traffic-1688.com`，否则 403
  - 响应是加密字节；用 `DecrypterKt.aes128CBCDecrypt(bytes, keyString)` 解密（内部 native `aes128CbcDecrypt`）
  - 解密结果前有 **512 字节头**，后面是标准 JPEG；从第一个 `FF D8 FF` 到最后一个 `FF D9` 截取即可得到图片

对应工具：
- `tools/patch_img_dex.js` 生成带文件解密能力的 jar
- 解密 oracle 调用：`CLASSPATH=/data/local/tmp/djr_img.jar app_process -Djava.library.path=/data/local/tmp/djrlib /system/bin androidx.constraintlayout.core.motion.parse.KeyParser <in.bin> "<key>" <out.bin>`
- `tools/fetch_comic_pages.js` + `tools/build_comic_html.js` 生成单文件 HTML 阅读页

## 9. 自动获取最新 djr 视频线路

`djr/djr_hosts.sh`（adb shell / Shizuku shell 下运行）：

```sh
sh djr_hosts.sh
sh djr_hosts.sh 381005415871287296            # 额外拼出 H264/H265 m3u8 地址
sh djr_hosts.sh https://api.example.com/api/v1/system/domain 381005415871287296
```

原理：`tools/patch_http_dex.js` 生成的 `djr_http.jar` 内嵌了 HTTP GET（java.net.URL）+ 官方 native `aes128CbcDecryptResponse` 解密，直接把 `/api/v1/system/domain` 解密成 JSON 写到 `/data/local/tmp/djr_domain.json`；脚本再从中解析 `name_original` 与 `domain_original`，默认取第 1 条线路拼出：
- `https://<line>/h264_output/<videoId>/playlist.m3u8`
- `https://<line>/h265_output_prod/<videoId>/playlist.m3u8`

## 10. 按番号查询（djr_code.sh）

`djr/djr_code.sh` 在 adb shell / Shizuku shell 下运行：

```sh
sh djr_code.sh MUDR-390-UNCENSORED-LEAK
sh djr_code.sh FSQR-07
```

流程：
1. `POST /api/v1/member/device`，Header：`cookei=md5(deviceId+"+android")`、`SiteId: 9`、`SiteAuthority: djr.asia`，body 为固定 JSON → 解出 `access_token`
2. `GET /api/v1/video?current=1&pageSize=5&detail=1&video_code=<番号>`，Header `AuthDog: Bearer <token>`
3. `GET /api/v1/system/domain` 取 `domain_original` 最新线路
4. 输出番号、ID、标题、H264/H265 m3u8 地址、`h265_key`

所需 jar（都在 /data/local/tmp）：
- `djr_login.jar` — `tools/patch_login_dex.js` 生成（POST 登录 + native 解密）
- `djr_get.jar` — `tools/patch_get_dex.js` 生成（带 AuthDog 头的 GET + native 解密）
- `djr_http.jar` — `tools/patch_http_dex.js` 生成（简单 GET，用于取 domain）

构建示例：
```sh
node tools/patch_login_dex.js classes3.dex djr_login.jar
node tools/patch_get_dex.js classes3.dex djr_get.jar
node tools/patch_http_dex.js classes3.dex djr_http.jar
```
