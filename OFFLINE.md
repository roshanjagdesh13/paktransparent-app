# Pakistan Transparent — standalone Android citizen pilot
This optional, separate application ID (`com.paktransparent.offline`) needs no
backend, account, laptop or network setup. It immediately opens the citizen
dashboard with the original project's source-linked public budget, procurement,
and project snapshot. Totals are dated extracts, not live government data.
Search, filters, comparisons, local report draft creation/editing/deletion, and
English/Urdu navigation work on-device. Drafts are stored in Android encrypted
preferences using the phone's keystore; they are not sent, verified, or assigned
to a government desk. Use fictional reports; no login, government role claims,
shared community voting, media upload, remote recovery, or official submission
is included in this offline edition. These features remain in the original
connected pilot; no change to its deployment, authentication or database.
No backup or sync is performed. App removal deletes local drafts. Opening
external source links requires the user's internet connection.
The APK is locally signed for evaluation with the existing debug-key signing
configuration (not an official Play Store release).
Build from repository root:
```sh
cd paktransparent_flutter
flutter pub get --enforce-lockfile
flutter test
PT_OFFLINE_BUILD=1 flutter build apk --release -t lib/offline.dart
```
The separate Android workflow verifies source data, regression tests, actual
encrypted storage on an emulator with wireless and cellular disabled, archive,
signature, package identity, and installed release launch. The physical handset
still needs a real-world acceptance check.

Static analysis treats warnings and errors as failures. The pinned Flutter
3.50.3 SDK marks the existing Material library and localization delegate as
deprecated informational diagnostics; they are retained for compatibility with
the existing shared theme and explorer, and those diagnostics remain visible.
