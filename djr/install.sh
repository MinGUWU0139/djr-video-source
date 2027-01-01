#!/system/bin/sh
# 将仓库里的预构建 djr jar 与 native 库安装到 /data/local/tmp
# 用法（adb shell / Shizuku shell，uid 2000）：
#   sh djr/install.sh [prebuilt目录]
set -e
BASE="${1:-$(cd "$(dirname "$0")" && pwd)/prebuilt}"
DST="${DJR_TMP:-/data/local/tmp}"
LIBDST="$DST/djrlib"
[ -f "$BASE/djr_login.jar" ] || { echo "缺少 $BASE/djr_login.jar" >&2; exit 1; }
mkdir -p "$LIBDST"
cp "$BASE/djr_login.jar" "$BASE/djr_get.jar" "$BASE/djr_http.jar" "$BASE/djr_patch.jar" "$DST/"
cp "$BASE/lib/libnova-security.so" "$BASE/lib/libc++_shared.so" "$LIBDST/"
echo "已安装到 $DST 和 $LIBDST"
