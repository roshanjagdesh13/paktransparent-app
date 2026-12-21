import 'dart:convert';
import 'dart:io';
import 'package:dio/dio.dart';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:paktransparent/pilot.dart';
import 'package:paktransparent/pilot_explorer.dart';
import 'package:paktransparent/scan_project.dart';

void main() {
  testWidgets('Disconnected pilot explains setup and can reconnect',
      (tester) async {
    await tester.pumpWidget(const CitizenPilot());
    final dynamic state = tester.state(find.byType(CitizenPilot));
    var online = false;
    (state.client as Dio).interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) {
        expect(options.path, '/health');
        if (online) {
          handler.resolve(
              Response(requestOptions: options, data: {'ready': true}));
        } else {
          handler.reject(DioException(
              requestOptions: options, type: DioExceptionType.connectionError));
        }
      },
    ));
    for (final connected in [false, true]) {
      online = connected;
      await tester.tap(find.text('Check server connection'));
      await tester.pumpAndSettle();
      expect(find.textContaining('Connect-PakTransparent.cmd'),
          connected ? findsNothing : findsOneWidget);
    }
    expect(find.textContaining('Server connected'), findsOneWidget);
  });
  testWidgets('Manual scanner accepts only a listed project', (tester) async {
    String? selected;
    await tester.pumpWidget(
        MaterialApp(home: Scaffold(body: Builder(builder: (context) {
      return TextButton(
          onPressed: () async {
            selected = await Navigator.push<String>(
                context,
                MaterialPageRoute(
                    builder: (_) =>
                        const ScanProject(ids: ['ABC-12'], urdu: false)));
          },
          child: const Text('Scan'));
    }))));
    await tester.tap(find.text('Scan'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'unknown');
    await tester.tap(find.text('Find project'));
    await tester.pumpAndSettle();
    expect(find.text('No matching project ID'), findsOneWidget);
    expect(selected, isNull);
    await tester.enterText(find.byType(TextField), ' abc-12 ');
    await tester.tap(find.text('Find project'));
    await tester.pumpAndSettle();
    expect(selected, 'ABC-12');
  });
  testWidgets('Bundled public budget runs without a server', (tester) async {
    await tester
        .pumpWidget(const MaterialApp(home: OfflineBudget(urdu: false)));
    await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 150)));
    await tester.pumpAndSettle();
    expect(find.text('Public Projects'), findsOneWidget);
    expect(find.textContaining('Northern Bypass'), findsOneWidget);
    await tester.tap(find.text('Compare'));
    await tester.pumpAndSettle();
    expect(find.textContaining('November'), findsWidgets);
    expect(tester.takeException(), isNull);
  });
  testWidgets('Guide returns to login, recovery requires the local code',
      (tester) async {
    await tester.pumpWidget(const CitizenPilot());
    Future<void> tap(String label) async {
      await Scrollable.ensureVisible(tester.element(find.text(label)),
          alignment: 0.5);
      await tester.pumpAndSettle();
      await tester.tap(find.text(label));
      await tester.pumpAndSettle();
    }

    await tester.dragUntilVisible(find.text('How it works'),
        find.byType(ListView), const Offset(0, -200));
    await tap('How it works');
    await tap('Continue to Onboarding');
    expect(find.text('Know Where Your Money Goes'), findsOneWidget);
    await tap('Next');
    expect(find.text('Track Every Project'), findsOneWidget);
    await tap('Next');
    await tap('Get Started');
    await tap('Forgot password?');
    await tap('Continue');
    expect(find.text('Minimum 32 characters'), findsOneWidget);
    await tap('Cancel');
    expect(tester.takeException(), isNull);
  });
  for (final width in [360.0, 768.0, 1440.0]) {
    testWidgets('Original portal and home at width $width', (tester) async {
      tester.view.physicalSize = Size(width, 850);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await tester.pumpWidget(const CitizenPilot());
      expect(find.byIcon(Icons.account_balance), findsOneWidget);
      await tester.tap(find.text('Government Official'));
      await tester.pumpAndSettle();
      expect(find.text('Open government web portal'), findsOneWidget);
      await tester.tap(find.text('Citizen Portal'));
      await tester.pumpAndSettle();
      final dynamic state = tester.state(find.byType(CitizenPilot));
      state.desk = <String, dynamic>{
        'cases': [],
        'routes': [
          {'area': 'Peshawar urban service area', 'service': 'Sewerage'}
        ],
        'region': {'anchors': []},
        'levels': ['Low', 'Critical'],
        'hazards': ['None reported', 'Open excavation'],
        'schemes': [],
        'finance': {
          'rows': [],
          'federal': {'projects': [], 'period': 'Test', 'rows': []}
        }
      };
      state.token = 'fixture';
      state.open(3);
      await tester.pumpAndSettle();
      expect(find.text('Browse Projects'), findsOneWidget);
      await tester.tap(find.text('Compare'));
      await tester.pumpAndSettle();
      expect(find.text('Test'), findsOneWidget);
      await tester.tap(find.text('Home'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Insights'));
      await tester.pumpAndSettle();
      expect(find.text('No measurements supplied.'), findsOneWidget);
      state.open(0, report: true);
      await tester.pumpAndSettle();
      expect(find.text('Report an issue'), findsOneWidget);
      await tester.ensureVisible(find.byType(SwitchListTile));
      await tester.tap(find.byType(SwitchListTile));
      await tester.pumpAndSettle();
      expect(state.restricted, isFalse);
      state.open(0, mine: true);
      await tester.pumpAndSettle();
      expect(state.feed, 'My Reports');
      state.open(2);
      await tester.pumpAndSettle();
      expect(find.text('No unread updates'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets(
      'Budget explorer reads the backend programme and distinguishes estimates',
      (tester) async {
    final response = await tester.runAsync(() => Process.run(
        'node',
        [
          '--input-type=module',
          '-e',
          "import {finance,procurement} from './peshawar.mjs'; console.log(JSON.stringify({finance,procurement,schemes:[]}))"
        ],
        workingDirectory: '../paktransparent-backend',
        stdoutEncoding: utf8));
    expect(response!.exitCode, 0, reason: response.stderr.toString());
    final desk = jsonDecode(response.stdout as String) as JsonMap;
    await tester.pumpWidget(MaterialApp(
        home: Scaffold(
            body: SingleChildScrollView(
      child: PublicExplorer(desk: desk, urdu: false),
    ))));
    expect(find.textContaining('19,790,000'), findsOneWidget);
    await tester.tap(find.textContaining('Northern Bypass'));
    await tester.pumpAndSettle();
    expect(
        find.textContaining('Allocation · PKR 1,000,000,000'), findsOneWidget);
    expect(
        find.text('Current expenditure and progress unknown.'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Sign-in toggles Urdu and reading direction on a phone',
      (tester) async {
    tester.view.physicalSize = const Size(360, 780);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(const CitizenPilot());
    expect(find.text('Sign in'), findsOneWidget);
    await tester.tap(find.text('اردو'));
    await tester.pumpAndSettle();
    expect(find.text('داخل ہوں'), findsOneWidget);
    expect(Directionality.of(tester.element(find.text('داخل ہوں'))),
        TextDirection.rtl);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Only shared reports contribute to the map', (tester) async {
    String? chosen;
    await tester.pumpWidget(MaterialApp(
        home: Scaffold(
            body: LocalityMap(
      desk: const {
        'region': {
          'anchors': [
            ['Mathra', 34.1, 71.48]
          ]
        },
        'cases': [
          {'area': 'Mathra', 'private': false},
          {'area': 'Mathra', 'private': true}
        ]
      },
      select: (value) => chosen = value,
    ))));
    await tester.tap(find.text('Mathra · 1'));
    expect(chosen, 'Mathra');
  });
}
