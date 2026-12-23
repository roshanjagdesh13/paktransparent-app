import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import 'core/theme/app_theme.dart';
import 'offline_store.dart';
import 'pilot_explorer.dart';

void main() =>
    runApp(OfflinePilot(drafts: OfflineDrafts(DeviceDraftStorage())));

class OfflinePilot extends StatefulWidget {
  const OfflinePilot({super.key, required this.drafts, this.loadSnapshot});
  final OfflineDrafts drafts;
  final Future<Map<String, dynamic>> Function()? loadSnapshot;
  @override
  State<OfflinePilot> createState() => _OfflinePilotState();
}

class _OfflinePilotState extends State<OfflinePilot> {
  Map<String, dynamic>? desk;
  bool urdu = false, busy = true;
  String? error;
  int page = 0;
  String section = 'projects';
  String? selectedProject;
  String t(String en, String ur) => urdu ? ur : en;
  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    setState(() {
      busy = true;
      error = null;
    });
    try {
      final result = await (widget.loadSnapshot?.call() ??
          rootBundle
              .loadString('assets/offline/snapshot.json')
              .then((s) => jsonDecode(s) as Map<String, dynamic>));
      await widget.drafts.load();
      if (mounted) setState(() => desk = result);
    } catch (_) {
      if (mounted)
        setState(
          () => error = 'Unable to open local data. No data was erased.',
        );
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  void open(int p, {String view = 'projects', String? project}) => setState(() {
        page = p;
        section = view;
        selectedProject = project;
      });
  Future<void> edit(BuildContext context, [LocalDraft? draft]) async {
    final routes = List<Map<String, dynamic>>.from(desk!['routes']);
    int route = 0;
    if (draft != null) {
      final found = routes.indexWhere(
        (r) => r['area'] == draft.area && r['service'] == draft.service,
      );
      if (found >= 0) route = found;
    }
    String level = draft?.level ?? 'Low';
    String description = draft?.description ?? '';
    final form = GlobalKey<FormState>();
    final saved = await showDialog<bool>(
      context: context,
      builder: (dialog) => StatefulBuilder(
        builder: (context, update) => AlertDialog(
          scrollable: true,
          title: Text(
            draft == null
                ? t('New local report', 'نئی مقامی شکایت')
                : t('Edit local report', 'مقامی شکایت میں ترمیم'),
          ),
          content: Form(
            key: form,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  t(
                    'Practice only. Nothing is sent to a government office. Do not include personal details.',
                    'صرف مشق۔ کسی سرکاری دفتر کو نہیں بھیجا جائے گا۔ ذاتی معلومات درج نہ کریں۔',
                  ),
                ),
                DropdownButtonFormField<int>(
                  initialValue: route,
                  isExpanded: true,
                  decoration: InputDecoration(
                    labelText: t('Area / service', 'علاقہ / خدمت'),
                  ),
                  items: [
                    for (int i = 0; i < routes.length; i++)
                      DropdownMenuItem(
                        value: i,
                        child: Text(
                          '${routes[i]['area']} · ${routes[i]['service']}',
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                  ],
                  onChanged: (v) => update(() => route = v!),
                ),
                DropdownButtonFormField<String>(
                  initialValue: level,
                  decoration: InputDecoration(labelText: t('Severity', 'شدت')),
                  items: [
                    for (final v in OfflineDrafts.levels)
                      DropdownMenuItem(value: v, child: Text(v)),
                  ],
                  onChanged: (v) => update(() => level = v!),
                ),
                TextFormField(
                  initialValue: description,
                  onChanged: (v) => description = v,
                  maxLength: 1500,
                  maxLines: 4,
                  decoration: InputDecoration(
                    labelText: t('Description', 'تفصیل'),
                  ),
                  validator: (v) => (v ?? '').trim().length < 10
                      ? t(
                          'Enter at least 10 characters',
                          'کم از کم ۱۰ حروف لکھیں',
                        )
                      : null,
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialog, false),
              child: Text(t('Cancel', 'منسوخ')),
            ),
            FilledButton(
              onPressed: () {
                if (form.currentState!.validate()) Navigator.pop(dialog, true);
              },
              child: Text(t('Save on phone', 'فون پر محفوظ کریں')),
            ),
          ],
        ),
      ),
    );
    if (!mounted || saved != true) return;
    await change(
      () => widget.drafts.save(
        id: draft?.id,
        route: routes[route],
        level: level,
        description: description,
      ),
    );
  }

  Future<void> change(Future<void> Function() work) async {
    if (busy) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await work();
      if (mounted) open(2);
    } catch (_) {
      if (mounted)
        setState(
          () => error =
              'Could not save local draft. Existing drafts were not erased.',
        );
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> delete(BuildContext context, LocalDraft draft) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text(t('Delete this local draft?', 'یہ مقامی شکایت حذف کریں؟')),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog, false),
            child: Text(t('Cancel', 'منسوخ')),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialog, true),
            child: Text(t('Delete', 'حذف کریں')),
          ),
        ],
      ),
    );
    if (ok == true && mounted)
      await change(() => widget.drafts.remove(draft.id));
  }

  @override
  Widget build(BuildContext context) => MaterialApp(
        theme: AppTheme.lightTheme,
        darkTheme: AppTheme.darkTheme,
        locale: Locale(urdu ? 'ur' : 'en'),
        supportedLocales: const [Locale('en'), Locale('ur')],
        localizationsDelegates: GlobalMaterialLocalizations.delegates,
        home: Builder(
          builder: (context) => Scaffold(
            appBar: AppBar(
              title: const Text('PakTransparent Offline'),
              actions: [
                TextButton(
                  onPressed: () => setState(() => urdu = !urdu),
                  child: Text(urdu ? 'EN' : 'اردو'),
                ),
              ],
            ),
            bottomNavigationBar: desk == null
                ? null
                : NavigationBar(
                    selectedIndex: page,
                    onDestinationSelected: busy ? null : (i) => open(i),
                    destinations: [
                      NavigationDestination(
                        icon: const Icon(Icons.home),
                        label: t('Home', 'گھر'),
                      ),
                      NavigationDestination(
                        icon: const Icon(Icons.account_balance),
                        label: t('Money & work', 'بجٹ اور کام'),
                      ),
                      NavigationDestination(
                        icon: const Icon(Icons.list_alt),
                        label: t('My drafts', 'میری شکایات'),
                      ),
                      NavigationDestination(
                        icon: const Icon(Icons.info_outline),
                        label: t('About', 'معلومات'),
                      ),
                    ],
                  ),
            body: SafeArea(
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 760),
                  child: ListView(
                    key: ValueKey((page, section, selectedProject)),
                    padding: const EdgeInsets.all(16),
                    children: [
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Text(
                            t(
                              'OFFLINE PILOT · Public-document snapshot. Reports remain on this phone; no official submission or live updates.',
                              'آف لائن آزمائش۔ عوامی دستاویزات کا محفوظ نسخہ۔ شکایات صرف فون پر رہتی ہیں؛ سرکاری طور پر جمع نہیں ہوتیں۔',
                            ),
                          ),
                        ),
                      ),
                      if (busy) const LinearProgressIndicator(),
                      if (error != null) ...[
                        Text(error!),
                        TextButton(
                          onPressed: busy ? null : load,
                          child: Text(t('Retry', 'دوبارہ کوشش')),
                        ),
                      ],
                      if (desk != null) ...[
                        if (page == 0) ...home(context),
                        if (page == 1) ...[
                          Wrap(
                            spacing: 6,
                            children: [
                              for (final v in [
                                'projects',
                                'analytics',
                                'compare',
                                'insights',
                              ])
                                ChoiceChip(
                                  label: Text(v),
                                  selected: section == v,
                                  onSelected:
                                      busy ? null : (_) => open(1, view: v),
                                ),
                            ],
                          ),
                          PublicExplorer(
                            desk: desk!,
                            urdu: urdu,
                            section: section,
                            selectedProject: selectedProject,
                          ),
                        ],
                        if (page == 2) ...[
                          FilledButton.icon(
                            onPressed: busy ? null : () => edit(context),
                            icon: const Icon(Icons.add),
                            label:
                                Text(t('New local report', 'نئی مقامی شکایت')),
                          ),
                          if (widget.drafts.rows.isEmpty)
                            Text(
                              t(
                                'No local drafts yet',
                                'ابھی کوئی مقامی شکایت نہیں',
                              ),
                            ),
                          for (final d in widget.drafts.rows)
                            Card(
                              child: Semantics(
                                container: true,
                                explicitChildNodes: true,
                                child: Padding(
                                  padding: const EdgeInsets.all(16),
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        '${d.service} · ${d.area}',
                                        style: Theme.of(context)
                                            .textTheme
                                            .titleLarge,
                                      ),
                                      // Explicit accessibility boundaries prevent
                                      // SelectableText's editing semantics from swallowing
                                      // sibling report status and description in Android.
                                      Semantics(
                                        container: true,
                                        excludeSemantics: true,
                                        label: t(
                                          'Saved locally · Not submitted',
                                          'مقامی طور پر محفوظ · جمع نہیں ہوئی',
                                        ),
                                        child: Text(
                                          t(
                                            'Saved locally · Not submitted',
                                            'مقامی طور پر محفوظ · جمع نہیں ہوئی',
                                          ),
                                        ),
                                      ),
                                      SelectableText(d.id),
                                      Text('${d.level} · ${d.owner}'),
                                      Semantics(
                                        container: true,
                                        excludeSemantics: true,
                                        label: d.description,
                                        child: Text(d.description),
                                      ),
                                      Text(
                                        DateTime.fromMillisecondsSinceEpoch(
                                                d.updated)
                                            .toLocal()
                                            .toString()
                                            .substring(0, 16),
                                      ),
                                      Wrap(
                                        children: [
                                          TextButton(
                                            onPressed: busy
                                                ? null
                                                : () => edit(context, d),
                                            child: Text(t('Edit', 'ترمیم')),
                                          ),
                                          TextButton(
                                            onPressed: busy
                                                ? null
                                                : () => delete(context, d),
                                            child:
                                                Text(t('Delete', 'حذف کریں')),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                        ],
                        if (page == 3) ...[
                          Text(
                            t(
                              'Pakistan Transparent · Offline edition',
                              'پاکستان ٹرانسپیرنٹ · آف لائن',
                            ),
                          ),
                          Text(
                            t(
                              'An independent educational pilot, not an official government service. Budget and tender figures are dated source extracts, not live expenditure. Each source is linked in Money & work.',
                              'ایک آزاد تعلیمی آزمائش، سرکاری خدمت نہیں۔ بجٹ اور ٹینڈر کے اعداد پرانی دستاویزات کے ہیں۔',
                            ),
                          ),
                          Text(
                            t(
                              'Drafts are encrypted in Android app storage. No account, backend, sign-in, or internet connection is needed for the local features. Deleting the app deletes local drafts. External source links may need internet.',
                              'شکایات فون کی محفوظ اسٹوریج میں رہتی ہیں۔ اکاؤنٹ، سرور یا انٹرنیٹ کی ضرورت نہیں۔ ایپ حذف کرنے سے مقامی شکایات حذف ہو جائیں گی۔',
                            ),
                          ),
                        ],
                      ],
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      );
  List<Widget> home(BuildContext context) {
    final federal = desk!['finance']['federal'];
    final row = federal['rows'][0];
    String amount(num value) => 'PKR ${(value / 1e9).toStringAsFixed(2)}B';
    return [
      Text(
        t(
          'Track public spending in Peshawar',
          'پشاور میں عوامی اخراجات دیکھیں',
        ),
        style: Theme.of(context).textTheme.headlineSmall,
      ),
      Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(t('Federal PSDP allocation', 'وفاقی ترقیاتی بجٹ')),
              Text(
                amount(row['allocated']),
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              Text('${t("Expenditure", "اخراجات")} · ${amount(row['spent'])}'),
              Text(federal['period']),
              LinearProgressIndicator(value: row['spent'] / row['allocated']),
            ],
          ),
        ),
      ),
      FilledButton.icon(
        onPressed: busy ? null : () => open(1),
        icon: const Icon(Icons.search),
        label: Text(t('Browse projects', 'منصوبے دیکھیں')),
      ),
      FilledButton.icon(
        onPressed: busy ? null : () => edit(context),
        icon: const Icon(Icons.report_problem),
        label: Text(t('New local report', 'نئی مقامی شکایت')),
      ),
      OutlinedButton(
        onPressed: busy ? null : () => open(2),
        child: Text(
          '${t("My drafts", "میری شکایات")} (${widget.drafts.rows.length})',
        ),
      ),
      Text(
        t('Tracked public projects', 'عوامی منصوبے'),
        style: Theme.of(context).textTheme.titleLarge,
      ),
      for (final p in federal['projects'])
        Card(
          child: ListTile(
            title: Text(p['title']),
            subtitle: Text(p['id']),
            onTap: () => open(1, project: p['id']),
          ),
        ),
    ];
  }
}
