import 'core/theme/app_theme.dart';
import 'package:url_launcher/url_launcher.dart';
import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:image_picker/image_picker.dart';
import 'pilot_explorer.dart';
import 'proposal_desk.dart';
import 'guide.dart';
import 'scan_project.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'account_form.dart';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

void main() => runApp(const CitizenPilot());

class CitizenPilot extends StatefulWidget {
  const CitizenPilot({super.key});

  @override
  State<CitizenPilot> createState() => _CitizenPilotState();
}

class _CitizenPilotState extends State<CitizenPilot> {
  final client = Dio(BaseOptions(
    baseUrl: const String.fromEnvironment('PILOT_URL',
        defaultValue: 'http://localhost:3100'),
    connectTimeout: const Duration(seconds: 10),
    receiveTimeout: const Duration(seconds: 15),
    followRedirects: false,
  ));
  final alias = TextEditingController();
  final otp = TextEditingController();
  final password = TextEditingController();
  final description = TextEditingController();
  Map<String, dynamic>? desk;
  String message = '';
  bool? reachable;
  String get connectionHelp => client.options.baseUrl == 'http://localhost:3100'
      ? tr(
          'Connect this phone to your PC with Connect-PakTransparent.cmd over USB or wireless debugging. Wi-Fi alone cannot reach the local server.',
          'فون کو کمپیوٹر سے یو ایس بی یا وائرلیس ڈیبگنگ کے ذریعے جوڑیں اور Connect-PakTransparent.cmd چلائیں۔')
      : tr(
          'The pilot server is unavailable. Check the server and your connection.',
          'سرور سے رابطہ نہیں ہوا۔ نیٹ ورک اور سرور چیک کریں۔');

  Future<void> checkServer() async {
    final response = await client.get<dynamic>('/health');
    reachable = response.data is Map && response.data['ready'] == true;
    if (reachable != true) message = connectionHelp;
  }

  String token = '';
  bool urdu = false, busy = false, restricted = true;
  int route = 0;
  int page = 3;
  bool official = false, masked = true, reporting = false;
  String section = "all";
  String? selectedProject;
  String? area;
  String feed = 'Latest';
  String severity = 'Low';
  String hazard = 'None reported';

  String tr(String en, String ur) => urdu ? ur : en;
  String label(String key) => urdu
      ? const {
            'Low': 'کم',
            'Moderate': 'درمیانی',
            'High': 'زیادہ',
            'Critical': 'انتہائی اہم',
            'Assigned': 'تفویض شدہ',
            'Acknowledged': 'موصول ہوئی',
            'Investigating': 'زیر تفتیش',
            'In progress': 'کام جاری ہے',
            'Awaiting verification': 'تصدیق کا انتظار',
            'Resolved': 'حل شدہ',
            'Closed': 'بند',
            'Reopen': 'دوبارہ کھولیں',
            'Local road': 'مقامی سڑک',
            'Water supply': 'پانی کی فراہمی',
            'Damaged road': 'خراب سڑک',
            'Sewerage': 'نکاسی آب',
            'Waste collection': 'کچرا اٹھانا',
            'Latest': 'تازہ ترین',
            'Following': 'زیرِ نظر',
            'Critical issues': 'اہم شکایات',
            'Resolved issues': 'حل شدہ شکایات',
            'Most supported': 'زیادہ حمایت',
            'Trending': 'اس ہفتے مقبول',
            'None reported': 'کوئی اطلاع نہیں',
            'Open excavation': 'کھلا گڑھا',
            'Unsafe road surface': 'خطرناک سڑک',
            'Contaminated water': 'آلودہ پانی',
            'Other immediate danger': 'دوسرا فوری خطرہ',
          }[key] ??
          key
      : key;

  @override
  void dispose() {
    for (final c in [alias, password, description, otp]) {
      c.dispose();
    }
    client.close(force: true);
    super.dispose();
  }

  void clearSession() {
    otp.clear();
    desk = null;
    token = '';
    description.clear();
    password.clear();
    alias.clear();
    route = 0;
    area = null;
    page = 3;
    feed = 'Latest';
    restricted = true;
    severity = 'Low';
    hazard = 'None reported';
    message = '';
  }

  Future<Map<String, dynamic>> post(String path,
      [Map<String, dynamic> body = const {}]) async {
    final response = await client.post<Map<String, dynamic>>('/$path',
        data: body,
        options: Options(headers: {'Authorization': 'Bearer $token'}));
    reachable = true;
    return response.data!;
  }

  Future<void> run(Future<void> Function() work) async {
    if (busy) return;
    setState(() {
      busy = true;
      message = '';
    });
    try {
      await work();
    } on DioException catch (e) {
      if (e.response?.statusCode == 401) clearSession();
      final data = e.response?.data;
      reachable = data is Map;
      message = data is Map && data['error'] is String
          ? data['error'] as String
          : desk == null
              ? connectionHelp
              : '$connectionHelp ' +
                  tr('Refresh before resubmitting. Your last change may already be saved.',
                      'دوبارہ بھیجنے سے پہلے تازہ کریں۔');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> account(BuildContext context, AccountAction action) async {
    final departments = <String>{};
    if (desk != null)
      for (final r in desk!['routes'])
        if (r['owner'] != null) departments.add(r['owner']);
    final values = await accountForm(context, action, urdu,
        departments: departments.toList()..sort());
    if (!mounted || values == null) return;
    await run(() async {
      if (action == AccountAction.request) {
        await post('request-access', values);
        await refresh();
      } else {
        await post(
            action == AccountAction.recover ? 'reset-password' : 'password',
            values);
        clearSession();
        message = tr('Password updated. Sign in again.',
            'پاس ورڈ تبدیل ہوگیا۔ دوبارہ داخل ہوں۔');
      }
    });
  }

  Future<void> refresh() async {
    final session = token;
    final result = await post('desk');
    if (!mounted || session != token) return;
    desk = result;
    if (route >= desk!['routes'].length) route = 0;
  }

  Future<void> signIn(bool create) async {
    final body = {
      'name': alias.text.trim(),
      'password': password.text,
      if (official) 'code': otp.text.trim()
    };
    if (create) await post('register', body);
    token = (await post('login', body))['token'];
    otp.clear();
    password.clear();
    await refresh();
  }

  Future<void> reviewReport(BuildContext context) async {
    final selected = desk!['routes'][route];
    if (description.text.trim().length < 10) {
      setState(() => message =
          tr('Write at least 10 characters.', 'کم از کم ۱۰ حروف لکھیں۔'));
      return;
    }
    final confirmed = await showDialog<bool>(
        context: context,
        builder: (dialog) => AlertDialog(
                title: Text(tr('Review & Confirm', 'جائزہ اور تصدیق')),
                scrollable: true,
                content: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                          '${selected["area"]} · ${label(selected["service"])}'),
                      Text('${label(severity)} · ${label(hazard)}'),
                      Text(restricted
                          ? tr('Restricted', 'محدود')
                          : tr('Shared metadata · private notes',
                              'عوامی معلومات · نجی تفصیل')),
                      const Divider(),
                      Text(description.text)
                    ]),
                actions: [
                  TextButton(
                      onPressed: () => Navigator.pop(dialog, false),
                      child: Text(tr('Edit', 'ترمیم'))),
                  FilledButton(
                      onPressed: () => Navigator.pop(dialog, true),
                      child: Text(tr('Submit', 'جمع کریں')))
                ]));
    if (mounted && confirmed == true) await run(submit);
  }

  Future<void> submit() async {
    final r = desk!['routes'][route];
    final result = await post('cases', {
      'area': r['area'],
      'service': r['service'],
      'level': severity,
      'hazard': hazard,
      'description': description.text,
      'private': restricted,
    });
    description.clear();
    restricted = true;
    area = null;
    hazard = 'None reported';
    feed = 'Latest';
    message = '${tr("Tracking ID", "شکایت نمبر")} · ${result["id"]}';
    await refresh();
  }

  Widget picker(String title, String value, ValueChanged<String> changed) =>
      DropdownButtonFormField<String>(
        decoration: InputDecoration(labelText: title),
        initialValue: value,
        items: [
          for (final String s in desk!['levels'])
            DropdownMenuItem(value: s, child: Text(label(s))),
        ],
        onChanged: (s) => changed(s!),
      );

  Future<void> decide(BuildContext context, dynamic c, String action) async {
    String note = '', vote = 'Low';
    final ok = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text(action == 'vote' ? tr('Support', 'حمایت') : label(action)),
        content: action == 'vote'
            ? picker(tr('Severity', 'شدت'), vote, (s) => vote = s)
            : TextField(
                decoration: InputDecoration(
                    labelText:
                        tr('Reason (5+ characters)', 'وجہ (کم از کم ۵ حروف)')),
                onChanged: (s) => note = s,
                maxLength: 1000),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(dialog),
              child: Text(tr('Cancel', 'منسوخ'))),
          FilledButton(
              onPressed: () => Navigator.pop(dialog, true),
              child: Text(tr('Confirm', 'تصدیق'))),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    await run(() async {
      await post(action == 'vote' ? 'vote' : 'action', {
        'id': c['id'],
        'version': c['version'],
        'action': action,
        'note': note,
        'level': vote,
      });
      await refresh();
    });
  }

  Future<void> toggle(dynamic c, String path, bool enabled) => run(() async {
        await post(path, {'id': c['id'], 'enabled': enabled});
        await refresh();
      });

  Future<void> capture(dynamic c, bool video) => run(() async {
        final picker = ImagePicker();
        try {
          final file = video
              ? await picker.pickVideo(
                  source: ImageSource.camera,
                  maxDuration: const Duration(seconds: 10))
              : await picker.pickImage(
                  source: ImageSource.camera, maxWidth: 1600, imageQuality: 80);
          if (file == null) return;
          if (await file.length() > (video ? 12 : 4) * 1024 * 1024) {
            message = tr('Capture too large', 'فائل بہت بڑی ہے');
            return;
          }
          await post('evidence', {
            'id': c['id'],
            'captured': DateTime.now().millisecondsSinceEpoch,
            'content': base64Encode(await file.readAsBytes())
          });
          await refresh();
        } on DioException {
          rethrow;
        } catch (_) {
          message = tr('Camera unavailable', 'کیمرہ دستیاب نہیں');
        }
      });

  List get visible {
    final rows = (desk!['cases'] as List).where((c) {
      if (page == 0 && feed == 'My Reports') return c['mine'] == true;
      if (page == 2) return c['unread'] == true;
      if (area != null && c['area'] != area) return false;
      if (feed == 'Following') return c['following'] == true;
      if (feed == 'Critical issues') return c['priority'] == 'Critical';
      if (feed == 'Resolved issues')
        return ['Resolved', 'Closed'].contains(c['status']);
      return true;
    }).toList();
    if (page == 0 && feed == 'Trending')
      rows.removeWhere((c) => c['recentSupport'] == 0);
    final key = page == 0 && feed == 'Trending'
        ? 'recentSupport'
        : feed == 'Most supported' && page == 0
            ? 'votes'
            : 'updated';
    rows.sort((a, b) => (b[key] as int).compareTo(a[key]));
    return rows;
  }

  String date(int ms) =>
      DateTime.fromMillisecondsSinceEpoch(ms).toString().substring(0, 16);

  Widget report(BuildContext context, dynamic c) => Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child:
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('${label(c["service"])} · ${c["area"]}',
                style: Theme.of(context).textTheme.titleLarge),
            SelectableText(c['id'], textDirection: TextDirection.ltr),
            Text('${label(c["status"])} · ${label(c["priority"])}'),
            Text(
                '${c["owner"]} · ${tr("Due", "آخری تاریخ")} ${date(c["due"])}'),
            if (c['escalated'])
              Text(
                  '${tr("Escalated", "اعلیٰ سطح پر بھیجی گئی")} · ${c["reviewer"]}'),
            Text('${c["reason"]} · ${c["votes"]}'),
            if (c['description'] != null) Text(c['description']),
            if (c['route']?['triage'] == true)
              Text(tr('Service owner under review',
                  'متعلقہ ادارے کا تعین جاری ہے')),
            Text(
                '${c["affected"]} ${tr("also affected", "مزید متاثرہ افراد")}'),
            Wrap(children: [
              if (c['canClaim'] == true)
                TextButton(
                    onPressed: () => run(() async {
                          await post('task', {'id': c['id'], 'claim': true});
                          await refresh();
                        }),
                    child: Text(tr('Assign to me', 'مجھے تفویض کریں'))),
              if (desk!['scope'] == null)
                TextButton(
                    onPressed: () => toggle(c, 'follow', !c['following']),
                    child: Text(c['following']
                        ? tr('Unfollow', 'پیروی ختم کریں')
                        : tr('Follow', 'پیروی کریں'))),
              if (c['canConfirm'])
                TextButton(
                    onPressed: () => toggle(c, 'affected', !c['alsoAffected']),
                    child: Text(c['alsoAffected']
                        ? tr('Withdraw', 'واپس لیں')
                        : tr('Also affected', 'میں بھی متاثر ہوں'))),
              if (c['unread'])
                TextButton(
                    onPressed: () => toggle(c, 'follow', true),
                    child: Text(tr('Mark read', 'پڑھ لیا'))),
              if (c['route']?['related'] != null ||
                  c['route']?['project'] != null ||
                  c['link'] != null)
                TextButton(
                    onPressed: () => open(1),
                    child: Text(c['link']?['scheme'] ??
                        c['route']?['project'] ??
                        tr('Related tender', 'متعلقہ ٹینڈر'))),
            ]),
            if (c['canUpload']) ...[
              Text(tr('Test media only · quarantined on capture',
                  'صرف آزمائشی مواد۔ ریکارڈ ہوتے ہی محفوظ ہو گا۔')),
              Wrap(children: [
                TextButton(
                    onPressed: () => capture(c, false),
                    child: Text(
                        tr('Capture and send photo', 'تصویر لے کر بھیجیں'))),
                TextButton(
                    onPressed: () => capture(c, true),
                    child: Text(
                        tr('Record and send video', 'ویڈیو بنا کر بھیجیں'))),
              ]),
            ],
            for (final receipt in c['receipts'])
              Text(
                  '${receipt["kind"]} · ${tr("Quarantined", "زیر جانچ")} · ${date(receipt["received"])}'),
            if (c['history'].isEmpty)
              for (final h in c['timeline'])
                Text('${date(h["at"])} · ${label(h["kind"])}'),
            for (final h in c['history'])
              Text('${date(h["at"])} · ${label(h["action"])} ${h["note"]}'),
            if (c['canVote'])
              OutlinedButton(
                  onPressed: () => decide(context, c, 'vote'),
                  child: Text(tr('Support', 'حمایت'))),
            for (final String action in c['actions'])
              FilledButton.tonal(
                  onPressed: () => decide(context, c, action),
                  child: Text(label(action))),
          ]),
        ),
      );

  @override
  Widget build(BuildContext context) => MaterialApp(
        theme: AppTheme.lightTheme,
        darkTheme: AppTheme.darkTheme,
        locale: Locale(urdu ? 'ur' : 'en'),
        supportedLocales: const [Locale('en'), Locale('ur')],
        localizationsDelegates: GlobalMaterialLocalizations.delegates,
        home: Builder(
            builder: (context) => Scaffold(
                  bottomNavigationBar: desk == null
                      ? null
                      : NavigationBar(
                          selectedIndex: page,
                          onDestinationSelected: (i) => open(i),
                          destinations: [
                              NavigationDestination(
                                  icon: const Icon(Icons.forum_outlined),
                                  label: tr('Community', 'عوام')),
                              NavigationDestination(
                                  icon: const Icon(
                                      Icons.account_balance_outlined),
                                  label: tr('Money & work', 'بجٹ اور کام')),
                              NavigationDestination(
                                  icon: Badge.count(
                                      count: (desk!['cases'] as List)
                                          .where((c) => c['unread'] == true)
                                          .length,
                                      child: const Icon(
                                          Icons.notifications_outlined)),
                                  label: tr('Updates', 'اطلاعات')),
                              NavigationDestination(
                                  icon: const Icon(Icons.home),
                                  label: tr('Home', 'گھر')),
                              NavigationDestination(
                                  icon: const Icon(Icons.person_outline),
                                  label: tr('Profile', 'پروفائل')),
                            ]),
                  appBar: AppBar(
                      title: desk == null
                          ? null
                          : const FittedBox(child: Text('PakTransparent')),
                      actions: [
                        TextButton(
                            onPressed: () => setState(() => urdu = !urdu),
                            child: Text(urdu ? 'EN' : 'اردو')),
                        if (token.isNotEmpty) ...[
                          IconButton(
                              tooltip: tr('Refresh', 'تازہ کریں'),
                              icon: const Icon(Icons.refresh),
                              onPressed: () => run(refresh)),
                          IconButton(
                              tooltip: tr('Sign out', 'خروج'),
                              icon: const Icon(Icons.logout),
                              onPressed: () => run(() async {
                                    try {
                                      await post('logout');
                                    } finally {
                                      clearSession();
                                    }
                                  })),
                        ],
                      ]),
                  body: Center(
                      child: ConstrainedBox(
                    constraints:
                        BoxConstraints(maxWidth: desk == null ? 480 : 760),
                    child: AbsorbPointer(
                        absorbing: busy,
                        child: ListView(
                          key: ValueKey((page, section, selectedProject)),
                          shrinkWrap: desk == null,
                          padding: EdgeInsets.all(desk == null ? 24 : 16),
                          children: [
                            if (busy) const LinearProgressIndicator(),
                            if (message.isNotEmpty) SelectableText(message),
                            if (desk == null)
                              ...access(context)
                            else if (page == 4) ...[
                              Text(alias.text,
                                  style: Theme.of(context)
                                      .textTheme
                                      .headlineSmall),
                              Text(desk!['scope'] ?? tr('Citizen', 'شہری')),
                              if (desk!['scope'] == null) ...[
                                if (desk!['request'] != null)
                                  Text(
                                      '${tr("Requested", "درخواست")} · ${desk!["request"]["department"]}'),
                                ListTile(
                                    title: Text(tr('Official Access Request',
                                        'سرکاری رسائی کی درخواست')),
                                    onTap: () =>
                                        account(context, AccountAction.request))
                              ],
                              ListTile(
                                  leading: const Icon(Icons.lock_outline),
                                  title: Text(tr(
                                      'Change password', 'پاس ورڈ تبدیل کریں')),
                                  onTap: () =>
                                      account(context, AccountAction.password)),
                              SwitchListTile(
                                  title: Text(tr('Urdu', 'اردو')),
                                  value: urdu,
                                  onChanged: (value) =>
                                      setState(() => urdu = value)),
                            ] else if (page == 3 && desk!['scope'] != null) ...[
                              Wrap(children: [
                                TextButton(
                                    onPressed: () => open(0),
                                    child: Text(tr('Reports inbox', 'شکایات'))),
                                TextButton(
                                    onPressed: () => open(1, view: 'analytics'),
                                    child: Text(tr(
                                        'Financial analytics', 'مالی جائزہ'))),
                                TextButton(
                                    onPressed: () => open(1, view: 'projects'),
                                    child: Text(tr('Progress', 'پیش رفت'))),
                              ]),
                              ExpansionTile(
                                  title: Text(tr('Official Audit Trail',
                                      'سرکاری آڈٹ لاگ')),
                                  children: [
                                    for (final c in desk!['cases'])
                                      for (final event in c['history'])
                                        ListTile(
                                            title: Text(event['action']),
                                            subtitle: Text(
                                                '${c["id"]} · ${date(event["at"])}'))
                                  ]),
                              ProposalDesk(
                                  desk: desk!,
                                  urdu: urdu,
                                  save: (path, body) async {
                                    final session = token;
                                    try {
                                      await post(path, body);
                                      if (!mounted || session != token) return;
                                      await refresh();
                                      if (mounted) setState(() {});
                                    } on DioException catch (e) {
                                      if (mounted &&
                                          session == token &&
                                          e.response?.statusCode == 401) {
                                        setState(clearSession);
                                      }
                                      rethrow;
                                    }
                                  })
                            ] else if (page == 3)
                              ...home(context)
                            else if (page == 1)
                              PublicExplorer(
                                  desk: desk!,
                                  urdu: urdu,
                                  section: section,
                                  selectedProject: selectedProject,
                                  saveProgress: (body) => run(() async {
                                        await post('progress', body);
                                        await refresh();
                                      }))
                            else if (page == 2) ...[
                              if (visible.isEmpty)
                                Text(tr('No unread updates',
                                    'کوئی نئی اطلاع نہیں')),
                              for (final c in visible) report(context, c),
                            ] else ...[
                              Text(
                                  tr('Peshawar · local test reports',
                                      'پشاور · آزمائشی شکایات'),
                                  style:
                                      Theme.of(context).textTheme.titleLarge),
                              ExpansionTile(
                                  title: Text(tr('Explore by locality',
                                      'علاقے کے لحاظ سے دیکھیں')),
                                  children: [
                                    Text(tr(
                                        'Approximate markers for shared reports. No exact locations.',
                                        'صرف عوامی شکایات کے تخمینی مقامات۔')),
                                    LocalityMap(
                                        desk: desk!,
                                        select: (name) =>
                                            setState(() => area = name)),
                                    Wrap(children: [
                                      for (final name
                                          in (desk!['routes'] as List)
                                              .map((r) => r['area'])
                                              .toSet())
                                        ChoiceChip(
                                            label: Text(name),
                                            selected: area == name,
                                            onSelected: (on) => setState(
                                                () => area = on ? name : null)),
                                    ]),
                                  ]),
                              if (desk!['scope'] == null &&
                                  desk!['routes'].isNotEmpty)
                                ExpansionTile(
                                  initiallyExpanded: reporting,
                                  title: Text(
                                      tr('Report an issue', 'شکایت درج کریں')),
                                  children: [
                                    DropdownButton<int>(
                                      isExpanded: true,
                                      value: route,
                                      items: [
                                        for (final entry
                                            in (desk!['routes'] as List)
                                                .asMap()
                                                .entries)
                                          DropdownMenuItem(
                                              value: entry.key,
                                              child: Text(
                                                  '${entry.value["area"]} · ${label(entry.value["service"])}',
                                                  overflow:
                                                      TextOverflow.ellipsis)),
                                      ],
                                      onChanged: (v) =>
                                          setState(() => route = v!),
                                    ),
                                    picker(tr('Severity', 'شدت'), severity,
                                        (s) => setState(() => severity = s)),
                                    DropdownButtonFormField<String>(
                                      key: ValueKey(hazard),
                                      initialValue: hazard,
                                      isExpanded: true,
                                      decoration: InputDecoration(
                                          labelText: tr(
                                              'Immediate risk · test only',
                                              'فوری خطرہ · صرف آزمائش')),
                                      items: [
                                        for (final String h in desk!['hazards'])
                                          DropdownMenuItem(
                                              value: h, child: Text(label(h)))
                                      ],
                                      onChanged: (h) =>
                                          setState(() => hazard = h!),
                                    ),
                                    TextField(
                                        controller: description,
                                        maxLines: 3,
                                        maxLength: 1500,
                                        decoration: InputDecoration(
                                            labelText: tr(
                                                'Description (10+ characters)',
                                                'تفصیل (کم از کم ۱۰ حروف)'))),
                                    SwitchListTile(
                                        value: restricted,
                                        title: Text(tr(
                                            'Restrict to me and assigned desks',
                                            'صرف میرے اور متعلقہ دفاتر کے لیے')),
                                        subtitle: Text(tr(
                                            'Turn off to share issue metadata for voting.',
                                            'ووٹنگ کے لیے بنیادی معلومات دکھانے کو بند کریں۔')),
                                        onChanged: (v) =>
                                            setState(() => restricted = v)),
                                    FilledButton(
                                        onPressed: () => reviewReport(context),
                                        child: Text(tr('Review report',
                                            'شکایت کا جائزہ'))),
                                  ],
                                ),
                              if (area != null)
                                InputChip(
                                    label: Text(area!),
                                    onDeleted: () =>
                                        setState(() => area = null)),
                              Wrap(spacing: 6, children: [
                                for (final key in [
                                  'Latest',
                                  'My Reports',
                                  'Trending',
                                  'Following',
                                  'Critical issues',
                                  'Resolved issues',
                                  'Most supported'
                                ])
                                  ChoiceChip(
                                      label: Text(label(key)),
                                      selected: feed == key,
                                      onSelected: (_) =>
                                          setState(() => feed = key)),
                              ]),
                              if (visible.isEmpty)
                                Text(tr('No matching reports',
                                    'کوئی متعلقہ شکایت نہیں')),
                              for (final c in visible) report(context, c),
                            ],
                          ],
                        )),
                  )),
                )),
      );

  void open(int i,
          {String view = 'all',
          String? project,
          bool report = false,
          bool mine = false}) =>
      setState(() {
        page = i;
        section = view;
        selectedProject = project;
        reporting = report;
        if (i == 0) {
          area = null;
          feed = mine ? 'My Reports' : 'Latest';
        }
      });
  List<Widget> access(BuildContext context) {
    final theme = Theme.of(context);
    return [
      Icon(Icons.account_balance, size: 72, color: theme.colorScheme.primary),
      const SizedBox(height: 16),
      Text('PakTransparent',
          textAlign: TextAlign.center,
          style: theme.textTheme.headlineMedium?.copyWith(
              fontWeight: FontWeight.bold, color: theme.colorScheme.primary)),
      Text(tr('Pakistan Public Budget Tracker', 'پاکستان کا عوامی بجٹ'),
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 14, color: Colors.grey)),
      TextButton.icon(
          icon: const Icon(Icons.offline_bolt_outlined),
          onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(
              builder: (_) => OfflineBudget(urdu: urdu))),
          label:
              Text(tr('Explore public budgets offline', 'آف لائن بجٹ دیکھیں'))),
      OutlinedButton.icon(
          onPressed: busy ? null : () => run(checkServer),
          icon:
              Icon(reachable == true ? Icons.cloud_done_outlined : Icons.sync),
          label: Text(reachable == true
              ? tr('Server connected · Check again',
                  'رابطہ ہو گیا · دوبارہ چیک کریں')
              : tr('Check server connection', 'سرور سے رابطہ چیک کریں'))),
      if (reachable == null)
        Text(
            tr('Sign-in requires a connection to the pilot PC.',
                'داخلے کے لیے کمپیوٹر سے رابطہ ضروری ہے۔'),
            textAlign: TextAlign.center,
            style: theme.textTheme.bodySmall),
      const SizedBox(height: 12),
      SegmentedButton<bool>(
          showSelectedIcon: false,
          segments: [
            ButtonSegment(
                value: false,
                icon: const Icon(Icons.person),
                label: Text(tr('Citizen Portal', 'شہری پورٹل'))),
            ButtonSegment(
                value: true,
                icon: const Icon(Icons.badge),
                label: Text(tr('Government Official', 'سرکاری اہلکار')))
          ],
          selected: {official},
          onSelectionChanged: (v) => setState(() {
                official = v.first;
                otp.clear();
                password.clear();
              })),
      const SizedBox(height: 24),
      if (official)
        ElevatedButton(
            onPressed: () => run(() async {
                  if (!await launchUrl(Uri.parse(client.options.baseUrl),
                      mode: LaunchMode.externalApplication))
                    message = 'Could not open the officer desk.';
                }),
            child:
                Text(tr('Open government web portal', 'سرکاری پورٹل کھولیں'))),
      ...[
        TextField(
            controller: alias,
            decoration: InputDecoration(
                prefixIcon: const Icon(Icons.person_outline),
                labelText: tr('Alias (a-z, 0-9, _, -)', 'عرف (انگریزی)'))),
        const SizedBox(height: 16),
        TextField(
            controller: password,
            obscureText: masked,
            decoration: InputDecoration(
                prefixIcon: const Icon(Icons.lock_outline),
                suffixIcon: IconButton(
                    onPressed: () => setState(() => masked = !masked),
                    icon:
                        Icon(masked ? Icons.visibility_off : Icons.visibility)),
                labelText: tr('Password (12+ characters)',
                    'پاس ورڈ (کم از کم ۱۲ حروف)'))),
        if (official)
          TextField(
              controller: otp,
              keyboardType: TextInputType.number,
              maxLength: 6,
              decoration: InputDecoration(
                  labelText: tr('Authenticator code', 'تصدیقی کوڈ'))),
        const SizedBox(height: 24),
        ElevatedButton(
            onPressed: () => run(() => signIn(false)),
            child: Text(tr('Sign in', 'داخل ہوں'))),
        if (!official)
          TextButton(
              onPressed: () => run(() => signIn(true)),
              child: Text(tr('Create citizen account', 'شہری اکاؤنٹ بنائیں')))
      ],
      if (!official)
        TextButton(
            onPressed: () => account(context, AccountAction.recover),
            child: Text(tr('Forgot password?', 'پاس ورڈ بھول گئے؟'))),
      TextButton(
          onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(
              builder: (_) => WelcomeGuide(urdu: urdu))),
          child: Text(tr('How it works', 'رہنمائی'))),
      Text(
          tr('Local pilot only. Use fictional details.',
              'صرف آزمائش کے لیے۔ فرضی معلومات استعمال کریں۔'),
          textAlign: TextAlign.center,
          style: theme.textTheme.bodySmall)
    ];
  }

  List<Widget> home(BuildContext context) {
    final theme = Theme.of(context).textTheme;
    final federal = desk!['finance']['federal'];
    final rows = federal['rows'] as List;
    final actions = [
      _QuickActionCard(
          icon: Icons.search,
          title: tr('Browse Projects', 'منصوبے'),
          color: const Color(0xFF014D35),
          onTap: () => open(1, view: 'projects')),
      _QuickActionCard(
          icon: Icons.report_problem,
          title: tr('Report Issue', 'شکایت درج کریں'),
          color: const Color(0xFF014D35),
          onTap: () => open(0, report: true)),
      _QuickActionCard(
          icon: Icons.list_alt,
          title: tr('My Reports', 'میری شکایات'),
          color: const Color(0xFF014D35),
          onTap: () => open(0, mine: true)),
      _QuickActionCard(
          icon: Icons.analytics,
          title: tr('Analytics', 'تجزیہ'),
          color: const Color(0xFF014D35),
          onTap: () => open(1, view: 'analytics')),
      _QuickActionCard(
          icon: Icons.compare_arrows,
          title: tr('Compare', 'موازنہ'),
          color: const Color(0xFF014D35),
          onTap: () => open(1, view: 'compare')),
      _QuickActionCard(
          icon: Icons.auto_awesome,
          title: tr('Insights', 'جائزہ'),
          color: const Color(0xFF014D35),
          onTap: () => open(1, view: 'insights'))
    ];
    return [
      Align(
          alignment: AlignmentDirectional.centerEnd,
          child: IconButton(
              tooltip: tr('Scan project', 'منصوبے کا کوڈ'),
              icon: const Icon(Icons.qr_code_scanner),
              onPressed: () async {
                final session = token;
                final id = await Navigator.push<String>(
                    context,
                    MaterialPageRoute(
                        builder: (_) => ScanProject(urdu: urdu, ids: [
                              for (final p in desk!['finance']['federal']
                                  ['projects'])
                                p['id'],
                              if (desk!['procurement'] != null)
                                desk!['procurement']['id'],
                              for (final s in desk!['schemes']) s['id']
                            ])));
                if (mounted && session == token && id != null)
                  open(1, view: 'projects', project: id);
              })),
      Text(tr('Welcome, ', 'خوش آمدید، ') + alias.text,
          style: theme.headlineSmall?.copyWith(fontWeight: FontWeight.bold)),
      Text(tr('Track public spending in Peshawar',
          'پشاور میں عوامی اخراجات دیکھیں')),
      const SizedBox(height: 16),
      if (rows.isNotEmpty)
        _AllocationSummary(
          allocated: rows.first['allocated'],
          spent: rows.first['spent'],
          period: federal['period'],
          urdu: urdu,
        ),
      const SizedBox(height: 12),
      for (int i in [0, 3])
        Row(children: [
          for (final a in actions.skip(i).take(3)) Expanded(child: a)
        ]),
      const SizedBox(height: 24),
      Row(children: [
        Expanded(
            child: Text(tr('Tracked Public Projects', 'عوامی منصوبے'),
                style:
                    theme.titleMedium?.copyWith(fontWeight: FontWeight.bold))),
        TextButton(
            onPressed: () => open(1, view: 'projects'),
            child: Text(tr('View All', 'تمام دیکھیں')))
      ]),
      for (final p in (desk!['finance']['federal']['projects'] as List).take(5))
        Card(
            child: ListTile(
                leading: CircleAvatar(
                    backgroundColor: Colors.blue.shade100,
                    child:
                        Icon(Icons.construction, color: Colors.blue.shade900)),
                title: Text(p['title']),
                subtitle: Text(p['id']),
                trailing: const Icon(Icons.arrow_forward_ios, size: 14),
                onTap: () => open(1, view: 'projects', project: p['id'])))
    ];
  }
}

class OfflineBudget extends StatefulWidget {
  const OfflineBudget({super.key, required this.urdu});
  final bool urdu;
  @override
  State<OfflineBudget> createState() => _OfflineBudgetState();
}

class _OfflineBudgetState extends State<OfflineBudget> {
  final snapshot = rootBundle
      .loadString('assets/public.json')
      .then((s) => jsonDecode(s) as JsonMap);
  int index = 0;
  @override
  Widget build(BuildContext context) {
    final labels = widget.urdu
        ? ['منصوبے', 'بجٹ', 'موازنہ']
        : ['Projects', 'Budget', 'Compare'];
    return Scaffold(
        appBar: AppBar(
            title:
                Text(widget.urdu ? 'آف لائن بجٹ' : 'Offline public records')),
        bottomNavigationBar: NavigationBar(
            selectedIndex: index,
            onDestinationSelected: (v) => setState(() => index = v),
            destinations: [
              for (int i = 0; i < 3; i++)
                NavigationDestination(
                    icon: Icon([
                      Icons.apartment,
                      Icons.analytics_outlined,
                      Icons.compare_arrows
                    ][i]),
                    label: labels[i])
            ]),
        body: FutureBuilder<JsonMap>(
            future: snapshot,
            builder: (context, result) {
              if (result.hasError)
                return const Center(child: Text('Public records unavailable.'));
              if (!result.hasData)
                return const Center(child: CircularProgressIndicator());
              final data = result.data!,
                  federal = data['finance']['federal'],
                  total = federal['rows'][0];
              return SingleChildScrollView(
                  key: ValueKey(index),
                  padding: const EdgeInsets.all(16),
                  child: Center(
                      child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 760),
                          child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Text(widget.urdu
                                    ? 'محفوظ شدہ ریکارڈ · تازہ معلومات کے لیے سرور درکار ہے'
                                    : 'Bundled snapshot · Sign in to the server for live updates'),
                                const SizedBox(height: 12),
                                _AllocationSummary(
                                    allocated: total['allocated'],
                                    spent: total['spent'],
                                    period: federal['period'],
                                    urdu: widget.urdu),
                                const SizedBox(height: 20),
                                PublicExplorer(
                                    desk: data,
                                    urdu: widget.urdu,
                                    section: [
                                      'projects',
                                      'analytics',
                                      'compare'
                                    ][index])
                              ]))));
            }));
  }
}

class _AllocationSummary extends StatelessWidget {
  const _AllocationSummary(
      {required this.allocated,
      required this.spent,
      required this.period,
      required this.urdu});
  final num allocated, spent;
  final String period;
  final bool urdu;

  String amount(num value) => 'PKR ${(value / 1e9).toStringAsFixed(2)}B';

  @override
  Widget build(BuildContext context) {
    final ratio = allocated > 0 ? spent / allocated : null;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
          color: const Color(0xFF014D35),
          borderRadius: BorderRadius.circular(16)),
      child: DefaultTextStyle(
        style: const TextStyle(color: Colors.white, fontSize: 14, height: 1.5),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(urdu ? 'وفاقی ترقیاتی بجٹ' : 'Federal PSDP allocation'),
          Text(amount(allocated),
              textDirection: TextDirection.ltr,
              style:
                  const TextStyle(fontSize: 28, fontWeight: FontWeight.bold)),
          if (ratio != null) ...[
            const SizedBox(height: 8),
            LinearProgressIndicator(
                value: ratio.clamp(0.0, 1.0).toDouble(),
                backgroundColor: Colors.white24,
                color: const Color(0xFFC6A15B),
                minHeight: 8,
                borderRadius: BorderRadius.circular(8)),
            const SizedBox(height: 8),
            Text('${(100 * ratio).toStringAsFixed(1)}% · $period'),
          ],
          Text('${urdu ? "کل اخراجات" : "Expenditure"} · ${amount(spent)}'),
          Text(
              '${urdu ? "باقی مختص رقم" : "Remaining"} · ${amount(allocated - spent)}'),
        ]),
      ),
    );
  }
}

class _QuickActionCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final Color color;
  final VoidCallback onTap;

  const _QuickActionCard({
    required this.icon,
    required this.title,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.12),
                  shape: BoxShape.circle,
                ),
                child: Icon(icon, size: 24, color: color),
              ),
              const SizedBox(height: 8),
              Text(
                title,
                style:
                    const TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
