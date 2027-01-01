#!/system/bin/sh
# djr 标签系统：
#   GET /api/v1/video/tag        标签列表（支持 level / parent_id / parentName / promote / type / name 等）
#   GET /api/v1/video?tag_ids=.. 按标签筛选视频
# 运行环境：adb shell / Shizuku shell（uid 2000，无 root）
# 依赖：/data/local/tmp/djr_login.jar、djr_get.jar、djrlib/*.so
# 用法：
#   sh djr_tags.sh list [level] [pageSize]
#   sh djr_tags.sh raw "<query>"              # 例如 current=1&pageSize=100&level=2&parent_id=xxx
#   sh djr_tags.sh videos <tag_id> [current] [pageSize]
#   sh djr_tags.sh rawtag "<query>"           # 直接请求 /api/v1/video?<query>，可带 tag_ids/actor_ids/region_ids
JAR_LOGIN="${DJR_LOGIN_JAR:-/data/local/tmp/djr_login.jar}"
JAR_GET="${DJR_GET_JAR:-/data/local/tmp/djr_get.jar}"
LIBDIR="${DJR_LIB_DIR:-/data/local/tmp/djrlib}"
API="${DJR_API_BASE:-https://tokyohot-api-d8zs3u.hledou.com}"
COOKEI="73d5947ae704aef5fcabee8e9c1f8608"
DEV="3f2a9c1e-7b44-4d6a-9a11-8e0b5c2d9f77"
LOGIN_OUT="/data/local/tmp/djr_tags_login.json"

MODE="$1"
if [ -z "$MODE" ]; then
  echo "usage: sh djr_tags.sh list [level] [pageSize] | raw <tag_query> | videos <tag_id> [current] [pageSize] | rawtag <video_query>" >&2
  exit 1
fi
for j in "$JAR_LOGIN" "$JAR_GET"; do
  [ -f "$j" ] || { echo "缺少 $j，请先运行 sh djr/install.sh" >&2; exit 1; }
done
BODY='{"apkenc":",,vLBJrUb4OJU9CdNgC2Y8q2eMcqywLc4XxwFgKEOp8pE=","appId":"dlopln.bzilx.nyct.jcm","device":"vivo V2130A","device_id":"'$DEV'","device_type":"android","inviteCode":"x0l7","isFirst":1,"osVersion":"11","version":"99.99"}'
runjar() { local J="$1"; shift; CLASSPATH="$J" app_process -Djava.library.path="$LIBDIR" /system/bin androidx.constraintlayout.core.motion.parse.KeyParser "$@" 2>/dev/null; }

# 1. 登录拿 token
runjar "$JAR_LOGIN" "$API/api/v1/member/device" "$BODY" "$COOKEI" "$LOGIN_OUT"
TOKEN=$(sed -n 's/.*"access_token":"\([^"]*\)".*/\1/p' "$LOGIN_OUT" 2>/dev/null | head -1)
if [ -z "$TOKEN" ]; then echo "登录失败" >&2; exit 2; fi

OUT="/data/local/tmp/djr_tags.json"
case "$MODE" in
  list)
    LEVEL="$2"
    PAGE="${3:-100}"
    Q="current=1&pageSize=$PAGE"
    [ -n "$LEVEL" ] && Q="$Q&level=$LEVEL"
    runjar "$JAR_GET" "$API/api/v1/video/tag?$Q" "Bearer $TOKEN" "$OUT"
    if [ ! -s "$OUT" ]; then echo "标签查询失败" >&2; exit 3; fi
    echo "JSON: $OUT"
    echo "id	name	promote	iconPath"
    tr -d '\r\n' < "$OUT" | sed 's/},{/}\n{/g' | while IFS= read -r line; do
      ID=$(printf '%s\n' "$line" | sed -n 's/.*"id":"\([^"]*\)".*/\1/p')
      NAME=$(printf '%s\n' "$line" | sed -n 's/.*"name":"\([^"]*\)".*/\1/p')
      PROMOTE=$(printf '%s\n' "$line" | sed -n 's/.*"promote":\([0-9][0-9]*\).*/\1/p')
      ICON=$(printf '%s\n' "$line" | sed -n 's/.*"iconPath":"\([^"]*\)".*/\1/p')
      [ -n "$ID$NAME" ] && printf '%s\t%s\t%s\t%s\n' "$ID" "$NAME" "${PROMOTE:--}" "$ICON"
    done
    ;;
  raw)
    Q="$2"
    if [ -z "$Q" ]; then echo "需要 query，例如 current=1&pageSize=100&level=1" >&2; exit 1; fi
    runjar "$JAR_GET" "$API/api/v1/video/tag?$Q" "Bearer $TOKEN" "$OUT"
    [ -s "$OUT" ] || { echo "标签查询失败" >&2; exit 3; }
    echo "JSON: $OUT"
    tr -d '\r\n' < "$OUT" | sed 's/},{/}\n{/g' | while IFS= read -r line; do
      ID=$(printf '%s\n' "$line" | sed -n 's/.*"id":"\([^"]*\)".*/\1/p')
      NAME=$(printf '%s\n' "$line" | sed -n 's/.*"name":"\([^"]*\)".*/\1/p')
      PROMOTE=$(printf '%s\n' "$line" | sed -n 's/.*"promote":\([0-9][0-9]*\).*/\1/p')
      [ -n "$ID$NAME" ] && printf '%s\t%s\t%s\n' "$ID" "$NAME" "${PROMOTE:--}"
    done
    ;;
  videos)
    TAG="$2"
    CUR="${3:-1}"
    PAGE="${4:-20}"
    if [ -z "$TAG" ]; then echo "需要 tag_id" >&2; exit 1; fi
    OUT="/data/local/tmp/djr_tag_videos.json"
    Q="current=$CUR&pageSize=$PAGE&detail=1&tag_ids=$TAG"
    runjar "$JAR_GET" "$API/api/v1/video?$Q" "Bearer $TOKEN" "$OUT"
    [ -s "$OUT" ] || { echo "视频查询失败" >&2; exit 3; }
    echo "JSON: $OUT"
    echo "id	video_code	title"
    tr -d '\r\n' < "$OUT" | sed 's/},{/}\n{/g' | while IFS= read -r line; do
      ID=$(printf '%s\n' "$line" | sed -n 's/.*"id":"\([^"]*\)".*/\1/p')
      CODE=$(printf '%s\n' "$line" | sed -n 's/.*"video_code":"\([^"]*\)".*/\1/p')
      TITLE=$(printf '%s\n' "$line" | sed -n 's/.*"title":"\([^"]*\)".*/\1/p')
      [ -n "$ID$CODE$TITLE" ] && printf '%s\t%s\t%s\n' "$ID" "$CODE" "$TITLE"
    done
    ;;
  rawtag)
    Q="$2"
    if [ -z "$Q" ]; then echo "需要 query，例如 current=1&pageSize=20&detail=1&tag_ids=123" >&2; exit 1; fi
    OUT="/data/local/tmp/djr_tag_videos.json"
    runjar "$JAR_GET" "$API/api/v1/video?$Q" "Bearer $TOKEN" "$OUT"
    [ -s "$OUT" ] || { echo "视频查询失败" >&2; exit 3; }
    echo "JSON: $OUT"
    ;;
  *)
    echo "未知模式：$MODE" >&2
    exit 1
    ;;
esac
