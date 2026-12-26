#!/usr/bin/env bash
# Run against an already booted test emulator, e.g.
# ANDROID_SERIAL=emulator-5554 bash tests/android.sh Tingjie.apk 5
set -euo pipefail

: "${1:?Pass the signed APK to install}"
: "${ANDROID_SERIAL:?Select a test emulator with ANDROID_SERIAL}"
[[ "$ANDROID_SERIAL" == emulator-* ]] || { echo 'Select a test emulator.' >&2; exit 1; }
package=me.tingjie.practice.preview
component="$package/me.tingjie.practice.MainActivity"
runs=${2:-3}
[[ "$runs" =~ ^[1-9][0-9]*$ ]]
adb install -r "$1"

check_foreground() {
    local resumed
    resumed=$(adb shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' || true)
    if [[ "$resumed" != *"$component"* ]] || ! adb shell pidof "$package" >/dev/null; then
        echo "Failed to keep $component in the foreground" >&2
        adb logcat -b crash -d -t 40 >&2
        exit 1
    fi
}

for ((i=1; i<=runs; i++)); do
    # am start can return "ok" even when onCreate immediately throws.
    launch=$(adb shell am start -S -W -n "$component")
    sleep 2
    check_foreground
    echo "Cold start $i/$runs passed $(echo "$launch" | grep 'TotalTime:' || true)"
done
adb shell input keyevent KEYCODE_HOME
sleep 1
adb shell am start -W -n "$component" >/dev/null
sleep 1
check_foreground
echo 'Background and resume passed'
