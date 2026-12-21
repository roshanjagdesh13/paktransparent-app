import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

class ScanProject extends StatefulWidget {
  const ScanProject({super.key, required this.ids, required this.urdu});
  final List<String> ids;
  final bool urdu;
  @override
  State<ScanProject> createState() => _ScanProjectState();
}

class _ScanProjectState extends State<ScanProject> {
  bool camera = false, done = false;
  final code = TextEditingController();
  String error = '';
  String tr(String en, String ur) => widget.urdu ? ur : en;
  void lookup(String value) {
    if (!mounted || done) return;
    for (final id in widget.ids) {
      if (id.toLowerCase() == value.trim().toLowerCase()) {
        done = true;
        Navigator.pop(context, id);
        return;
      }
    }
    setState(() {
      camera = false;
      error = tr('No matching project ID', 'منصوبہ نہیں ملا');
    });
  }

  @override
  void dispose() {
    code.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
      appBar: AppBar(title: Text(tr('Scan Project Board QR', 'منصوبے کا کوڈ'))),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        if (camera)
          SizedBox(
              height: 300,
              child: MobileScanner(
                  onDetect: (capture) {
                    if (capture.barcodes.length == 1 &&
                        capture.barcodes.first.format == BarcodeFormat.qrCode)
                      lookup(capture.barcodes.first.rawValue ?? '');
                  },
                  errorBuilder: (_, __, ___) => Center(
                      child: Text(tr(
                          'Camera unavailable. Enter the project ID below.',
                          'کیمرہ دستیاب نہیں۔ کوڈ درج کریں۔')))))
        else
          FilledButton.icon(
              onPressed: () => setState(() => camera = true),
              icon: const Icon(Icons.qr_code_scanner),
              label: Text(tr('Open camera', 'کیمرہ کھولیں'))),
        const SizedBox(height: 16),
        TextField(
            controller: code,
            onSubmitted: lookup,
            decoration: InputDecoration(
                labelText: tr('Project ID', 'منصوبے کا نمبر'),
                errorText: error.isEmpty ? null : error)),
        FilledButton(
            onPressed: () => lookup(code.text),
            child: Text(tr('Find project', 'تلاش کریں'))),
        for (final id in widget.ids)
          ListTile(title: Text(id), onTap: () => lookup(id))
      ]));
}
