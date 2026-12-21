import 'package:flutter/material.dart';

typedef SaveProposal = Future<void> Function(
    String path, Map<String, dynamic> body);

class ProposalDesk extends StatefulWidget {
  const ProposalDesk(
      {super.key, required this.desk, required this.urdu, required this.save});
  final Map<String, dynamic> desk;
  final bool urdu;
  final SaveProposal save;
  @override
  State<ProposalDesk> createState() => _ProposalDeskState();
}

class _ProposalDeskState extends State<ProposalDesk> {
  int step = -1, route = 0;
  bool saving = false;
  String error = '';
  final fields = <String, String>{};
  final form = GlobalKey<FormState>();
  String tr(String en, String ur) => widget.urdu ? ur : en;
  void move(int value) => setState(() {
        step = value;
        error = '';
      });
  Future<void> send(String path, Map<String, dynamic> body) async {
    if (saving) return;
    setState(() {
      saving = true;
      error = '';
    });
    try {
      await widget.save(path, body);
      if (mounted) {
        fields.clear();
        route = 0;
        move(-1);
      }
    } catch (_) {
      if (mounted)
        setState(() => error = tr('Could not save. Refresh before retrying.',
            'محفوظ نہیں ہوا۔ دوبارہ کوشش سے پہلے تازہ کریں۔'));
    } finally {
      if (mounted) setState(() => saving = false);
    }
  }

  Widget input(String name, String label,
          {int min = 3, int max = 120, bool date = false}) =>
      Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: TextFormField(
              key: ValueKey(name),
              initialValue: fields[name],
              maxLength: max,
              decoration: InputDecoration(
                  labelText: label, hintText: date ? 'YYYY-MM-DD' : null),
              keyboardType:
                  name == 'budget' ? TextInputType.number : TextInputType.text,
              maxLines: name == 'description' ? 4 : 1,
              onChanged: (s) => fields[name] = s.trim(),
              validator: (s) {
                final v = s?.trim() ?? '';
                final invalid = tr('Check this field', 'درست معلومات درج کریں');
                if (v.length < min) return invalid;
                if (name == 'budget' &&
                    ((int.tryParse(v) ?? 0) < 1 ||
                        int.parse(v) > 9007199254740991)) return invalid;
                if (date &&
                    (v.length != 10 ||
                        DateTime.tryParse(v)
                                ?.toIso8601String()
                                .split('T')
                                .first !=
                            v)) return invalid;
                if (name == 'deadline' &&
                    v.compareTo(fields['start'] ?? '') < 0) return invalid;
                return null;
              }));
  Future<void> review(BuildContext context, dynamic item) async {
    String note = '';
    final decision = await showDialog<String>(
        context: context,
        builder: (dialog) => AlertDialog(
                title: Text(item['title']),
                content: TextField(
                    maxLength: 500,
                    onChanged: (s) => note = s.trim(),
                    decoration: InputDecoration(
                        labelText: tr('Reason (8+ characters)',
                            'وجہ (۸ یا زیادہ حروف)'))),
                actions: [
                  TextButton(
                      onPressed: () => Navigator.pop(dialog),
                      child: Text(tr('Cancel', 'منسوخ'))),
                  for (final value in ['Returned', 'Approved'])
                    TextButton(
                        onPressed: () => Navigator.pop(dialog, value),
                        child: Text(value))
                ]));
    if (!mounted || decision == null) return;
    if (note.length < 8) {
      setState(() => error = tr('Give a reason of at least 8 characters.',
          'کم از کم ۸ حروف کی وجہ لکھیں۔'));
      return;
    }
    await send('proposal-review',
        {'id': item['id'], 'decision': decision, 'note': note});
  }

  @override
  Widget build(BuildContext context) {
    final scope = widget.desk['scope'] as String;
    final routes = (widget.desk['routes'] as List)
        .where((r) => r['owner'] == scope && r['triage'] != true)
        .toList();
    final rows = widget.desk['proposals'] as List;
    final audit = scope.startsWith('Audit · ');
    final titles = [
      tr('Create New Project', 'نیا منصوبہ'),
      tr('Budget & Funding', 'بجٹ اور فنڈز'),
      tr('Schedule & Assignment', 'مدت اور ذمہ داری'),
      tr('Evidence & Proposals', 'شواہد اور تجاویز'),
      tr('Confirm Project Proposal', 'تجویز کی تصدیق')
    ];
    final selected = routes.isEmpty ? null : routes[route];
    return AbsorbPointer(
        absorbing: saving,
        child:
            Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text(scope, style: Theme.of(context).textTheme.labelLarge),
          if (error.isNotEmpty)
            Text(error,
                style: TextStyle(color: Theme.of(context).colorScheme.error)),
          if (saving) const LinearProgressIndicator(),
          if (step < 0) ...[
            Text(
                audit
                    ? tr('Budget Approvals', 'بجٹ کی منظوری')
                    : tr('Project Management', 'منصوبوں کا انتظام'),
                style: Theme.of(context).textTheme.headlineSmall),
            if (routes.isNotEmpty)
              FilledButton.icon(
                  icon: const Icon(Icons.add),
                  onPressed: () => move(0),
                  label: Text(tr('Create', 'نیا منصوبہ'))),
            if (rows.isEmpty)
              Text(tr('No proposals in this scope.', 'کوئی تجویز نہیں۔')),
            for (final r in rows)
              Card(
                  child: ExpansionTile(
                      title: Text(r['title']),
                      subtitle: Text('${r["state"]} · PKR ${r["budget"]}'),
                      childrenPadding: const EdgeInsets.all(16),
                      expandedCrossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                    for (final key in [
                      'description',
                      'area',
                      'service',
                      'fund',
                      'start',
                      'deadline',
                      'contractor',
                      'reference',
                      'note'
                    ])
                      if (r[key] != null) Text(r[key]),
                    if (audit && r['state'] == 'Pending')
                      FilledButton(
                          onPressed: () => review(context, r),
                          child: Text(tr('Review proposal', 'تجویز کا جائزہ')))
                  ])),
            if (rows.isNotEmpty)
              ExpansionTile(
                  title:
                      Text(tr('Contractor Directory', 'ٹھیکیداروں کی فہرست')),
                  children: [
                    for (final name in rows.map((r) => r['contractor']).toSet())
                      ExpansionTile(title: Text(name), children: [
                        for (final r
                            in rows.where((r) => r['contractor'] == name))
                          ListTile(
                              title: Text(r['title']),
                              subtitle: Text(r['state']))
                      ])
                  ])
          ] else if (selected != null) ...[
            Text('${step + 1} / 5'),
            LinearProgressIndicator(value: (step + 1) / 5),
            Text(titles[step],
                style: Theme.of(context).textTheme.headlineSmall),
            Form(
                key: form,
                child: Column(children: [
                  if (step == 0) ...[
                    input('title', tr('Project name', 'منصوبے کا نام')),
                    input('description', tr('Description', 'تفصیل'),
                        min: 10, max: 1000),
                    DropdownButton<int>(
                        isExpanded: true,
                        value: route,
                        items: [
                          for (final entry in routes.asMap().entries)
                            DropdownMenuItem(
                                value: entry.key,
                                child: Text(
                                    '${entry.value["area"]} · ${entry.value["service"]}',
                                    overflow: TextOverflow.ellipsis))
                        ],
                        onChanged: (v) => setState(() => route = v!))
                  ],
                  if (step == 1) ...[
                    input('budget', tr('Proposed budget (PKR)', 'مجوزہ بجٹ'),
                        min: 1, max: 16),
                    input('fund', tr('Funding source', 'فنڈز کا ذریعہ'))
                  ],
                  if (step == 2) ...[
                    input('start', tr('Start date', 'تاریخ آغاز'),
                        date: true, max: 10),
                    input('deadline', tr('Target completion', 'تاریخ تکمیل'),
                        date: true, max: 10),
                    input('contractor',
                        tr('Proposed contractor', 'مجوزہ ٹھیکیدار'),
                        min: 2)
                  ],
                  if (step == 3)
                    input('reference',
                        tr('Document reference', 'دستاویز کا حوالہ'),
                        max: 200),
                  if (step == 4) ...[
                    Text('${selected["area"]} · ${selected["service"]}'),
                    for (final entry in fields.entries)
                      ListTile(
                          title: Text(entry.key), subtitle: Text(entry.value)),
                    Text(tr('Local review only. No spending is authorized.',
                        'صرف مقامی جائزہ۔'))
                  ]
                ])),
            Wrap(alignment: WrapAlignment.spaceBetween, children: [
              TextButton(
                  onPressed: () {
                    if (step == 0) {
                      fields.clear();
                      route = 0;
                    }
                    move(step - 1);
                  },
                  child: Text(
                      step == 0 ? tr('Cancel', 'منسوخ') : tr('Back', 'واپس'))),
              FilledButton(
                  onPressed: () {
                    if (!form.currentState!.validate()) return;
                    if (step < 4) {
                      move(step + 1);
                      return;
                    }
                    send('proposal', {
                      ...fields,
                      'area': selected['area'],
                      'service': selected['service'],
                      'budget': int.parse(fields['budget']!)
                    });
                  },
                  child: Text(step == 4
                      ? tr('Submit proposal', 'تجویز جمع کریں')
                      : tr('Continue', 'جاری رکھیں')))
            ])
          ]
        ]));
  }
}
