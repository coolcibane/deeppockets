/// The optional half of the reason string: a model rewrite for phrasing.
///
/// Everything here is an enhancement. The reason a student reads is built by
/// `reason_service.dart` from the ranking's own numbers before this file is
/// consulted, and it is what they read if this file fails, times out, is
/// unconfigured, or returns something it made up. See [ReasonService.enrich]
/// for the guard that decides whether an answer is used at all.
library;

import 'dart:convert';

import 'package:http/http.dart' as http;

import '../../core/env.dart';
import 'reason_service.dart';

/// Rewrites a reason with Groq's chat completions API.
class GroqReasonRewriter implements ReasonRewriter {
  GroqReasonRewriter({
    required String apiKey,
    http.Client? client,
    this.model = defaultModel,
    Uri? endpoint,
  })  : _authorization = 'Bearer $apiKey',
        _client = client ?? http.Client(),
        _endpoint = endpoint ?? Uri.parse(defaultEndpoint);

  /// A rewriter, or null when this build carries no usable key.
  ///
  /// Null is the expected result of a fresh checkout, and it is why the wiring
  /// reads `ReasonService(rewriter: GroqReasonRewriter.fromEnv())` — the same
  /// line whether or not anyone has filled in `.env`.
  static GroqReasonRewriter? fromEnv({http.Client? client}) {
    if (!Env.isConfigured(Env.groqApiKey)) return null;
    return GroqReasonRewriter(apiKey: Env.groqApiKey, client: client);
  }

  static const String defaultEndpoint =
      'https://api.groq.com/openai/v1/chat/completions';

  /// The smallest model that can reorder a clause. This task is rephrasing one
  /// short sentence, not reasoning, and a larger model would spend latency on
  /// nothing — latency being the only thing that can make this feature worse
  /// than not having it.
  static const String defaultModel = 'llama-3.1-8b-instant';

  /// The rules the model is held to. They are restated as a check in
  /// [ReasonService.isFaithful], because a prompt is a request and a check is a
  /// guarantee.
  static const String systemPrompt =
      'You rewrite one short sentence for a South African student budgeting '
      'app. Rules: keep every number, price and distance exactly as given and '
      'invent none; keep the rand format R1 234,56 and the comma decimal; keep '
      'any {pocket} placeholder unchanged; if the offer is sponsored, say so; '
      'stay under 120 characters; reply with the sentence alone, no quotes and '
      'no explanation.';

  /// Held as the header it becomes, so the key itself is never a field
  /// anything else can read off the object.
  final String _authorization;
  final http.Client _client;
  final Uri _endpoint;
  final String model;

  @override
  Future<String?> rewrite(ReasonFacts facts, String template) async {
    final response = await _client.post(
      _endpoint,
      headers: {
        'Authorization': _authorization,
        'Content-Type': 'application/json',
      },
      body: jsonEncode({
        'model': model,
        // Low but not zero: the point of the call is nicer phrasing, and at 0
        // it returns the template back with the words in a different order.
        'temperature': 0.3,
        // One sentence. A cap is cheaper than a long answer this code would
        // then reject for length.
        'max_tokens': 64,
        'messages': [
          {'role': 'system', 'content': systemPrompt},
          {
            'role': 'user',
            'content': jsonEncode({
              'facts': facts.toPromptJson(),
              'sentence': template,
            }),
          },
        ],
      }),
    );

    if (response.statusCode != 200) return null;

    // A captive portal on campus wifi answers 200 with a login page, so a body
    // that is not JSON at all is an expected failure here, not a bug.
    final Object? body;
    try {
      body = jsonDecode(response.body);
    } on FormatException {
      return null;
    }
    if (body is! Map) return null;
    final choices = body['choices'];
    if (choices is! List || choices.isEmpty) return null;
    final choice = choices.first;
    if (choice is! Map) return null;
    final message = choice['message'];
    if (message is! Map) return null;
    final content = message['content'];
    if (content is! String) return null;

    // Models like to wrap a one-line answer in quotes however firmly they are
    // asked not to. Stripping them here is kinder than rejecting the whole
    // answer over punctuation.
    return content.trim().replaceAll(RegExp(r'^["“”]|["“”]$'), '');
  }

  /// Releases the client this rewriter created.
  void close() => _client.close();
}
