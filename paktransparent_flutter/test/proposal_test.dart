import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:paktransparent/proposal_desk.dart';

void main() {
  for (final width in [360.0, 768.0, 1440.0]) {
    testWidgets('Department submits a scoped proposal at $width',
        (tester) async {
      tester.view.physicalSize = Size(width, 850);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      Map<String, dynamic>? sent;
      await tester.pumpWidget(MaterialApp(
          home: Scaffold(
              body: SingleChildScrollView(
                  child: ProposalDesk(
                      desk: const {
            'scope': 'Works',
            'routes': [
              {'owner': 'Works', 'area': 'Town', 'service': 'Roads'}
            ],
            'proposals': []
          },
                      urdu: false,
                      save: (path, body) async {
                        expect(path, 'proposal');
                        sent = body;
                      })))));
      Future<void> tap(String title) async {
        await tester.ensureVisible(find.text(title));
        await tester.tap(find.text(title));
        await tester.pumpAndSettle();
      }

      await tap('Create');
      await tap('Continue');
      expect(find.text('Check this field'), findsNWidgets(2));
      for (final values in [
        {'title': 'Test proposal', 'description': 'Example road improvements'},
        {'budget': '2500', 'fund': 'District'},
        {
          'start': '2027-01-01',
          'deadline': '2027-05-01',
          'contractor': 'Example contractor'
        },
        {'reference': 'Test reference'}
      ]) {
        for (final pair in values.entries) {
          await tester.enterText(find.byKey(ValueKey(pair.key)), pair.value);
        }
        await tap('Continue');
      }
      expect(find.text('Confirm Project Proposal'), findsOneWidget);
      await tap('Submit proposal');
      expect(sent?['budget'], 2500);
      expect(sent?['area'], 'Town');
      expect(sent?['service'], 'Roads');
      expect(tester.takeException(), isNull);
    });
  }
}
