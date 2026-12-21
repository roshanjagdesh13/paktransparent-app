import 'package:flutter/material.dart';
import 'package:intl/intl.dart' show NumberFormat;
import 'package:url_launcher/url_launcher.dart';

typedef JsonMap = Map<String, dynamic>;

class PublicExplorer extends StatelessWidget {
  const PublicExplorer(
      {super.key,
      required this.desk,
      required this.urdu,
      this.section = "all",
      this.selectedProject});
  final String section;
  final String? selectedProject;
  final JsonMap desk;
  final bool urdu;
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
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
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
        for (final scheme in f['federal']['projects'])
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
      if (projects && selectedProject == null)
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
          (projects && selectedProject == null)) ...[
        Text(t('Project monitoring', 'منصوبوں کی نگرانی'),
            style: Theme.of(context).textTheme.headlineSmall),
        if (desk['schemes'].isEmpty)
          Text(t('No measurements supplied.', 'پیمائش دستیاب نہیں۔')),
        for (final scheme in desk['schemes']) project(context, scheme),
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

  Widget project(BuildContext context, dynamic scheme) {
    final p = scheme['data'];
    return Card(
        child: ExpansionTile(
      title: Text(p['title']),
      subtitle: Text('${scheme["id"]} · ${p["origin"]}'),
      childrenPadding: const EdgeInsets.all(16),
      expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('${p["year"]} · ${p["fund"]} · ${scheme["owner"]}'),
        Text(p['source']),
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
  const LocalityMap({super.key, required this.desk, required this.select});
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
                        '${a[0]} · ${(desk["cases"] as List).where((c) => !c["private"] && c["area"] == a[0]).length}'),
                  ),
                ),
            ]),
          ),
        ));
  }
}
