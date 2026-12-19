#!/system/bin/sh
# djr 按番号查询视频：自动登录 → /api/v1/video?video_code=... → 输出最新线路 m3u8
# 运行环境：adb shell / Shizuku shell（uid 2000，无 root）
# 依赖：
#   /data/local/tmp/djr_http2.jar      (由 tools/patch_http2_dex.js 生成)
#   /data/local/tmp/djrlib/libnova-security.so
#   /data/local/tmp/djrlib/libc++_shared.so
# 用法：sh djr_code.sh <video_code>
# 可用 DJR_API_BASE 覆盖 API 主域
JAR="${DJR_HTTP2_JAR:-/data/local/tmp/djr_http2.jar}"
LIBDIR="${DJR_LIB_DIR:-/data/local/tmp/djrlib}"
API="${DJR_API_BASE:-https://tokyohot-api-d8zs3u.hledou.com}"
CODE="$1"
if [ -z "$CODE" ]; then echo "usage: sh djr_code.sh <video_code>" >&2; exit 1; fi
if [ ! -f "$JAR" ]; then echo "缺少 $JAR，请先用 tools/patch_http2_dex.js 生成并推到 /data/local/tmp" >&2; exit 1; fi
COOKEI="73d5947ae704aef5fcabee8e9c1f8608"
DEV="3f2a9c1e-7b44-4d6a-9a11-8e0b5c2d9f77"
LOGIN_OUT="/data/local/tmp/djr_login.json"
VIDEO_OUT="/data/local/tmp/djr_video.json"
DOMAIN_OUT="/data/local/tmp/djr_domain.json"
BODY='{"apkenc":",,vLBJrUb4OJU9CdNgC2Y8q2eMcqywLc4XxwFgKEOp8pE=","appId":"dlopln.bzilx.nyct.jcm","device":"vivo V2130A","device_id":"'$DEV'","device_type":"android","inviteCode":"x0l7","isFirst":1,"osVersion":"11","version":"99.99"}'
runjar() {
  CLASSPATH="$JAR" app_process -Djava.library.path="$LIBDIR" \
    /system/bin androidx.constraintlayout.core.motion.parse.KeyParser "$@" 2>/dev/null
}
# 1. 设备登录拿 token
runjar POST "$API/api/v1/member/device" \
  "cookei" "$COOKEI" "SiteId" "9" "SiteAuthority" "djr.asia" \
  "Content-Type" "application/json" "$BODY" "$LOGIN_OUT"
TOKEN=$(sed -n 's/.*"access_token":"\([^"]*\)".*/\1/p' "$LOGIN_OUT" 2>/dev/null | head -1)
if [ -z "$TOKEN" ]; then echo "登录失败，返回："; cat "$LOGIN_OUT" 2>/dev/null; echo; exit 2; fi
# 2. 按番号查询视频
runjar GET "$API/api/v1/video?current=1&pageSize=5&detail=1&video_code=$CODE" \
  "AuthDog" "Bearer $TOKEN" "SiteId" "9" "SiteAuthority" "djr.asia" "" "" "" "$VIDEO_OUT"
if [ ! -s "$VIDEO_OUT" ]; then echo "查询失败（toke n或接口异常）" >&2; exit 3; fi
# 3. 取最新视频线路
runjar GET "$API/api/v1/system/domain" "" "" "" "" "" "" "" "" "$DOMAIN_OUT"
HOST=$(sed -n 's/.*"domain_original":\["\([^"]*\)".*/\1/p' "$DOMAIN_OUT" 2>/dev/null | head -1)
getv() { sed -n 's/.*"'"$1"'":"\([^"]*\)".*/\1/p' "$VIDEO_OUT" 2>/dev/null | head -1; }
ID=$(getv id); TITLE=$(getv title); H264=$(getv highres_url); H265=$(getv h265_url); KEY=$(getv h265_key)
if [ -z "$ID" ]; then echo "没有找到番号：$CODE"; cat "$VIDEO_OUT"; echo; exit 4; fi
echo "番号: $CODE"
echo "ID: $ID"
echo "标题: $TITLE"
case "$H264" in http*) H264_URL="$H264" ;; /*) H264_URL="$HOST$H264" ;; *) H264_URL="$HOST/$H264" ;; esac
case "$H265" in http*) H265_URL="$H265" ;; /*) H265_URL="$HOST$H265" ;; *) H265_URL="$HOST/$H265" ;; esac
[ -n "$HOST" ] && echo "线路: $HOST"
[ -n "$H264_URL" ] && echo "H264: $H264_URL"
[ -n "$H265_URL" ] && echo "H265: $H265_URL"
[ -n "$KEY" ] && echo "h265_key: $KEY"
