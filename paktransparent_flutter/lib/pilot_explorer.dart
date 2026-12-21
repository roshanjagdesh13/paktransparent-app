import 'package:flutter/material.dart';
import 'package:intl/intl.dart' show NumberFormat;
import 'package:url_launcher/url_launcher.dart';

typedef JsonMap = Map<String, dynamic>;

class PublicExplorer extends StatefulWidget {
  const PublicExplorer(
      {super.key,
      required this.desk,
      required this.urdu,
      this.section = "all",
      this.saveProgress,
      this.selectedProject});
  final Future<void> Function(JsonMap body)? saveProgress;
  final String section;
  final String? selectedProject;
  final JsonMap desk;
  final bool urdu;
  @override
  State<PublicExplorer> createState() => _PublicExplorerState();
}

class _PublicExplorerState extends State<PublicExplorer> {
  String get section => widget.section;
  String? get selectedProject => widget.selectedProject;
  JsonMap get desk => widget.desk;
  bool get urdu => widget.urdu;
  String query = '', owner = '';
  int minimum = 0;
  int? maximum;
  final search = TextEditingController();
  @override
  void dispose() {
    search.dispose();
    super.dispose();
  }

  bool matches(dynamic p, num amount) =>
      (owner.isEmpty || p['owner'] == owner) &&
      amount >= minimum &&
      (maximum == null || amount <= maximum!) &&
      [p['id'], p['title'], p['owner'], p['area'], p['district']]
          .join(' ')
          .toLowerCase()
          .contains(query);

  Future<void> filters(BuildContext context, List<String> departments) async {
    var department = owner;
    final key = GlobalKey<FormState>();
    final low = TextEditingController(text: minimum == 0 ? '' : '$minimum');
    final high = TextEditingController(text: maximum?.toString() ?? '');
    final dialogRoute = DialogRoute<void>(
        context: context,
        builder: (dialog) => StatefulBuilder(builder: (ctx, update) {
              Widget amount(TextEditingController controller, String label) =>
                  TextFormField(
                      controller: controller,
                      keyboardType: TextInputType.number,
                      decoration: InputDecoration(labelText: label),
                      validator: (s) {
                        if (s == null || s.isEmpty) return null;
                        final value = int.tryParse(s);
                        if (value == null ||
                            value < 0 ||
                            controller == high &&
                                value < (int.tryParse(low.text) ?? 0))
                          return t('Check amount', 'رقم درست کریں');
                        return null;
                      });
              return AlertDialog(
                  scrollable: true,
                  title: Text(t('Filter Projects', 'منصوبے تلاش کریں')),
                  content: Form(
                      key: key,
                      child: Column(mainAxisSize: MainAxisSize.min, children: [
                        DropdownButton<String>(
                            isExpanded: true,
                            value: department,
                            items: [
                              for (final d in ['', ...departments])
                                DropdownMenuItem(
                                    value: d,
                                    child: Text(
                                        d.isEmpty
                                            ? t('All departments', 'تمام محکمے')
                                            : d,
                                        overflow: TextOverflow.ellipsis))
                            ],
                            onChanged: (value) =>
                                update(() => department = value!)),
                        amount(low, t('Minimum (PKR)', 'کم از کم رقم')),
                        amount(high, t('Maximum (PKR)', 'زیادہ سے زیادہ رقم'))
                      ])),
                  actions: [
                    TextButton(
                        onPressed: () => update(() {
                              department = '';
                              low.clear();
                              high.clear();
                            }),
                        child: Text(t('Reset all', 'سب ہٹائیں'))),
                    FilledButton(
                        onPressed: () {
                          if (!key.currentState!.validate()) return;
                          if (mounted)
                            setState(() {
                              owner = department;
                              minimum = int.tryParse(low.text) ?? 0;
                              maximum = int.tryParse(high.text);
                            });
                          Navigator.pop(dialog);
                        },
                        child: Text(t('Apply filters', 'لاگو کریں')))
                  ]);
            }));
    await Navigator.of(context).push(dialogRoute);
    await dialogRoute.completed;
    low.dispose();
    high.dispose();
  }

  String t(String en, String ur) => urdu ? ur : en;
  String cash(num value) => 'PKR ${NumberFormat('#,###', 'en').format(value)}';

  Widget source(BuildContext context, String url) => TextButton.icon(
        icon: const Icon(Icons.open_in_new),
        label: Text(t('Official document', 'سرکاری دستاویز')),
        onPressed: () async {
          final messenger = ScaffoldMessenger.of(context);
          final uri = Uri.parse(url);
          try {
            if (uri.scheme == 'https' &&
                await launchUrl(uri, mode: LaunchMode.externalApplication))
              return;
          } catch (_) {
            // The original document may not be reachable offline.
          }
          messenger.showSnackBar(SnackBar(
              content:
                  Text(t('Could not open document', 'دستاویز نہیں کھل سکی'))));
        },
      );

  Widget branch(List rows, dynamic row, {num? parent}) {
    final children = rows.where((x) => x['parent'] == row['id']);
    final num amount = row['amount'];
    final subtitle =
        Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(cash(amount), textDirection: TextDirection.ltr),
      if (parent != null) LinearProgressIndicator(value: amount / parent),
    ]);
    if (children.isEmpty)
      return ListTile(title: Text(row['title']), subtitle: subtitle);
    return ExpansionTile(
      initiallyExpanded: parent == null,
      title: Text(row['title']),
      subtitle: subtitle,
      children: [
        for (final child in children) branch(rows, child, parent: amount)
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final f = desk['finance'], tender = desk['procurement'];
    final List rows = f['rows'];
    if (section == 'compare') {
      final agencies = (f['federal']['rows'] as List)
          .where((r) =>
              ['Federal ministries', 'Corporations'].contains(r['parent']))
          .toList();
      return Column(children: [
        Text(f['federal']['period']),
        for (int i = 0; i < 2 && i < agencies.length; i++)
          agency(context, agencies, i)
      ]);
    }
    final money = section == 'analytics' || section == 'all';
    final projects = section == 'projects' || section == 'all';
    final catalogue = section == 'projects' && selectedProject == null;
    final entries = f['federal']['projects'] as List;
    final local = desk['schemes'] as List;
    final departments = <String>{
      for (final p in [...entries, if (tender != null) tender, ...local])
        if (p['owner'] != null) p['owner']
    };
    final shown =
        entries.where((s) => !catalogue || matches(s, s['allocated']));
    final showTender =
        tender != null && (!catalogue || matches(tender, tender['estimate']));
    final schemes = local.where((s) =>
        !catalogue ||
        matches({...s['data'], 'id': s['id'], 'owner': s['owner']},
            s['data']['approved']));
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      if (catalogue) ...[
        Text(t('Public Projects', 'عوامی منصوبے'),
            style: Theme.of(context).textTheme.headlineSmall),
        if (desk['region'] != null)
          ExpansionTile(
              leading: const Icon(Icons.map_outlined),
              title: Text(t('Peshawar Project Map', 'پشاور منصوبوں کا نقشہ')),
              children: [
                Text(t(
                    'Locality markers only. Records without a matching location are listed below.',
                    'صرف علاقے دکھائے گئے ہیں۔')),
                LocalityMap(
                    desk: desk,
                    projects: [
                      ...entries,
                      if (tender != null) tender,
                      for (final s in local) s['data']
                    ],
                    select: (name) => setState(() {
                          search.text = name;
                          query = name.toLowerCase();
                        }))
              ]),
        TextField(
            controller: search,
            onChanged: (s) => setState(() => query = s.trim().toLowerCase()),
            decoration: InputDecoration(
                labelText: t('Search projects', 'منصوبے تلاش کریں'),
                prefixIcon: const Icon(Icons.search),
                suffixIcon: IconButton(
                    icon: const Icon(Icons.tune),
                    tooltip: t('Filter Projects', 'فلٹر'),
                    onPressed: () =>
                        filters(context, departments.toList()..sort())))),
        ExpansionTile(
            title: Text(t('Public Documents', 'عوامی دستاویزات')),
            children: [
              for (final record in [
                f,
                f['federal'],
                ...entries,
                if (tender != null) tender
              ])
                if (record['source'] != null)
                  Column(children: [
                    Text(record['title'] ?? record['origin'] ?? ''),
                    source(context, record['source'])
                  ])
            ]),
        if (shown.isEmpty && !showTender && schemes.isEmpty)
          TextButton(
              onPressed: () => setState(() {
                    search.clear();
                    query = '';
                    owner = '';
                    minimum = 0;
                    maximum = null;
                  }),
              child: Text(t('No projects match. Clear filters',
                  'کوئی منصوبہ نہیں ملا۔ فلٹر ہٹائیں')))
      ],
      if (money) ...[
        Text(t('Development budget', 'ترقیاتی بجٹ'),
            style: Theme.of(context).textTheme.headlineSmall),
        ExpansionTile(
            title: Text('Federal PSDP · ${f["year"]}'),
            subtitle: Text(f['federal']['period']),
            children: [
              Text(t(
                  'Selected agencies. Authorization does not confirm release.',
                  'منتخب ادارے۔ اجازت رقم کے اجرا کی تصدیق نہیں ہے۔')),
              for (final row in f['federal']['rows'])
                ExpansionTile(title: Text(row['title']), children: [
                  if (row['parent'] != null) Text(row['parent']),
                  for (final key in ['allocated', 'authorized', 'spent'])
                    Text(
                        '$key · ${row[key] == null ? t("Unknown", "نامعلوم") : cash(row[key])}'),
                ]),
              source(context, f['federal']['source']),
            ]),
      ],
      if (projects)
        for (final scheme in shown)
          if (selectedProject == null || scheme['id'] == selectedProject)
            Card(
                child: ExpansionTile(
              initiallyExpanded: selectedProject != null,
              title: Text(scheme['title']),
              subtitle: Text(scheme['id']),
              childrenPadding: const EdgeInsets.all(12),
              children: [
                Text('Federal PSDP → ${scheme["owner"]} → Peshawar'),
                Text(
                    '${scheme["approval"]} · ${t("Total cost", "کل لاگت")} · ${cash(scheme["cost"])}'),
                Text(
                    '${f["year"]} · ${t("Allocation", "مختص رقم")} · ${cash(scheme["allocated"])}'),
                Text(
                    '${t("Estimated spend to June 2026", "جون ۲۰۲۶ تک تخمینی خرچ")} · ${cash(scheme["priorEstimate"])}'),
                Text(t('Current expenditure and progress unknown.',
                    'حالیہ اخراجات اور پیش رفت نامعلوم ہیں۔')),
                source(context, scheme['source']),
              ],
            )),
      if (money) ...[
        Text('${f["year"]} · ${f["origin"]}'),
        Text(t('Budget only. The special programme shows selected sectors.',
            'صرف بجٹ۔ خصوصی پروگرام کے منتخب شعبے دکھائے گئے ہیں۔')),
        Card(child: branch(rows, rows.first)),
        source(context, f['source']),
      ],
      if (projects &&
          showTender &&
          (selectedProject == null || tender['id'] == selectedProject))
        Card(
            child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(tender['title'],
                        style: Theme.of(context).textTheme.titleLarge),
                    Text(tender['owner']),
                    Text(t('Engineer’s estimate', 'انجینئر کا تخمینہ')),
                    Text(cash(tender['estimate']),
                        textDirection: TextDirection.ltr),
                    Text(
                        '${t("Bid deadline", "بولی کی آخری تاریخ")} · ${tender["bidDeadline"]}'),
                    Text(t('Budget link, award and spending unknown.',
                        'بجٹ سے تعلق، ٹھیکے اور اخراجات کی تصدیق نہیں ہوئی۔')),
                    source(context, tender['source']),
                  ],
                ))),
      if (section == 'all' ||
          section == 'insights' ||
          (projects &&
              (selectedProject == null ||
                  schemes.any((s) => s['id'] == selectedProject)))) ...[
        Text(t('Project monitoring', 'منصوبوں کی نگرانی'),
            style: Theme.of(context).textTheme.headlineSmall),
        if (desk['schemes'].isEmpty)
          Text(t('No measurements supplied.', 'پیمائش دستیاب نہیں۔')),
        for (final scheme in schemes)
          if (selectedProject == null || scheme['id'] == selectedProject)
            project(context, scheme),
      ],
    ]);
  }

  Widget agency(BuildContext context, List agencies, int index) {
    int selected = index;
    return StatefulBuilder(builder: (context, update) {
      final row = agencies[selected];
      return Card(
          child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(children: [
                DropdownButton<int>(
                    isExpanded: true,
                    value: selected,
                    items: [
                      for (final entry in agencies.asMap().entries)
                        DropdownMenuItem(
                            value: entry.key,
                            child: Text(entry.value['title'],
                                overflow: TextOverflow.ellipsis))
                    ],
                    onChanged: (v) => update(() => selected = v!)),
                for (final key in ['allocated', 'authorized', 'spent'])
                  Text(key +
                      ' · ' +
                      (row[key] == null ? 'Unknown' : cash(row[key])))
              ])));
    });
  }

  Future<void> progress(BuildContext context, dynamic scheme) async {
    final key = GlobalKey<FormState>();
    double? percent;
    String document = '';
    final ok = await showDialog<bool>(
        context: context,
        builder: (dialog) => AlertDialog(
                title: Text(t('Update progress', 'پیش رفت درج کریں')),
                scrollable: true,
                content: Form(
                    key: key,
                    child: Column(mainAxisSize: MainAxisSize.min, children: [
                      Text(scheme['data']['title']),
                      TextFormField(
                          keyboardType: const TextInputType.numberWithOptions(
                              decimal: true),
                          decoration: InputDecoration(
                              labelText: t('Updated %', 'تکمیل کا فیصد')),
                          validator: (value) {
                            percent = double.tryParse(value ?? '');
                            return percent != null &&
                                    percent!.isFinite &&
                                    percent! >= 0 &&
                                    percent! <= 100
                                ? null
                                : '0–100';
                          }),
                      TextFormField(
                          maxLength: 120,
                          decoration: InputDecoration(
                              labelText: t('Public reference', 'عوامی حوالہ')),
                          onChanged: (v) => document = v.trim(),
                          validator: (_) => document.length >= 5
                              ? null
                              : t('Use at least 5 characters',
                                  'کم از کم ۵ حروف')),
                      Text(t('Reported progress is unverified.',
                          'درج شدہ پیش رفت کی تصدیق نہیں ہوئی۔'))
                    ])),
                actions: [
                  TextButton(
                      onPressed: () => Navigator.pop(dialog),
                      child: Text(t('Cancel', 'منسوخ'))),
                  FilledButton(
                      onPressed: () {
                        if (key.currentState!.validate())
                          Navigator.pop(dialog, true);
                      },
                      child: Text(t('Submit', 'جمع کریں')))
                ]));
    if (ok == true && mounted)
      await widget.saveProgress!({
        'id': scheme['id'],
        'document': document,
        'percent': percent,
        'seq': (scheme['reports'] as List)
            .where((r) => r['source'] == scheme['reportAs'])
            .length
      });
  }

  Widget project(BuildContext context, dynamic scheme) {
    final p = scheme['data'];
    return Card(
        child: ExpansionTile(
      title: Text(p['title']),
      initiallyExpanded: selectedProject != null,
      subtitle: Text('${scheme["id"]} · ${p["origin"]}'),
      childrenPadding: const EdgeInsets.all(16),
      expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('${p["year"]} · ${p["fund"]} · ${scheme["owner"]}'),
        Text(p['source']),
        if (scheme['reportAs'] != null && widget.saveProgress != null)
          OutlinedButton(
              onPressed: () => progress(context, scheme),
              child: Text(t('Update progress', 'پیش رفت درج کریں'))),
        for (final statement in scheme['ledger']['accepted'])
          Text(
              '${statement["document"]} · ${t("Recorded spend", "درج شدہ خرچ")} · ${cash(statement["balances"]["spent"])}'),
        for (final key in [
          'original',
          'approved',
          'revised',
          'released',
          'committed',
          'spent',
          'remaining'
        ])
          Text('$key · ${cash(p[key])}'),
        for (final entry in (p['progress'] as Map).entries) ...[
          const SizedBox(height: 10),
          Text(
              '${entry.key} · ${entry.value == null ? t("Unknown", "نامعلوم") : "${entry.value.toStringAsFixed(1)}%"}'),
          if (entry.value != null)
            LinearProgressIndicator(
                value: ((entry.value as num) / 100).clamp(0, 1).toDouble()),
        ],
        for (final item in p['items'])
          Text(
              '${item["name"]} · ${item["verified"]}/${item["target"]} ${item["unit"]} · ${item["weight"]}%'),
        for (final warning in p['alerts'])
          Text('${t("Review", "جائزہ")} · $warning'),
        for (final h in scheme['history'])
          Text(
              '${DateTime.fromMillisecondsSinceEpoch(h["at"]).toLocal()} · ${h["physical"].toStringAsFixed(1)}%'),
      ],
    ));
  }
}

class LocalityMap extends StatelessWidget {
  const LocalityMap(
      {super.key, required this.desk, required this.select, this.projects});
  final List? projects;
  final JsonMap desk;
  final ValueChanged<String> select;
  @override
  Widget build(BuildContext context) {
    final List anchors = desk['region']['anchors'];
    return SizedBox(
        height: 320,
        child: InteractiveViewer(
          maxScale: 4,
          child: ColoredBox(
            color: Theme.of(context).colorScheme.surfaceContainerHighest,
            child: Stack(fit: StackFit.expand, children: [
              const GridPaper(interval: 60, divisions: 1, subdivisions: 1),
              for (final a in anchors)
                Align(
                  alignment: Alignment(
                      (a[2] - 71.56) / 0.135, (34.035 - a[1]) / 0.105),
                  child: FilledButton.tonal(
                    onPressed: () => select(a[0]),
                    child: Text(
                        '${a[0]} · ${projects == null ? (desk["cases"] as List).where((c) => !c["private"] && c["area"] == a[0]).length : projects!.where((p) => p["area"] == a[0]).length}'),
                  ),
                ),
            ]),
          ),
        ));
  }
}
