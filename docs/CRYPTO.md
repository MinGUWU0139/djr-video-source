# 响应解密与无 root 解密 Oracle

## 解密链路（Java 侧）

`HttpLoggingInterceptor2` / `AESResponseDecryptor.decrypt(byte[])` →
`com.paulkman.nova.core.security.NativeCryptoProvider.aes128CbcDecryptResponse(byte[])` →
`NativeCryptoProvider` native 方法 →
`libnova-security.so`（`System.loadLibrary("nova-security")`）

`NativeCryptoProvider` 的 native 方法由 `libnova-security.so` 的 `JNI_OnLoad` 注册（通过内部注册函数注册到 `com/paulkman/nova/core/security/NativeCryptoProvider`，共 8 个）：

| 方法 | 签名 |
|---|---|
| nativeAes128CbcDecrypt | `([B[B)[B` |
| nativeAes128CbcDecryptResponse | `([B)Ljava/lang/String;` |
| nativeAes128CbcDecryptResponse 实际核心 | `0x5f544` → `0x5f014`（白盒/混淆 AES） |
| nativeAesCfbDecrypt | `([B)[B` |
| nativeAesEcbEncryptHex | `([B)Ljava/lang/String;` |
| nativeAesEcbEncryptHexWithKey | `([B[B)Ljava/lang/String;` |
| nativeMd5Hex | `([B)Ljava/lang/String;` |
| nativeGenerateDeviceCookie | `(Ljava/lang/String;)Ljava/lang/String;` |

`nativeAes128CbcDecryptResponse` JNI 函数在 libnova-security.so 中偏移约 `0x612a4`，核心在 `0x5f544`/`0x5f014`。AES 密钥为白盒混淆实现，不能直接从字符串中提取，但可以直接运行 native 函数。

## 无 root 运行 native 解密（app_process + 补丁 DEX）

设备 shell（adb 或 Shizuku，uid 2000）可运行 `app_process` 加载任意 jar 的 DEX。做法：

1. 取 APK 的 `classes3.dex` 和 `lib/arm64-v8a/libnova-security.so`、`libc++_shared.so`。
2. 用 `tools/patch_dex.js` 修改 `classes3.dex`（原地覆盖两个方法，不改变 DEX 布局，重算 SHA1/Adler32）：
   - `androidx.constraintlayout.core.motion.parse.KeyParser.main([Ljava/lang/String;)V`
     改为 `invoke-static {p0}, Landroidx/lifecycle/Lifecycling;->lifecycleEventObserver(Ljava/lang/Object;)Landroidx/lifecycle/LifecycleEventObserver;`
   - `Lifecycling.lifecycleEventObserver` 的代码替换为：
     1. `check-cast p0 -> [Ljava/lang/String;`
     2. 取 `args[0]`（Base64 密文）
     3. `android.util.Base64.decode(str, 0)`
     4. `NativeCryptoProvider.a.aes128CbcDecryptResponse(bytes)` → 明文 JSON
     5. `System.out.println(result)`
3. 打包为 `classes.dex` 的 ZIP（jar 必须是 zip 形式，裸 dex 直接放 CLASSPATH 会触发 ART 启动崩溃）。
4. 把 jar 和两个 so 放入 `/data/local/tmp`，执行：

```sh
CLASSPATH=/data/local/tmp/djr.jar app_process \
  -Djava.library.path=/data/local/tmp/djrlib \
  /system/bin androidx.constraintlayout.core.motion.parse.KeyParser "$BASE64_RESPONSE"
```

输出即为服务端加密响应的明文 JSON。

对应脚本：`tools/patch_dex.js`、`tools/decrypt_oracle.sh`。

## 为什么选 KeyParser.main / Lifecycling.lifecycleEventObserver

APK 内直接带 `main([Ljava/lang/String;)V` 的方法只有几个（KeyParser、logback 的 SimpleSocketServer / SimpleSSLSocketServer），代码长度都只有 6 code units。
`KeyParser.main` 仅需 4 units 即可转发参数到任意静态方法；而被覆盖的载体方法需要足够大的 insns 空间、无 try 块、返回引用类型：
`Lifecycling.lifecycleEventObserver(Object):LifecycleEventObserver`（insns=125, tries=0）恰好满足。

修改 code item 时保持原有 `insns_size` 不变（剩余位置填 `nop`），不改 `tries_size`/`debug_info_off`，否则 DEX 校验会报 `ins_size/outs_size > registers_size` 等错误。最后重算 DEX 的 SHA-1（header 0x0c 起 20 字节，覆盖 0x20 之后全部内容）与 Adler-32（header 0x08 起 4 字节，覆盖 0x0c 之后全部内容，小端）。

## 视频分片解密

- 接口返回的 `h265_key` 为 Base64 的 16 字节 AES-128 key。
- H265 m3u8 的 `#EXT-X-KEY` 中给出 `IV=0x...`；AES-128-CBC 解密每个 `.m4s`，关闭自动 padding（`decipher.setAutoPadding(false)`）。
- 顺序：`init.mp4` + `segment_000.m4s` + ... 依次拼接为 fMP4。
