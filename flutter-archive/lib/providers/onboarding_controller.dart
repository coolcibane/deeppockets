import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/money.dart';
import '../data/database.dart';
import '../domain/rules/allocation.dart';
import 'database_providers.dart';
import 'session_providers.dart';

/// The steps, in order.
enum OnboardingStep { name, allowance, pockets }

@immutable
class OnboardingDraft {
  final OnboardingStep step;
  final String name;
  final String pin;
  final Money allowance;

  /// Catalogue ids the student has picked. BR-09 caps this at ten.
  final Set<String> chosenCatalogueIds;

  final bool submitting;
  final String? error;

  const OnboardingDraft({
    this.step = OnboardingStep.name,
    this.name = '',
    this.pin = '',
    this.allowance = Money.zero,
    this.chosenCatalogueIds = const {},
    this.submitting = false,
    this.error,
  });

  bool get nameIsValid => name.trim().length >= 2 && pin.length >= 4;

  bool get allowanceIsValid => allowance.isPositive;

  bool get pocketsAreValid =>
      chosenCatalogueIds.length >= minimumPockets &&
      chosenCatalogueIds.length <= maximumPockets;

  bool get canAdvance => switch (step) {
        OnboardingStep.name => nameIsValid,
        OnboardingStep.allowance => allowanceIsValid,
        OnboardingStep.pockets => pocketsAreValid,
      };

  OnboardingDraft copyWith({
    OnboardingStep? step,
    String? name,
    String? pin,
    Money? allowance,
    Set<String>? chosenCatalogueIds,
    bool? submitting,
    Object? error = _unset,
  }) =>
      OnboardingDraft(
        step: step ?? this.step,
        name: name ?? this.name,
        pin: pin ?? this.pin,
        allowance: allowance ?? this.allowance,
        chosenCatalogueIds: chosenCatalogueIds ?? this.chosenCatalogueIds,
        submitting: submitting ?? this.submitting,
        error: error == _unset ? this.error : error as String?,
      );

  static const Object _unset = Object();
}

/// Creates the student, their allowance and their pockets.
///
/// Deliberately plain. The mockup does not cover onboarding, so this is built
/// from the same primitives as everything else rather than being invented as a
/// new layout — a clean sequence of three questions, no illustrations, no
/// unreviewed flourishes.
class OnboardingController extends Notifier<OnboardingDraft> {
  @override
  OnboardingDraft build() => const OnboardingDraft();

  void setName(String value) =>
      state = state.copyWith(name: value, error: null);

  void setPin(String value) => state = state.copyWith(pin: value, error: null);

  void setAllowance(Money value) =>
      state = state.copyWith(allowance: value, error: null);

  void togglePocket(String catalogueId) {
    final chosen = {...state.chosenCatalogueIds};
    if (!chosen.remove(catalogueId)) {
      if (chosen.length >= maximumPockets) {
        state = state.copyWith(
          error: 'A maximum of $maximumPockets pockets. Take one off first.',
        );
        return;
      }
      chosen.add(catalogueId);
    }
    state = state.copyWith(chosenCatalogueIds: chosen, error: null);
  }

  void next() {
    if (!state.canAdvance) return;
    final index = state.step.index;
    if (index + 1 < OnboardingStep.values.length) {
      state = state.copyWith(step: OnboardingStep.values[index + 1]);
    }
  }

  void back() {
    final index = state.step.index;
    if (index > 0) {
      state = state.copyWith(step: OnboardingStep.values[index - 1], error: null);
    }
  }

  /// Writes everything, in order, then marks onboarding complete.
  Future<bool> finish() async {
    if (!state.pocketsAreValid || state.submitting) return false;
    state = state.copyWith(submitting: true, error: null);

    try {
      final now = ref.read(nowProvider)();
      final userDao = ref.read(userDaoProvider);
      final templateDao = ref.read(pocketTemplateDaoProvider);

      final userId = await userDao.createUser(
        displayName: state.name.trim(),
        // NFR-04: the PIN is hashed before it reaches the DAO, which has no way
        // to tell a hash from a plaintext and so must never be handed one.
        pinHash: hashPin(state.pin),
        now: now,
      );

      final allowanceId = await ref.read(allowanceDaoProvider).createAllowance(
            userId: userId,
            total: state.allowance,
            asOf: now,
          );

      final catalogue = await templateDao.catalogue();
      final chosen = catalogue
          .where((entry) => state.chosenCatalogueIds.contains(entry.catalogueId))
          .toList()
        ..sort((a, b) => a.displayOrder.compareTo(b.displayOrder));

      for (var i = 0; i < chosen.length; i++) {
        final entry = chosen[i];
        await templateDao.createTemplate(
          userId: userId,
          name: entry.name,
          // The catalogue only suggests. From here it is the student's to
          // change, on this pocket and on any they invent later.
          isEssential: entry.defaultEssential,
          colourIndex: i % 10,
          displayOrder: i,
          catalogueId: entry.catalogueId,
          now: now,
        );
      }

      await ref.read(budgetPocketDaoProvider).instantiatePeriod(
            allowanceId: allowanceId,
            userId: userId,
            now: now,
          );

      await userDao.completeOnboarding(userId, now: now);
      state = state.copyWith(submitting: false);
      return true;
    } catch (error) {
      state = state.copyWith(submitting: false, error: '$error');
      return false;
    }
  }

  /// The catalogue entries suggested by default: the essentials, plus enough
  /// others to clear BR-09's floor of three.
  static Set<String> defaultSelection(List<PocketCatalogueRow> catalogue) {
    final essentials = catalogue
        .where((e) => e.defaultEssential)
        .map((e) => e.catalogueId)
        .take(maximumPockets)
        .toSet();
    if (essentials.length >= minimumPockets) return essentials;
    return {
      ...essentials,
      ...catalogue
          .map((e) => e.catalogueId)
          .where((id) => !essentials.contains(id))
          .take(minimumPockets - essentials.length),
    };
  }
}

/// NFR-04. A PIN is never stored in plaintext.
///
/// SHA-256 is what this project can justify without pulling a native
/// key-derivation dependency into a student build. It is not what a bank would
/// ship: a four-digit PIN has ten thousand possibilities and a plain hash of one
/// falls to a lookup table in milliseconds. The reason it holds here is that the
/// database never leaves the handset (NFR-03) and the PIN unlocks nothing on the
/// server. If that ever changes, this is the function to replace, and it is the
/// only one.
String hashPin(String pin) => sha256.convert(utf8.encode(pin)).toString();

final onboardingControllerProvider =
    NotifierProvider<OnboardingController, OnboardingDraft>(
  OnboardingController.new,
);
