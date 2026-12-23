import 'dart:convert';
import 'dart:math';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

abstract class DraftStorage {
  Future<String?> read();
  Future<void> write(String value);
}

class DeviceDraftStorage implements DraftStorage {
  static const _storage = FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );
  static const _key = 'paktransparent_offline_drafts_v1';
  @override
  Future<String?> read() => _storage.read(key: _key);
  @override
  Future<void> write(String value) => _storage.write(key: _key, value: value);
}

class LocalDraft {
  const LocalDraft({
    required this.id,
    required this.area,
    required this.service,
    required this.owner,
    required this.level,
    required this.description,
    required this.created,
    required this.updated,
  });
  final String id, area, service, owner, level, description;
  final int created, updated;
  Map<String, dynamic> toJson() => {
    'id': id,
    'area': area,
    'service': service,
    'owner': owner,
    'level': level,
    'description': description,
    'created': created,
    'updated': updated,
  };
  factory LocalDraft.fromJson(Map<String, dynamic> data) => LocalDraft(
    id: data['id'] as String,
    area: data['area'] as String,
    service: data['service'] as String,
    owner: data['owner'] as String,
    level: data['level'] as String,
    description: data['description'] as String,
    created: data['created'] as int,
    updated: data['updated'] as int,
  );
}

class OfflineDrafts {
  OfflineDrafts(this.storage, {int Function()? clock})
    : clock = clock ?? (() => DateTime.now().millisecondsSinceEpoch);
  final DraftStorage storage;
  final int Function() clock;
  static const levels = ['Low', 'Moderate', 'High', 'Critical'];
  static const limit = 100;
  List<LocalDraft> _rows = [];
  bool _ready = false;
  bool _busy = false;
  List<LocalDraft> get rows => List.unmodifiable(_rows);

  Future<void> load() async {
    if (_busy) throw StateError('Storage busy');
    _busy = true;
    _ready = false;
    try {
      final raw = await storage.read();
      final data = raw == null ? <dynamic>[] : jsonDecode(raw) as List<dynamic>;
      if (data.length > limit) throw const FormatException('Too many drafts');
      final loaded = data
          .map((x) => LocalDraft.fromJson(x as Map<String, dynamic>))
          .toList();
      if (loaded.map((r) => r.id).toSet().length != loaded.length ||
          loaded.any(
            (r) => !_valid(r.description, r.level) || r.updated < r.created,
          )) {
        throw const FormatException('Draft data invalid');
      }
      _rows = loaded;
      _ready = true;
    } finally {
      _busy = false;
    }
  }

  bool _valid(String description, String level) =>
      description.trim().length >= 10 &&
      description.length <= 1500 &&
      levels.contains(level);

  Future<void> _commit(List<LocalDraft> next) async {
    if (!_ready || _busy) throw StateError('Storage not ready');
    _busy = true;
    try {
      await storage.write(jsonEncode(next.map((r) => r.toJson()).toList()));
      _rows = next;
    } finally {
      _busy = false;
    }
  }

  Future<void> save({
    String? id,
    required Map<String, dynamic> route,
    required String level,
    required String description,
  }) async {
    if (!_valid(description, level)) throw ArgumentError('Invalid draft');
    final n = clock();
    final existing = id == null
        ? null
        : _rows.where((r) => r.id == id).firstOrNull;
    if (id != null && existing == null) throw StateError('Draft not found');
    if (existing == null && _rows.length >= limit)
      throw StateError('Draft limit reached');
    if (route['area'] is! String ||
        route['service'] is! String ||
        route['owner'] is! String) {
      throw ArgumentError('Invalid route');
    }
    final random = Random.secure();
    final newId =
        'LOCAL-${List.generate(16, (_) => random.nextInt(256).toRadixString(16).padLeft(2, '0')).join()}';
    final draft = LocalDraft(
      id: existing?.id ?? newId,
      area: route['area'],
      service: route['service'],
      owner: route['owner'],
      level: level,
      description: description.trim(),
      created: existing?.created ?? n,
      updated: max(n, existing?.updated ?? n),
    );
    await _commit([draft, ..._rows.where((r) => r.id != draft.id)]);
  }

  Future<void> remove(String id) async {
    if (!_rows.any((r) => r.id == id)) throw StateError('Draft not found');
    await _commit(_rows.where((r) => r.id != id).toList());
  }
}
