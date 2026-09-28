/**
 * Measure performance — the NFR figures, taken on the phone in hand.
 *
 * Pushed from Settings, beside the other diagnostics. Two halves:
 *
 * - **Cold start**, stamped on every launch (`lib/startupTiming.ts`) and
 *   summarised here. Relaunch the app a few times — swipe it away, open it —
 *   and the median is the figure.
 * - **The rest**, run on demand against a scratch database
 *   (`bench/benchmarks.ts`): migration, the onboarding write, allocation save,
 *   and search on both paths.
 *
 * "Copy results" puts everything on the clipboard with the build and device
 * block, so a figure in the report can be tied to the phone and publish it was
 * measured on.
 */

import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InfoRow, Section } from '@/components/profile';
import { runBenchmarks, type BenchResults } from '@/bench/benchmarks';
import { describe, summarise } from '@/bench/stats';
import { getBuildInfo, toClipboardReport } from '@/lib/buildInfo';
import { useGoBack } from '@/lib/navigation';
import { clearStartupHistory, startupHistory } from '@/lib/startupTiming';
import { clockTime } from '@/sync/syncWords';
import { Button, ScreenShell, Text, useTheme } from '@/theme';

export default function BenchmarksScreen() {
  const theme = useTheme();
  const goBack = useGoBack('/settings');
  const [history, setHistory] = useState(startupHistory);
  const startup = summarise(history.map((sample) => sample.ms));

  const [running, setRunning] = useState<string | null>(null);
  const [results, setResults] = useState<BenchResults | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const run = async () => {
    // The loading button still takes a tap; a second run over the first would
    // halve the phone's attention and double every figure.
    if (running !== null) return;
    setFailure(null);
    setCopied(false);
    try {
      setResults(await runBenchmarks(setRunning));
    } catch (error) {
      setFailure(`The run stopped — ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setRunning(null);
    }
  };

  const report = () => {
    const lines = [
      'Deep Pockets — NFR measurements',
      `Cold start (bundle start to first screen): ${describe(startup)}`,
      ...history.map((s) => `  launch ${new Date(s.at).toISOString()}: ${s.ms} ms (${s.screen})`),
    ];
    if (results !== null) {
      lines.push(
        `Run at ${new Date(results.ranAt).toISOString()}`,
        `Migration, fresh install: ${Math.round(results.migrationMs)} ms`,
        `Onboarding write: ${Math.round(results.onboardingMs)} ms`,
        `Allocation save: ${describe(results.allocationSave)}`,
        `Search, local path: ${describe(results.localSearch)}`,
        `Search, AI path: ${describe(results.aiSearch)}; fell back ${results.aiFallbacks}`
      );
    }
    lines.push('', toClipboardReport(getBuildInfo()));
    return lines.join('\n');
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Measure performance" onBack={goBack}>
        <Section title="Cold start">
          <Text variant="meta" color={theme.color.inkMute}>
            From the moment the app’s code starts to the first screen you can use — the lock,
            Home or sign-in. It leaves out the phone starting the app and, in Expo Go, Expo Go
            itself, which happen before any of this app’s code runs. Close the app fully and open
            it again a few times; each launch adds a figure.
          </Text>
          <InfoRow label="Median of launches" value={describe(startup)} />
          {history
            .slice(-5)
            .reverse()
            .map((sample) => (
              <InfoRow
                key={sample.at}
                label={`${clockTime(new Date(sample.at))} · ${sample.screen}`}
                value={`${sample.ms} ms`}
              />
            ))}
          <Button
            tier="quiet"
            label="Forget these launches"
            onPress={() => {
              clearStartupHistory();
              setHistory([]);
            }}
          />
        </Section>

        <Section title="Saving and searching">
          <Text variant="meta" color={theme.color.inkMute}>
            Runs against a scratch copy of the database made for the run and deleted after it —
            your own pockets are not touched. The AI search needs signal and asks the server once
            per query.
          </Text>
          {results !== null ? (
            <>
              <InfoRow label="Migration, fresh install" value={`${Math.round(results.migrationMs)} ms`} />
              <InfoRow label="Onboarding write" value={`${Math.round(results.onboardingMs)} ms`} />
              <InfoRow label="Allocation save" value={describe(results.allocationSave)} />
              <InfoRow label="Search, no signal" value={describe(results.localSearch)} />
              <InfoRow
                label="Search, with AI"
                value={
                  results.aiFallbacks === 0
                    ? describe(results.aiSearch)
                    : `${describe(results.aiSearch)} · ${results.aiFallbacks} fell back`
                }
              />
            </>
          ) : null}
          {running !== null ? (
            <Text variant="meta" color={theme.color.subLine}>
              {`${running}…`}
            </Text>
          ) : null}
          {failure !== null ? (
            <Text variant="meta" color={theme.color.subLine}>
              {failure}
            </Text>
          ) : null}
        </Section>

        <View style={{ rowGap: theme.spacing.space2 }}>
          <Button
            label={results === null ? 'Run the benchmarks' : 'Run them again'}
            loadingLabel={running === null ? undefined : 'Running…'}
            onPress={() => void run()}
          />
          <Button
            tier="secondary"
            label={copied ? 'Copied' : 'Copy results'}
            onPress={async () => {
              await Clipboard.setStringAsync(report());
              setCopied(true);
            }}
          />
        </View>
      </ScreenShell>
    </SafeAreaView>
  );
}
