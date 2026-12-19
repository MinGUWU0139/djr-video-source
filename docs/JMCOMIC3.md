# JMComic3（com.a7m3p9xv.t6qk2z8.app）漫画源

- 版本：2.1.7
- 结构：Cordova + React（assets/public，含 source map）
- API 域名动态获取：拉取 newsvr 文本并 AES-256-ECB 解密

## 获取最新线路

```sh
node jmcomic3/jm3_hosts.js
# 或输出 JSON
node jmcomic3/jm3_hosts.js --json
```

newsvr 地址（按顺序尝试）：
- https://rup4a04-c02.tos-cn-hongkong.bytepluses.com/newsvr-2025.txt
- https://rup4a04-c01.tos-ap-southeast-1.bytepluses.com/newsvr-2025.txt
- https://rup4a04-c03.tos-cn-beijing.bytepluses.com.cn/newsvr-2025.txt

解密：AES-256-ECB，key = UTF8(md5("diosfjckwpqpdfjkvnqQjsik"))，密文为 base64。

当前返回的 `Server`：
- www.cdnutc.club
- www.cdnutc.cc
- www.cdngwc.net
- www.cdngwc.club
- 備用線路5 www.cdnbtd.me

## 请求签名 / 响应解密

- 常量 token：`185Hcomic3PAPP7R`
- 取当前秒级时间戳 T
- Header：
  - `Tokenparam: ${T},2.1.7`
  - `Token: md5(String(T) + "185Hcomic3PAPP7R")`
  - 登录后加 `Authorization: Bearer <jwt>`
- GET 自动追加 `lang=TW`
- 响应：`{"code":200,"data":"<base64>"}`
  - 解密：AES-256-ECB，key = UTF8(md5(`${T}185Hcomic3PAPP7R`))，PKCS7
  - 广告接口备用 content：`18comicAPPContent`

## 常用接口（前缀 https://<线路>/）

- `/search?search_query=关键词&page=1`
- `/album?id=<id>` 详情（含 series）
- `/chapter?id=<id>` 章节列表
- `/comic_read?id=<id>` 阅读内容（images[].image 完整 URL、scramble_id、total_page）
- `/latest`、`/promote`、`/categories` 等，完整见 DEX/web source `api/apiPaths.ts`

## 客户端

```sh
node jmcomic3/jm3_api.js '/search?search_query=夜想&page=1'
node jmcomic3/jm3_api.js '/comic_read?id=1472615'
```

## 图片还原（scramble）

图片会纵向切分后重排，参考原网页 `utils/Function.js` 的 `get_num(aid, page)`：

- `num` 由 `md5(aid + page)` 最后一位映射（0→2, 1→4, … 9→20；aid 在 268850~421925 时先 `%10`，≥421926 时 `%8`）
- 还原：将原图按 `num` 段纵向切片，逆序绘制回 canvas（0 段包含余数，其余各段顺移余数）
