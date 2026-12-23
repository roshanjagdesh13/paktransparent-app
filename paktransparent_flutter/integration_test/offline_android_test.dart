import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:paktransparent/offline.dart';
import 'package:paktransparent/offline_store.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('Android encrypted draft store survives reopening offline app', (
    tester,
  ) async {
    final storage = DeviceDraftStorage();
    final drafts = OfflineDrafts(storage);
    await drafts.load();
    // Fresh emulator package; only clear the test fixture store.
    expect(drafts.rows, isEmpty);
    await tester.pumpWidget(OfflinePilot(drafts: drafts));
    await tester.pumpAndSettle();
    expect(find.textContaining('OFFLINE PILOT'), findsOneWidget);
    await tester.ensureVisible(find.text('New local report'));
    await tester.tap(find.text('New local report'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField),
      'Android fictional report',
    );
    await tester.ensureVisible(find.text('Save on phone'));
    await tester.tap(find.text('Save on phone'));
    await tester.pumpAndSettle();
    expect(find.text('Saved locally · Not submitted'), findsOneWidget);
    expect(drafts.rows.single.description, 'Android fictional report');
    final reopened = OfflineDrafts(DeviceDraftStorage());
    await reopened.load();
    expect(reopened.rows.single.id, drafts.rows.single.id);
    expect(reopened.rows.single.description, 'Android fictional report');
    await tester.pumpWidget(const SizedBox());
    await tester.pumpAndSettle();
    await tester.pumpWidget(OfflinePilot(drafts: reopened));
    await tester.pumpAndSettle();
    await tester.tap(find.text('My drafts'));
    await tester.pumpAndSettle();
    expect(find.text('Android fictional report'), findsOneWidget);
    await tester.ensureVisible(find.text('Delete'));
    await tester.tap(find.text('Delete'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(FilledButton, 'Delete'));
    await tester.pumpAndSettle();
    expect(find.text('No local drafts yet'), findsOneWidget);
    final check = OfflineDrafts(DeviceDraftStorage());
    await check.load();
    expect(check.rows, isEmpty);
    expect(tester.takeException(), isNull);
  });
}
