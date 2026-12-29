API=$1; export ANDROID_HOME=${ANDROID_HOME:-/usr/local/lib/android/sdk}; B=$ANDROID_HOME/cmdline-tools/latest/bin; export PATH=$B:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH; mkdir -p /tmp/shots; export ANDROID_AVD_HOME=$HOME/avd ANDROID_USER_HOME=$HOME/.android; mkdir -p $ANDROID_AVD_HOME $ANDROID_USER_HOME
adb start-server >/dev/null 2>&1 < /dev/null
K=default; [ "$API" = 28 ] && K=google_apis; IMG="system-images;android-$API;$K;x86_64"; yes | sdkmanager --licenses >/dev/null 2>&1; sdkmanager "emulator" "platform-tools" "$IMG" 2>&1 | tail -1
echo no | avdmanager create avd -n t -k "$IMG" -d pixel_5 --force  2>&1 | tail -2; echo "hw.ramSize=3072" >> $ANDROID_AVD_HOME/t.avd/config.ini; avdmanager list avd | head -8
(emulator -avd t -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect -no-snapshot -memory 3072 >/tmp/emulator.txt 2>&1 &)
timeout 180 adb wait-for-device || { tail -20 /tmp/emulator.txt; exit 1; }; for i in $(seq 90); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done; sleep 40
adb shell settings put global window_animation_scale 0; adb shell settings put system screen_off_timeout 1800000
echo "WebView:"; adb shell dumpsys webviewupdate | grep -i "Current WebView" 
adb install -r apk/dbg.apk; adb logcat -c
node emu/t.mjs $API; adb logcat -d | grep -E 'E AndroidRuntime|CONSOLE|uznal   |ActivityManager: (Killing|Process).*carvia|ANR in' | cut -c1-400 | tail -90
adb emu kill >/dev/null 2>&1; adb kill-server
