#!/system/bin/sh
# djr 最新视频线路获取：请求 /api/v1/system/domain → native 解密 → 输出 domain_original
# 运行环境：adb shell / Shizuku shell (uid 2000)，无 root
# 前置文件：
#   /data/local/tmp/djr_http.jar     (由 tools/../patch_http_dex.js 从 classes3.dex 生成)
#   /data/local/tmp/djrlib/libnova-security.so
#   /data/local/tmp/djrlib/libc++_shared.so
# 用法：
#   sh djr_hosts.sh [domainApiUrl] [videoId]
# 示例：
#   sh djr_hosts.sh
#   sh djr_hosts.sh https://tokyohot-api-d8zs3u.hledou.com/api/v1/system/domain 381005415871287296

JAR="${DJR_HTTP_JAR:-/data/local/tmp/djr_http.jar}"
LIBDIR="${DJR_LIB_DIR:-/data/local/tmp/djrlib}"
API_URL="$1"
VIDEO_ID="$2"
if [ -z "$API_URL" ] || [ "${API_URL#http}" = "$API_URL" ]; then
  # 第一个参数不是 URL：当作 video id 或视频路径
  VIDEO_ID="$API_URL"
  API_URL="https://tokyohot-api-d8zs3u.hledou.com/api/v1/system/domain"
fi
OUT="/data/local/tmp/djr_domain.json"
if [ ! -f "$JAR" ]; then
  echo "缺少 $JAR，请先用 patch_http_dex.js 从 APK 的 classes3.dex 生成并推到 /data/local/tmp" >&2
  exit 1
fi
CLASSPATH="$JAR" app_process -Djava.library.path="$LIBDIR" \
  /system/bin androidx.constraintlayout.core.motion.parse.KeyParser "$API_URL" "$OUT" 2>/dev/null
if [ ! -s "$OUT" ]; then echo "获取/解密失败：$API_URL" >&2; exit 2; fi
CLEAN=$(tr -d '\n' < "$OUT")
# 取 name_original 与 domain_original 两个数组
NAMES=$(printf '%s' "$CLEAN" | sed 's/.*"name_original":\[\([^]]*\)\].*/\1/' | tr ',' '\n' | tr -d '"')
HOSTS=$(printf '%s' "$CLEAN" | sed 's/.*"domain_original":\[\([^]]*\)\].*/\1/' | tr ',' '\n' | tr -d '"')
echo "== API: $API_URL"
i=1
printf '%s\n' "$HOSTS" | while IFS= read -r h; do
  [ -z "$h" ] && continue
  n=$(printf '%s\n' "$NAMES" | sed -n "${i}p")
  echo "线路$i $n: $h"
  i=$((i+1))
done
if [ -n "$VIDEO_ID" ]; then
  FIRST=$(printf '%s\n' "$HOSTS" | sed -n '1p')
  if [ -n "$FIRST" ]; then
    case "$VIDEO_ID" in
      http*) echo "URL: $VIDEO_ID" ;;
      /*) echo "URL: ${FIRST}${VIDEO_ID}" ;;
      *) echo "H264: ${FIRST}/h264_output/${VIDEO_ID}/playlist.m3u8"
         echo "H265: ${FIRST}/h265_output_prod/${VIDEO_ID}/playlist.m3u8" ;;
    esac
  fi
fi
