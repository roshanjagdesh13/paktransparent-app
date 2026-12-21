import 'package:flutter/material.dart';

enum AccountAction { recover, password, request }

Future<Map<String, dynamic>?> accountForm(
    BuildContext context, AccountAction action, bool urdu,
    {List<String> departments = const []}) async {
  final form = GlobalKey<FormState>();
  final values = <String, dynamic>{};
  final recovery = action == AccountAction.recover;
  final request = action == AccountAction.request;
  bool next = !recovery;
  String tr(String en, String ur) => urdu ? ur : en;
  return showDialog<Map<String, dynamic>>(
      context: context,
      builder: (dialog) => StatefulBuilder(builder: (context, update) {
            Widget input(String key, String label,
                    {bool hidden = false, int min = 12, int max = 128}) =>
                Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: TextFormField(
                        key: ValueKey(key),
                        initialValue: values[key],
                        obscureText: hidden,
                        enableSuggestions: false,
                        autocorrect: false,
                        decoration: InputDecoration(labelText: label),
                        maxLength: max,
                        onChanged: (s) => values[key] = s.trim(),
                        validator: (v) {
                          if ((v ?? '').trim().length < min)
                            return tr('Minimum $min characters',
                                'کم از کم $min حروف');
                          if (key == 'confirm' &&
                              values['password'] != values['confirm'])
                            return tr(
                                'Passwords do not match', 'پاس ورڈ مختلف ہیں');
                          return null;
                        }));
            return AlertDialog(
                scrollable: true,
                title: Text(request
                    ? tr('Official Access Request', 'سرکاری رسائی کی درخواست')
                    : !next
                        ? tr('Recover Password', 'پاس ورڈ کی بحالی')
                        : tr('Create New Password', 'نیا پاس ورڈ بنائیں')),
                content: Form(
                    key: form,
                    child: Column(mainAxisSize: MainAxisSize.min, children: [
                      if (request) ...[
                        Text(tr(
                            'Approval required. No privileges are granted by this request.',
                            'درخواست سے رسائی نہیں ملتی۔')),
                        DropdownButtonFormField<String>(
                            isExpanded: true,
                            items: [
                              for (final d in departments)
                                DropdownMenuItem(
                                    value: d,
                                    child: Text(d,
                                        overflow: TextOverflow.ellipsis))
                            ],
                            onChanged: (v) => values['department'] = v,
                            validator: (v) => v == null
                                ? tr('Choose a department', 'محکمہ منتخب کریں')
                                : null)
                      ] else if (!next) ...[
                        Text(tr(
                            'Request a ten-minute code from your local operator after identity verification.',
                            'تصدیق کے بعد مقامی منتظم سے دس منٹ کا کوڈ لیں۔')),
                        input('name', tr('Alias', 'عرف'), min: 3, max: 40),
                        input('code', tr('Recovery code', 'بحالی کا کوڈ'),
                            hidden: true, min: 32, max: 32)
                      ] else ...[
                        if (!recovery)
                          input('current',
                              tr('Current password', 'موجودہ پاس ورڈ'),
                              hidden: true),
                        input('password', tr('New password', 'نیا پاس ورڈ'),
                            hidden: true),
                        input(
                            'confirm', tr('Confirm new password', 'تصدیق کریں'),
                            hidden: true)
                      ]
                    ])),
                actions: [
                  TextButton(
                      onPressed: () => Navigator.pop(dialog),
                      child: Text(tr('Cancel', 'منسوخ'))),
                  FilledButton(
                      onPressed: () {
                        if (!form.currentState!.validate()) return;
                        if (!next) {
                          update(() => next = true);
                          return;
                        }
                        values.remove('confirm');
                        if (action == AccountAction.password)
                          values['next'] = values.remove('password');
                        Navigator.pop(dialog, values);
                      },
                      child: Text(!next
                          ? tr('Continue', 'جاری رکھیں')
                          : request
                              ? tr('Request access', 'درخواست جمع کریں')
                              : tr('Save and sign out',
                                  'محفوظ کریں اور خارج ہوں')))
                ]);
          }));
}
