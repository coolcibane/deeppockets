import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// T-122 .. T-124 — the rule that must hold throughout.
///
/// `domain/` imports nothing from `data/` or from `flutter/`. It is pure Dart
/// over `core/`. That is what makes the whole calculation engine testable
/// without a database or a widget tree, and what stops a rule being quietly
/// reimplemented inside a widget where nobody can check it.
///
/// A comment saying so is a wish. This is the check.
void main() {
  List<File> dartFilesIn(String path) => Directory(path)
      .listSync(recursive: true)
      .whereType<File>()
      .where((f) => f.path.endsWith('.dart'))
      .toList();

  Iterable<String> importsOf(File file) sync* {
    for (final line in file.readAsLinesSync()) {
      final match = RegExp(r'''^\s*(?:import|export)\s+'([^']+)';''').firstMatch(line);
      if (match != null) yield match.group(1)!;
    }
  }

  test('T-122 domain/ imports nothing from data/ or from Flutter', () {
    final offences = <String>[];

    for (final file in dartFilesIn('lib/domain')) {
      for (final import in importsOf(file)) {
        final isFlutter = import.startsWith('package:flutter/') ||
            import.startsWith('package:flutter_') ||
            import == 'dart:ui';
        final isData = import.contains('data/') ||
            import.startsWith('package:drift') ||
            import.startsWith('package:sqlite3');
        if (isFlutter || isData) {
          offences.add('${file.path} imports $import');
        }
      }
    }

    expect(offences, isEmpty,
        reason: 'the domain layer must stay pure Dart:\n${offences.join('\n')}');
  });

  test('T-123 core/ outside theme/ imports nothing from Flutter', () {
    // Money and the date maths are used by the domain layer, so they carry the
    // same constraint. The theme is Flutter by definition and is exempt.
    final offences = <String>[];

    for (final file in dartFilesIn('lib/core')) {
      if (file.path.contains('/theme/')) continue;
      for (final import in importsOf(file)) {
        if (import.startsWith('package:flutter') || import == 'dart:ui') {
          offences.add('${file.path} imports $import');
        }
      }
    }

    expect(offences, isEmpty,
        reason: 'core/ outside theme/ must stay pure Dart:\n'
            '${offences.join('\n')}');
  });

  test('T-124 no raw hex colour outside the theme', () {
    // Colours come from AppColours only. A hex literal anywhere else is a
    // colour that cannot be changed in one place.
    final hex = RegExp(r'0x[fF][fF][0-9a-fA-F]{6}');
    final offences = <String>[];

    for (final file in dartFilesIn('lib')) {
      if (file.path.contains('core/theme/')) continue;
      if (file.path.endsWith('.g.dart')) continue;
      final lines = file.readAsLinesSync();
      for (var i = 0; i < lines.length; i++) {
        if (hex.hasMatch(lines[i])) {
          offences.add('${file.path}:${i + 1}  ${lines[i].trim()}');
        }
      }
    }

    expect(offences, isEmpty,
        reason: 'colours belong in core/theme/:\n${offences.join('\n')}');
  });
}
