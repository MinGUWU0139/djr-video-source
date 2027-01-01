

## djr 视频源（快速入口）

- 总说明：`djr/README.md`
- 接口与视频源字段：`docs/API.md`
- 响应解密 / native oracle：`docs/CRYPTO.md`
- 按番号取 m3u8：`djr/djr_code.sh`
- 标签系统（原版 `/api/v1/video/tag`）：`djr/djr_tags.sh`
- 最新线路：`djr/djr_hosts.sh`
- 下载/解密/转 MP4：`tools/download_video.js`、`tools/remux_ts_to_mp4.js`
- 预构建 jar/so（已随仓库提供）：`djr/prebuilt/`，先执行 `sh djr/install.sh` 安装到 `/data/local/tmp`

目录中原本的 `djr/`、`docs/`、`tools/` 均为 djr 视频源资料；`18sui/` 是后来新增的另一个 App。

# djr (東京熱 / TOKYO-HOT) API 逆向资料

本仓库记录 `plmj.plu.qubxn.eaic`（应用名 djr / 東京熱）客户端 API、响应解密方式与视频源获取流程，供学习与自有设备调试使用。

## 目录

- `docs/API.md` — 接口、请求头、设备注册、视频详情与 CDN 播放源
- `docs/CRYPTO.md` — 加密响应解密链路、NativeCryptoProvider 与无 root 解密 oracle 搭建
- `docs/endpoints.txt` — 从 DEX 注解还原的 Retrofit 端点（部分）
- `tools/patch_dex.js` — 修改 APK 中 classes3.dex，生成可调用官方 native 解密函数的 jar
- `tools/decrypt_oracle.sh` — 在 Android 上用 app_process 执行解密 oracle
- `tools/download_video.js` — 下载并 AES-128-CBC 解密 H265 HLS 视频，并自动修正 MP4 时长
- `tools/fix_mp4_duration.js` — 修正 fMP4 的 mvhd/tkhd/mdhd 时长（进度条读不出时使用）
- `tools/remux_ts_to_mp4.js` — 用 mediabunny 把解密后的 TS 转成标准 fast-start MP4（浏览器可直接播放）
- `tools/patch_img_dex.js` — 生成带 `aes128CBCDecrypt` 文件解密能力的补丁 jar（漫画图片解密）
- `tools/fetch_comic_pages.js` — 按章节 JSON 下载漫画加密图片
- `tools/build_comic_html.js` — 解密后的图片转成单文件 HTML 漫画阅读页
- `tools/patch_http_dex.js` — 生成能直接请求并 native 解密 djr domain 接口的 jar
- `djr/djr_hosts.sh` — 在 adb/Shizuku shell 中自动获取 djr 最新视频线路并拼出 m3u8 地址
- `tools/patch_login_dex.js` — 生成 POST 登录解密 jar（djr_login.jar）
- `tools/patch_get_dex.js` — 生成带 AuthDog 头的 GET 解密 jar（djr_get.jar）
- `tools/retro_annotations.js` — 解析 DEX 中 Retrofit 路径/参数注解

## JMComic3 漫画源

- `jmcomic3/jm3_hosts.js` — 自动获取 JMComic3 最新 API 线路（解密 newsvr）
- `jmcomic3/jm3_api.js` — 自动选线路 + 请求签名 + 响应解密
- `docs/JMCOMIC3.md` — JMComic3 接口与解密说明

## 快速流程

1. 从 APK 取 `classes3.dex` 与 `lib/arm64-v8a/{libnova-security.so,libc++_shared.so}`。
2. `node tools/patch_dex.js classes3.dex djr_patch.jar`
3. 把 `djr_patch.jar`、`libnova-security.so`、`libc++_shared.so` 放到 `/data/local/tmp` 对应位置。
4. 任意加密响应 body 做 Base64 后：
   `sh tools/decrypt_oracle.sh <BASE64>` 输出明文 JSON（需 adb shell/Shizuku shell 权限）。
5. 参考 `docs/API.md` 注册设备拿 token，再请求视频接口与 CDN。

> 不包含账号 token、APK 或视频文件；`djr/prebuilt/` 内包含从 APK 生成的补丁 JAR 和两个 native 库，用于直接运行脚本。

## 18岁 App 视频源

- `18sui/a18_crypto.js` — 响应解密/KDF
- `18sui/a18_source.js` — 登录/视频列表/详情/m3u8 地址
- `docs/18SUI.md` — 18岁 App 接口与视频源说明
