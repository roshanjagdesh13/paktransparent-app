[CmdletBinding()]
param(
  [string]$JdkHome = $env:JAVA_HOME,
  [string]$FlutterHome = $env:FLUTTER_ROOT
)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
$oldJava=$env:JAVA_HOME
$oldTools=$env:JAVA_TOOL_OPTIONS
try {
  if (!$JdkHome -or !(Test-Path -LiteralPath "$JdkHome/bin/javac.exe")) {
    $JdkHome = Split-Path (Split-Path (Get-Command javac.exe -ErrorAction Stop).Source)
  }
  $env:JAVA_HOME=$JdkHome
  $flutter = if ($FlutterHome) { "$FlutterHome/bin/flutter.bat" } else { (Get-Command flutter.bat).Source }
  & $flutter pub get --offline
  if ($LASTEXITCODE) { & $flutter pub get }
  if ($LASTEXITCODE) { throw 'Flutter dependency installation failed' }
  if (!(Test-Path android/local.properties)) {
    $sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } elseif ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } else { "$env:LOCALAPPDATA/Android/Sdk" }
    if (!(Test-Path $sdk)) { throw 'Set ANDROID_HOME to the Android SDK directory.' }
    $path = Split-Path (Split-Path (Resolve-Path $flutter).Path)
    @("sdk.dir=$($sdk.Replace('\','/'))","flutter.sdk=$($path.Replace('\','/'))") | Set-Content android/local.properties -Encoding ascii
  }
  # Compile Dart before starting Gradle so the two compilers do not compete for memory.
  $out = Join-Path $PSScriptRoot 'build/app/intermediates/flutter/debug'
  & $flutter assemble --no-version-check --depfile "$out/flutter_build.d" --output $out '-dTargetFile=lib/pilot.dart' '-dTargetPlatform=android' '-dBuildMode=debug' '-dAndroidArchs=android-arm64' '-dMinSdkVersion=24' debug_android_application
  if ($LASTEXITCODE -or !(Test-Path "$out/flutter_assets/kernel_blob.bin")) { throw 'Dart compilation failed' }
  # Android's javac and jlink launch separate VMs outside the Gradle heap.
  $env:JAVA_TOOL_OPTIONS='-Xmx192m -XX:+UseSerialGC -XX:ActiveProcessorCount=2 -XX:TieredStopAtLevel=1 -XX:ReservedCodeCacheSize=48m'
  & ./android/gradlew.bat -p android :app:assembleDebug -x :app:compileFlutterBuildDebug '-Ptarget=lib/pilot.dart' '-Ptarget-platform=android-arm64' --no-daemon --max-workers=1 '-Dorg.gradle.jvmargs=-Xmx544m -XX:MaxMetaspaceSize=320m -XX:+UseSerialGC -XX:ActiveProcessorCount=2 -XX:TieredStopAtLevel=1 -XX:ReservedCodeCacheSize=64m -Dfile.encoding=UTF-8'
  if ($LASTEXITCODE) { throw 'Android pilot build failed' }
  Get-Item build/app/outputs/flutter-apk/app-debug.apk
} finally {
  $env:JAVA_HOME=$oldJava
  $env:JAVA_TOOL_OPTIONS=$oldTools
  Pop-Location
}
