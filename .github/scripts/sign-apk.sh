#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${TINGJIE_KEYSTORE_BASE64:?Missing GitHub Actions secret TINGJIE_KEYSTORE_BASE64}"
: "${TINGJIE_KEYSTORE_PASSWORD:?Missing GitHub Actions secret TINGJIE_KEYSTORE_PASSWORD}"
tools="$ANDROID_HOME/build-tools/35.0.0"
unsigned="app/build/outputs/apk/release/app-release-unsigned.apk"
apk="dist/听阶.apk"
expected=df350ce4651abe5098baa94d25a83822617abc383f6dab7de0a8b35f1270bd21

key=$(mktemp "$RUNNER_TEMP/tingjie.XXXXXXXX")
trap 'rm -f "$key"' EXIT
printf '%s' "$TINGJIE_KEYSTORE_BASE64" | base64 --decode > "$key"
unset TINGJIE_KEYSTORE_BASE64
mkdir -p dist
"$tools/apksigner" sign --ks "$key" --ks-type PKCS12 --ks-key-alias tingjie-preview \
  --ks-pass env:TINGJIE_KEYSTORE_PASSWORD --v4-signing-enabled false \
  --out "$apk" "$unsigned"
unset TINGJIE_KEYSTORE_PASSWORD
"$tools/zipalign" -c 4 "$apk"
"$tools/apksigner" verify --print-certs --verbose "$apk" | tee "$RUNNER_TEMP/cert.txt"
grep -Fxq "Signer #1 certificate SHA-256 digest: $expected" "$RUNNER_TEMP/cert.txt"
"$tools/aapt2" dump badging "$apk" > "$RUNNER_TEMP/badging.txt"
grep -F "package: name='me.tingjie.practice.preview' " "$RUNNER_TEMP/badging.txt"
grep -Fx "application-label:'听阶'" "$RUNNER_TEMP/badging.txt"
while IFS= read -r -d '' file; do
  unzip -p "$apk" "${file#app/src/main/}" | cmp - "$file"
done < <(find app/src/main/assets -type f ! -name '.*' -print0)
sha256sum "$apk"
