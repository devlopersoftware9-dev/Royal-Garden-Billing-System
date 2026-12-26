#!/usr/bin/env bash
# Builds RoyalGarden.apk without the Android SDK. Needs Java 17+, curl, unzip, zip.
# Usage: build.sh <folder with royal-garden.p12 and password.txt>
# The signing key is private and is not in this repository. Raise versionCode in src/AndroidManifest.xml for each new APK.
set -euo pipefail
KEY=$(realpath "$1"); cd "$(dirname "$0")"; HERE=$PWD; W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; cd "$W"; mkdir dl lib cls dex
G=https://dl.google.com/android/maven2; M=https://repo1.maven.org/maven2
# Set DL_CACHE to a folder of already downloaded files to reuse them.
get() { if [ -n "${DL_CACHE:-}" ] && [ -s "$DL_CACHE/$1" ]; then cp "$DL_CACHE/$1" "dl/$1"; else curl -fL -sS --retry 3 -o "dl/$1" "$2"; fi; }
get aapt2.jar $G/com/android/tools/build/aapt2/9.5.3-16666295/aapt2-9.5.3-16666295-linux.jar
get r8.jar $G/com/android/tools/r8/9.6.3/r8-9.6.3.jar
get apksig.jar $G/com/android/tools/build/apksig/9.5.3/apksig-9.5.3.jar
get android.jar $M/org/robolectric/android-all/15-robolectric-14663667-2/android-all-15-robolectric-14663667-2.jar
aar() { get "$1.aar" "$2"; unzip -p "dl/$1.aar" classes.jar > "lib/$1.jar"; }
aar browser $G/androidx/browser/browser/1.8.0/browser-1.8.0.aar
aar core $G/androidx/core/core/1.6.0/core-1.6.0.aar
aar vp $G/androidx/versionedparcelable/versionedparcelable/1.1.1/versionedparcelable-1.1.1.aar
jar_() { get "$1.jar" "$2"; mv "dl/$1.jar" lib/; }
jar_ annotation $G/androidx/annotation/annotation/1.2.0/annotation-1.2.0.jar
jar_ collection $G/androidx/collection/collection/1.1.0/collection-1.1.0.jar
jar_ cf $G/androidx/concurrent/concurrent-futures/1.0.0/concurrent-futures-1.0.0.jar
jar_ lf $M/com/google/guava/listenablefuture/1.0/listenablefuture-1.0.jar
unzip -qo dl/aapt2.jar aapt2; chmod +x aapt2
./aapt2 compile --dir "$HERE/src/res" -o res.zip
./aapt2 link -I dl/android.jar --manifest "$HERE/src/AndroidManifest.xml" -o app.apk res.zip
javac -nowarn --release 8 -cp "dl/android.jar:$(ls lib/*.jar | tr '\n' ':')" -d cls $(find "$HERE/src/java" -name '*.java')
(cd cls && jar cf ../app.jar .)
printf -- '-keep class app.royalgarden.billing.LauncherActivity { *; }\n-dontwarn **\n-dontobfuscate\n' > r8.pro
java -cp dl/r8.jar com.android.tools.r8.R8 --release --min-api 23 --lib dl/android.jar --pg-conf r8.pro --output dex app.jar lib/*.jar
(cd dex && zip -q ../app.apk classes.dex)
java -cp dl/apksig.jar "$HERE/Sign.java" "$KEY/royal-garden.p12" "$KEY/password.txt" app.apk "$HERE/RoyalGarden.apk"
