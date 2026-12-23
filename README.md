# Pakistan Transparent

A local Peshawar pilot for exploring public expenditure, tracking citizen reports and reviewing project measurements. Public finance figures come from cited documents. Casework and account verification are simulations. Use fictional data only.

![Desktop and mobile dashboard](docs/PakTransparent-Portfolio.png)

[Screen inventory](docs/screens.md) · [Progress and limitations](PROGRESS.md) · [Roles, API and setup](paktransparent-backend/OPERATIONS.md) · [Data sources](TRACKER.md)

## Standalone Android citizen edition

[Offline edition](OFFLINE.md) opens without a laptop, server, login or internet. It provides the source-linked public document snapshot and private local report drafts, not live official submission. The connected pilot below remains available.

## Start locally

Use Node.js 24.8 or later in the 24 series. The server serves browser assets directly and initializes SQLite on first use. No separate frontend build is needed.

```sh
git clone --branch codex/stitch-pilot https://github.com/roshanjagdesh13/paktransparent-app.git
cd paktransparent-app/paktransparent-backend
npm ci --ignore-scripts
npm test
npm run test:ui
npm run test:authenticated
npm start
```

The authenticated suite needs Microsoft Edge. Open [the dashboard](http://127.0.0.1:3100) and [database health](http://127.0.0.1:3100/health). Create a test citizen account or use the local operator instructions for scoped reviewers. Stop the server before backing up the database. Store backups separately with restricted access and encryption. Restore to a separate directory first and verify health and record counts. Keep the service on loopback.

## Screen guide

Open [the introductory tour](http://127.0.0.1:3100/#welcome). The source checkout includes icon fallbacks. To import your own local illustrations from the matching Stitch export, run `node import-art.mjs` from paktransparent-backend before starting the server and building Flutter. Four original illustrations remain local because redistribution rights are unconfirmed.

## Flutter

With Flutter, Android SDK and a compatible JDK installed, start an Android emulator and keep the Node server running. From the repository root run

```sh
cd paktransparent_flutter
flutter pub get
flutter test
flutter run -t lib/pilot.dart --dart-define=PILOT_URL=http://10.0.2.2:3100
```

The citizen client uses the same API. Officer sign-in, project proposals and proposal review are available on Android. Use the browser for the full officer workflow. The historical main.dart and earlier deployment claims are superseded. Read the [pilot audit](PILOT.md) before evaluating deployment.

### Windows ARM64 debug APK

For a low-memory machine use PowerShell 7 in paktransparent_flutter with Flutter on PATH and the Android SDK available. The build script resolves javac from PATH when JAVA_HOME is stale. You can also pass -JdkHome and -FlutterHome explicitly. It compiles Dart before starting Gradle, with one Gradle worker and bounded Java subprocess heaps. Run the following commands separately from browser automation.

```powershell
./build-pilot.ps1
adb reverse tcp:3100 tcp:3100
adb install -r build/app/outputs/flutter-apk/app-debug.apk
```

Use a connected ARM64 test device with USB debugging enabled. The debug APK uses localhost through adb reverse. The APK is not release signed. Keep credentials and production records off the pilot.
