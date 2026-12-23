import 'dart:convert';
import 'package:flutter/services.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:paktransparent/offline.dart';
import 'package:paktransparent/offline_store.dart';

class MemoryStorage implements DraftStorage {
  String? data;
  bool fail = false;
  @override
  Future<String?> read() async => data;
  @override
  Future<void> write(String value) async {
    if (fail) throw StateError('storage failed');
    data = value;
  }
}

const route = {
  'area': 'Peshawar City',
  'service': 'Damaged road',
  'owner': 'Peshawar · jurisdiction check',
};
Future<void> save(OfflineDrafts drafts, String desc, {String? id}) =>
    drafts.save(id: id, route: route, level: 'High', description: desc);
void main() {
  test(
    'save edit restart delete preserves exact data, identifier and timestamps',
    () async {
      final storage = MemoryStorage();
      var now = 100;
      final drafts = OfflineDrafts(storage, clock: () => now);
      await drafts.load();
      await save(drafts, 'Road needs test repair');
      final id = drafts.rows.single.id;
      expect(id, startsWith('LOCAL-'));
      now = 200;
      await save(drafts, 'Road needs revised test repair', id: id);
      final restarted = OfflineDrafts(storage);
      await restarted.load();
      expect(restarted.rows.single.id, id);
      expect(restarted.rows.single.created, 100);
      expect(restarted.rows.single.updated, 200);
      expect(
        restarted.rows.single.description,
        'Road needs revised test repair',
      );
      await restarted.remove(id);
      await drafts.load();
      expect(drafts.rows, isEmpty);
    },
  );
  test('invalid draft or unknown edit never changes stored data', () async {
    final storage = MemoryStorage();
    final drafts = OfflineDrafts(storage);
    await drafts.load();
    await expectLater(save(drafts, 'short'), throwsArgumentError);
    await expectLater(
      save(drafts, 'Valid test description', id: 'not-found'),
      throwsStateError,
    );
    expect(drafts.rows, isEmpty);
    expect(storage.data, isNull);
  });
  test('failed write does not erase or falsely report saved data', () async {
    final storage = MemoryStorage(), drafts = OfflineDrafts(storage);
    await drafts.load();
    await save(drafts, 'Original test draft');
    final original = storage.data;
    storage.fail = true;
    await expectLater(save(drafts, 'Second test draft'), throwsStateError);
    expect(storage.data, original);
    expect(drafts.rows.single.description, 'Original test draft');
  });
  test('corrupt data fails closed and never resets existing storage', () async {
    final storage = MemoryStorage()..data = 'not valid json';
    final drafts = OfflineDrafts(storage);
    await expectLater(drafts.load(), throwsFormatException);
    await expectLater(
      save(drafts, 'Test report cannot save'),
      throwsStateError,
    );
    expect(storage.data, 'not valid json');
  });
  for (final width in [360.0, 768.0]) {
    testWidgets(
      'offline phone starts, browses, creates a real local draft at width $width',
      (tester) async {
        tester.view.physicalSize = Size(width, 850);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        final semantics = tester.ensureSemantics();
        final storage = MemoryStorage();
        // Read the actual bundled snapshot using real I/O before entering the
        // widget test's virtual clock. The Android integration test exercises
        // the normal asynchronous startup path.
        final snapshot = await tester.runAsync(() async => jsonDecode(
                await rootBundle.loadString('assets/offline/snapshot.json'))
            as Map<String, dynamic>);
        await tester.pumpWidget(OfflinePilot(
            drafts: OfflineDrafts(storage),
            loadSnapshot: () async => snapshot!));
        await tester.pumpAndSettle();
        expect(find.text('PakTransparent Offline'), findsOneWidget);
        expect(find.textContaining('OFFLINE PILOT'), findsOneWidget);
        expect(find.text('Sign in'), findsNothing);
        await tester.ensureVisible(find.text('Browse projects'));
        await tester.tap(find.text('Browse projects'));
        await tester.pumpAndSettle();
        expect(find.text('Public Projects'), findsOneWidget);
        await tester.tap(find.text('Home'));
        await tester.pumpAndSettle();
        await tester.ensureVisible(find.text('New local report'));
        await tester.tap(find.text('New local report'));
        await tester.pumpAndSettle();
        await tester.enterText(
          find.byType(TextFormField),
          'Fictional road test draft',
        );
        await tester.ensureVisible(find.text('Save on phone'));
        await tester.tap(find.text('Save on phone'));
        await tester.pumpAndSettle();
        expect(find.text('Saved locally · Not submitted'), findsOneWidget);
        expect(find.text('Fictional road test draft'), findsOneWidget);
        try {
          expect(find.bySemanticsLabel('Saved locally · Not submitted'),
              findsOneWidget);
          expect(find.bySemanticsLabel('Fictional road test draft'),
              findsOneWidget);
        } finally {
          semantics.dispose();
        }
        expect(storage.data, contains('Fictional road test draft'));
        await tester.ensureVisible(find.text('Delete'));
        await tester.tap(find.text('Delete'));
        await tester.pumpAndSettle();
        await tester.tap(find.widgetWithText(FilledButton, 'Delete'));
        await tester.pumpAndSettle();
        expect(find.text('No local drafts yet'), findsOneWidget);
        await tester.tap(find.text('اردو'));
        await tester.pumpAndSettle();
        expect(find.text('ابھی کوئی مقامی شکایت نہیں'), findsOneWidget);
        expect(
            Directionality.of(
                tester.element(find.text('ابھی کوئی مقامی شکایت نہیں'))),
            TextDirection.rtl);
        expect(tester.takeException(), isNull);
      },
    );
  }
}
