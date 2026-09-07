import 'dart:convert';

import 'package:deep_pockets/core/env.dart';
import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/data/services/groq_rewriter.dart';
import 'package:deep_pockets/data/services/reason_service.dart';
import 'package:deep_pockets/domain/models/enums.dart';
import 'package:deep_pockets/domain/rules/pack_size_parser.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

/// T-364 .. T-376 — the optional Groq path (Step 5).
///
/// Every test here runs against a fake transport. Nothing in the suite touches
/// the network, and nothing needs a key: the whole point of this half of the
/// feature is that it is optional, so a checkout with an empty `.env` has to
/// pass the same tests a configured one does.
void main() {
  const facts = ReasonFacts(
    productName: 'Tastic Parboiled Rice 2kg',
    brand: 'Tastic',
    retailerName: 'Shoprite',
    price: Money(3680),
    unitPrice: UnitPrice(amount: Money(1840), unit: PackUnit.kg),
    isCheapestPerUnit: true,
    unitPriceGap: Money(420),
    comparatorLabel: 'the Checkers option',
    distanceKm: 1.2,
  );

  const template = 'R4,20 per kg cheaper than the Checkers option, '
      '1,2 km away.';

  /// A Groq that answers with [content], recording what it was asked.
  ({GroqReasonRewriter rewriter, List<http.Request> requests}) groq(
    String content, {
    int status = 200,
    String? rawBody,
  }) {
    final requests = <http.Request>[];
    final client = MockClient((request) async {
      requests.add(request);
      return http.Response(
        rawBody ??
            jsonEncode({
              'choices': [
                {
                  'message': {'role': 'assistant', 'content': content},
                },
              ],
            }),
        status,
        headers: {'content-type': 'application/json'},
      );
    });
    return (
      rewriter: GroqReasonRewriter(apiKey: 'gsk-test-key', client: client),
      requests: requests,
    );
  }

  group('the request', () {
    test('T-364 goes to Groq, bearing the key', () async {
      final g = groq('Cheaper by R4,20 per kg, 1,2 km away.');
      await g.rewriter.rewrite(facts, template);

      final request = g.requests.single;
      expect(request.method, 'POST');
      expect(request.url.toString(), GroqReasonRewriter.defaultEndpoint);
      expect(request.headers['Authorization'], 'Bearer gsk-test-key');
      expect(
        jsonDecode(request.body)['model'],
        GroqReasonRewriter.defaultModel,
      );
    });

    test('T-365 sends the facts and the sentence, and nothing else', () async {
      final g = groq('anything');
      await g.rewriter.rewrite(facts, template);

      final body = jsonDecode(g.requests.single.body) as Map<String, Object?>;
      final messages = body['messages'] as List;
      expect(messages, hasLength(2));
      expect((messages.first as Map)['role'], 'system');

      final sent = jsonDecode((messages.last as Map)['content'] as String)
          as Map<String, Object?>;
      expect(sent['sentence'], template);
      expect((sent['facts'] as Map)['unit_price'], 'R18,40 per kg');
      // NFR-05: no coordinates, no identifiers, no pocket name.
      expect(g.requests.single.body, isNot(contains('latitude')));
      expect(g.requests.single.body, isNot(contains('pocketName')));
    });

    test('T-366 caps the answer at one sentence', () async {
      final g = groq('anything');
      await g.rewriter.rewrite(facts, template);

      final body = jsonDecode(g.requests.single.body) as Map<String, Object?>;
      // A cap is cheaper than a long answer the service would then reject for
      // length.
      expect(body['max_tokens'], lessThanOrEqualTo(96));
    });
  });

  group('the answer', () {
    test('T-367 the content is what comes back', () async {
      final g = groq('Cheaper by R4,20 per kg, and 1,2 km away.');
      expect(
        await g.rewriter.rewrite(facts, template),
        'Cheaper by R4,20 per kg, and 1,2 km away.',
      );
    });

    test('T-368 surrounding quotes are stripped, not rejected', () async {
      // Models wrap a one-line answer in quotes however firmly they are asked
      // not to; throwing the answer away over punctuation would be wasteful.
      final g = groq('"Cheaper by R4,20 per kg, and 1,2 km away."');
      expect(
        await g.rewriter.rewrite(facts, template),
        'Cheaper by R4,20 per kg, and 1,2 km away.',
      );
    });

    test('T-369 a rate limit or an outage is null, not an exception', () async {
      for (final status in [401, 429, 500, 503]) {
        final g = groq('unused', status: status);
        expect(await g.rewriter.rewrite(facts, template), isNull,
            reason: 'HTTP $status');
      }
    });

    test('T-370 a body that is not the shape expected is null', () async {
      for (final body in [
        '{}',
        '{"choices": []}',
        '{"choices": [{}]}',
        '{"choices": [{"message": {}}]}',
        '{"choices": "not a list"}',
        '{"choices": ["not an object"]}',
        '{"choices": [{"message": "not an object"}]}',
        '{"choices": [{"message": {"content": 42}}]}',
        '[]',
        'not json at all',
      ]) {
        final g = groq('unused', rawBody: body);
        expect(await g.rewriter.rewrite(facts, template), isNull,
            reason: body);
      }
    });
  });

  group('configuration', () {
    test('T-371 no key means no rewriter, and that is a supported state', () {
      // The test build carries no `--dart-define`, which is exactly the state a
      // fresh checkout is in.
      expect(Env.groqApiKey, isEmpty);
      expect(GroqReasonRewriter.fromEnv(), isNull);
    });

    test('T-372 the placeholder from .env.example is not a key', () {
      expect(Env.isConfigured(''), isFalse);
      expect(Env.isConfigured('your-groq-api-key-here'), isFalse);
      expect(Env.isConfigured('gsk_a_real_looking_key'), isTrue);
    });

    test('T-373 a service with no rewriter still answers', () async {
      // The whole guarantee in one line: an unconfigured build produces the
      // same sentence, unrewritten.
      const service = ReasonService();
      expect(await service.enrich(facts, template), template);
    });
  });

  group('the two halves together', () {
    test('T-374 a good rewrite reaches the card', () async {
      final g = groq('Cheaper by R4,20 per kg, and only 1,2 km away.');
      final service = ReasonService(rewriter: g.rewriter);

      expect(
        await service.enrich(facts, template),
        'Cheaper by R4,20 per kg, and only 1,2 km away.',
      );
    });

    test('T-375 an outage reaches nobody', () async {
      final g = groq('unused', status: 503);
      final service = ReasonService(rewriter: g.rewriter);

      expect(await service.enrich(facts, template), template);
    });

    test('T-376 an invented number is stopped at the service, not the prompt',
        () async {
      // The system prompt asks for no new numbers. This test is here because
      // asking is not the same as enforcing.
      final g = groq('R4,20 per kg cheaper, 1,2 km away, and 20% off today.');
      final service = ReasonService(rewriter: g.rewriter);

      expect(await service.enrich(facts, template), template);
    });
  });
}
