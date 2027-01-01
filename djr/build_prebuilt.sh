#!/system/bin/sh
# 从 DJR APK 解包产物重新生成预构建 jar（需 Node.js）
# 用法：sh djr/build_prebuilt.sh <classes3.dex路径> [libnova-security.so路径] [libc++_shared.so路径]
set -e
DEX="${1:?usage: build_prebuilt.sh <classes3.dex> [libnova-security.so] [libc++_shared.so]}"
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/prebuilt"
mkdir -p "$OUT/lib"
for pair in "patch_dex.js:djr_patch.jar" "patch_login_dex.js:djr_login.jar" "patch_get_dex.js:djr_get.jar" "patch_http_dex.js:djr_http.jar"; do
  script="${pair%%:*}"; jar="${pair##*:}"
  ( cd "$OUT" && node "$HERE/../tools/$script" "$DEX" "$jar" )
done
rm -f "$OUT"/*.dex
[ -n "$2" ] && cp "$2" "$OUT/lib/libnova-security.so"
[ -n "$3" ] && cp "$3" "$OUT/lib/libc++_shared.so"
echo "预构建完成：$OUT"
