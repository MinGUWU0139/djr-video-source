#!/system/bin/sh
# djr 按番号查询视频：自动登录 → /api/v1/video?video_code=... → 输出最新线路 m3u8
# 运行环境：adb shell / Shizuku shell（uid 2000，无 root）
# 依赖（都在 /data/local/tmp）：
#   djr_login.jar   (tools/patch_login_dex.js 生成)
#   djr_get.jar     (tools/patch_get_dex.js 生成)
#   djr_http.jar    (tools/patch_http_dex.js 生成，用于取 domain)
#   djrlib/libnova-security.so, djrlib/libc++_shared.so
# 用法：sh djr_code.sh <video_code>
JAR_LOGIN="${DJR_LOGIN_JAR:-/data/local/tmp/djr_login.jar}"
JAR_GET="${DJR_GET_JAR:-/data/local/tmp/djr_get.jar}"
JAR_DOMAIN="${DJR_HTTP_JAR:-/data/local/tmp/djr_http.jar}"
LIBDIR="${DJR_LIB_DIR:-/data/local/tmp/djrlib}"
API="${DJR_API_BASE:-https://tokyohot-api-d8zs3u.hledou.com}"
CODE="$1"
if [ -z "$CODE" ]; then echo "usage: sh djr_code.sh <video_code>" >&2; exit 1; fi
for j in "$JAR_LOGIN" "$JAR_GET" "$JAR_DOMAIN"; do
  [ -f "$j" ] || { echo "缺少 $j" >&2; exit 1; }
done
COOKEI="73d5947ae704aef5fcabee8e9c1f8608"
DEV="3f2a9c1e-7b44-4d6a-9a11-8e0b5c2d9f77"
LOGIN_OUT="/data/local/tmp/djr_login.json"
VIDEO_OUT="/data/local/tmp/djr_video.json"
DOMAIN_OUT="/data/local/tmp/djr_domain.json"
BODY='{"apkenc":",,vLBJrUb4OJU9CdNgC2Y8q2eMcqywLc4XxwFgKEOp8pE=","appId":"dlopln.bzilx.nyct.jcm","device":"vivo V2130A","device_id":"'$DEV'","device_type":"android","inviteCode":"x0l7","isFirst":1,"osVersion":"11","version":"99.99"}'
runjar() { local J="$1"; shift; CLASSPATH="$J" app_process -Djava.library.path="$LIBDIR" /system/bin androidx.constraintlayout.core.motion.parse.KeyParser "$@" 2>/dev/null; }
# 1. 登录
runjar "$JAR_LOGIN" "$API/api/v1/member/device" "$BODY" "$COOKEI" "$LOGIN_OUT"
TOKEN=$(sed -n 's/.*"access_token":"\([^"]*\)".*/\1/p' "$LOGIN_OUT" 2>/dev/null | head -1)
if [ -z "$TOKEN" ]; then echo "登录失败"; exit 2; fi
# 2. 按番号查询
runjar "$JAR_GET" "$API/api/v1/video?current=1&pageSize=5&detail=1&video_code=$CODE" "Bearer $TOKEN" "$VIDEO_OUT"
if [ ! -s "$VIDEO_OUT" ]; then echo "查询失败" >&2; exit 3; fi
# 3. 最新线路
runjar "$JAR_DOMAIN" "$API/api/v1/system/domain" "$DOMAIN_OUT"
HOST=$(sed -n 's/.*"domain_original":\["\([^"]*\)".*/\1/p' "$DOMAIN_OUT" 2>/dev/null | head -1)
getv() { sed -n 's/.*"'"$1"'":"\([^"]*\)".*/\1/p' "$VIDEO_OUT" 2>/dev/null | head -1; }
ID=$(getv id); TITLE=$(getv title); H264=$(getv highres_url); H265=$(getv h265_url); KEY=$(getv h265_key)
if [ -z "$ID" ]; then echo "没有找到番号：$CODE"; exit 4; fi
echo "番号: $CODE"
echo "ID: $ID"
echo "标题: $TITLE"
case "$H264" in http*) H264_URL="$H264" ;; /*) H264_URL="$HOST$H264" ;; *) H264_URL="$HOST/$H264" ;; esac
case "$H265" in http*) H265_URL="$H265" ;; /*) H265_URL="$HOST$H265" ;; *) H265_URL="$HOST/$H265" ;; esac
[ -n "$HOST" ] && echo "线路: $HOST"
[ -n "$H264_URL" ] && echo "H264: $H264_URL"
[ -n "$H265_URL" ] && echo "H265: $H265_URL"
[ -n "$KEY" ] && echo "h265_key: $KEY"
