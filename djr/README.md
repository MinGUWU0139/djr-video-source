# djr（東京熱）视频源

本目录是 djr App 的视频源获取脚本与说明；完整接口、解密链路分别见 `../docs/API.md`、`../docs/CRYPTO.md`。

## 基本信息

- 应用：djr / 東京熱（`plmj.plu.qubxn.eaic`，versionName 8.99）
- API 主域示例：`https://tokyohot-api-d8zs3u.hledou.com`
- 线路接口：`GET /api/v1/system/domain`，返回 `domain_original`（4 条 ori 线路）、`domain_preview`、`domain_picture`、`domain_comic`、`domain_novel` 等
- 响应加密：`Content-Type: application/json+encrypted`，响应头 `encode: 1`，body 为 AES-128-CBC 密文，需要 native oracle 解密（`tools/decrypt_oracle.sh`）
- 必要请求头：
  - `SiteId: 9`
  - `SiteAuthority: djr.asia`
  - `cookei: md5(deviceId + "+android")`（注意拼写是 cookei）
  - `Referer: https://app.nova-traffic-1688.com`（CDN / 部分接口需要）
  - 登录接口：`AuthDog: Bearer <access_token>`（不是 Authorization）

## 调用链

1. 设备游客登录：
   `POST /api/v1/member/device`，body 包含 `apkenc`、`appId`、`device`、`device_id`、`device_type`、`inviteCode`、`isFirst`、`osVersion`、`version`（完整字段见 `../docs/API.md`），解密响应拿 `access_token`。
2. 按番号查视频：
   `GET /api/v1/video?current=1&pageSize=5&detail=1&video_code=<CODE>`，Header `AuthDog: Bearer <access_token>`。
3. 响应里的源字段：
   - `id` / `video_code` / `title`
   - `highres_url`：`/h264_output/<id>/playlist.m3u8`
   - `h265_url`：`h265_output_prod/<id>/playlist.m3u8`
   - `h265_key`：Base64 的 16 字节 AES-128 key
4. 取最新线路拼接播放地址：
   `GET /api/v1/system/domain` 解密后取 `domain_original[0]`，拼上 `highres_url` 或 `h265_url`，请求时带 `Referer: https://app.nova-traffic-1688.com`。
5. H265/TS 分片用 `h265_key` 做 AES-128-CBC 解密；`tools/download_video.js` 可下载分片并封装 MP4。

## 标签系统（原版 Tag）

djr 原版的标签系统走 `GET /api/v1/video/tag`，再用 `tag_ids` 筛选视频/短视频/漫画/小说。

- 标签列表接口参数：`current`、`pageSize`、`id`、`level`、`promote`、`name`、`parentName`、`parent_id`、`type`
- `Tag` 模型字段：`id`、`name`、`iconPath`、`promote`
- 原版 UI 的一级标签 / 二级标签推荐对应 `level` 与 `parent_id` / `parentName` 分组；接口返回标签列表，分组在客户端完成
- 视频列表 `GET /api/v1/video?tag_ids=<id>`；漫画/小说同样支持 `tag_ids` 并返回 `tagIds`、`tagNames`

用法：

```sh
sh djr/djr_tags.sh list [level] [pageSize]        # 标签列表
sh djr/djr_tags.sh raw '<query>'                  # 自定义标签查询
sh djr/djr_tags.sh videos <tag_id> [current] [pageSize]
sh djr/djr_tags.sh rawtag '<query>'               # 自定义视频查询
```

结果 JSON 保存到 `/data/local/tmp/djr_tags.json` 或 `/data/local/tmp/djr_tag_videos.json`。

## 预构建文件（已随仓库提供）

仓库 `djr/prebuilt/` 内包含：

- `djr_login.jar` — 设备登录 + 解密响应（`tools/patch_login_dex.js` 生成）
- `djr_get.jar` — 带 AuthDog 的 GET + 解密响应（`tools/patch_get_dex.js` 生成）
- `djr_http.jar` — 请求 domain 接口 + 解密（`tools/patch_http_dex.js` 生成）
- `djr_patch.jar` — 通用响应解密 oracle（`tools/patch_dex.js` 生成）
- `lib/libnova-security.so`、`lib/libc++_shared.so` — APK arm64-v8a 原库
- `SHA256SUMS.txt` — 校验和

安装到 adb/Shizuku shell 可访问目录：

```sh
sh djr/install.sh
```

安装脚本会把 4 个 jar 复制到 `/data/local/tmp/`，把 2 个 so 复制到 `/data/local/tmp/djrlib/`。
需要从 APK 重新生成时：

```sh
sh djr/build_prebuilt.sh <classes3.dex> [libnova-security.so] [libc++_shared.so]
```

## 脚本

- `install.sh` — 安装预构建 jar/so 到 `/data/local/tmp`
- `build_prebuilt.sh` — 从 APK 重新生成预构建 jar
- `djr_hosts.sh` — 取最新 djr 视频线路 `domain_original`
- `djr_code.sh` — 按番号自动登录、查视频、输出最新线路 m3u8
- `djr_tags.sh` — 原版标签系统：标签列表、层级/父标签查询、按 `tag_ids` 查视频

前置 jar（已提供预构建，或由 `tools/patch_*_dex.js` 生成，需放在 adb shell / Shizuku shell 可访问的 `/data/local/tmp`）：
- `djr_login.jar`（`tools/patch_login_dex.js`）
- `djr_get.jar`（`tools/patch_get_dex.js`）
- `djr_http.jar`（`tools/patch_http_dex.js`）
- `djrlib/libnova-security.so`、`djrlib/libc++_shared.so`（来自 APK）

用法：
```sh
sh djr/install.sh
sh djr/djr_hosts.sh
sh djr/djr_code.sh <video_code>
```
