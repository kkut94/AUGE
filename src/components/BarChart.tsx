import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radii, spacing, useTheme } from '@/theme';
import { formatDuration, formatDurationLong } from '@/utils/duration';

import { AugeText } from './AugeText';

export type BarDatum = { key: string; label: string; /** seconds */ value: number; /** Short axis label; empty to hide. */ axisLabel?: string };

export type BarChartProps = {
  data: BarDatum[];
  height?: number;
  /** Optional reference line (e.g. daily budget), in seconds. */
  referenceValue?: number;
  referenceLabel?: string;
  accessibilityLabel: string;
};

/**
 * Single-series vertical bar chart (one hue, no legend). Tap a bar to read
 * its exact value; every bar carries a screen-reader label so the data is
 * never available only visually.
 */
export function BarChart({ data, height = 150, referenceValue, referenceLabel, accessibilityLabel }: BarChartProps) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<string | null>(null);
  const max = Math.max(1, referenceValue ?? 0, ...data.map((d) => d.value));
  const active = data.find((d) => d.key === selected);
  const gap = data.length > 20 ? 2 : 4;

  return (
    <View accessibilityLabel={accessibilityLabel}>
      <View style={styles.readout}>
        <AugeText variant="caption" color="textSecondary">
          {active ? active.label : 'Tap a bar for details'}
        </AugeText>
        <AugeText variant="subheading">{active ? formatDuration(active.value) : ' '}</AugeText>
      </View>
      <View style={[styles.plot, { height }]}>
        {referenceValue ? (
          <View pointerEvents="none" style={[styles.reference, { bottom: (referenceValue / max) * height, borderColor: colors.textMuted }]}>
            <AugeText variant="label" color="textSecondary" style={[styles.refLabel, { backgroundColor: colors.card }]}>
              {referenceLabel}
            </AugeText>
          </View>
        ) : null}
        <View style={[styles.bars, { gap }]}>
          {data.map((d) => {
            const h = d.value > 0 ? Math.max(4, (d.value / max) * height) : 0;
            const isSel = d.key === selected;
            return (
              <Pressable
                key={d.key}
                accessibilityRole="button"
                accessibilityLabel={`${d.label}: ${formatDurationLong(d.value)}`}
                onPress={() => setSelected(isSel ? null : d.key)}
                style={styles.barHit}>
                <View
                  style={[
                    styles.bar,
                    { height: h, backgroundColor: colors.primary, opacity: selected && !isSel ? 0.45 : 1 },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={[styles.axis, { gap, borderTopColor: colors.divider }]}>
        {data.map((d) => (
          // Labels may be wider than their bar (24 hourly bars), so each is centred
          // under its bar and allowed to overflow into the empty neighbours.
          <View key={d.key} style={styles.axisCell}>
            {d.axisLabel ? (
              <AugeText variant="label" color="textMuted" style={styles.axisLabel} maxFontSizeMultiplier={1.1}>
                {d.axisLabel}
              </AugeText>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

export type HBarDatum = { key: string; label: string; value: number; reference?: number };

/** Horizontal bars with text labels — app breakdown and budget adherence. */
export function HorizontalBars({ data, showReference }: { data: HBarDatum[]; showReference?: boolean }) {
  const { colors } = useTheme();
  const max = Math.max(1, ...data.map((d) => Math.max(d.value, showReference ? (d.reference ?? 0) : 0)));
  return (
    <View style={styles.hList}>
      {data.map((d) => {
        const over = showReference && d.reference !== undefined && d.value > d.reference;
        return (
          <View
            key={d.key}
            accessible
            accessibilityLabel={`${d.label}: ${formatDurationLong(d.value)}${showReference && d.reference ? ` of ${formatDurationLong(d.reference)} allowed${over ? ', over budget' : ''}` : ''}`}
            style={styles.hRow}>
            <View style={styles.hHeader}>
              <AugeText variant="bodyStrong" numberOfLines={1} style={styles.flex}>
                {d.label}
              </AugeText>
              <AugeText variant="caption" color={over ? 'error' : 'textSecondary'}>
                {formatDuration(d.value)}
                {showReference && d.reference ? ` / ${formatDuration(d.reference)}` : ''}
                {over ? ' · over' : ''}
              </AugeText>
            </View>
            <View style={[styles.hTrack, { backgroundColor: colors.track }]}>
              <View style={[styles.hFill, { width: `${(d.value / max) * 100}%`, backgroundColor: over ? colors.errorFill : colors.primary }]} />
              {showReference && d.reference ? (
                <View style={[styles.hMarker, { left: `${(d.reference / max) * 100}%`, backgroundColor: colors.text }]} />
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  readout: { minHeight: 44, marginBottom: spacing.sm },
  plot: { justifyContent: 'flex-end' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', height: '100%' },
  barHit: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  reference: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', zIndex: 1 },
  refLabel: { position: 'absolute', right: 0, top: -9, paddingHorizontal: 4, borderRadius: radii.xs },
  axis: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.xs },
  axisCell: { flex: 1, height: 14, overflow: 'visible' },
  // Absolutely centred on the bar so a label can be wider than its column.
  axisLabel: { position: 'absolute', width: 36, left: '50%', marginLeft: -18, textAlign: 'center', fontSize: 10 },
  hList: { gap: spacing.lg },
  hRow: { gap: spacing.xs },
  hHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  hTrack: { height: 10, borderRadius: radii.pill, overflow: 'visible', justifyContent: 'center' },
  hFill: { height: '100%', borderRadius: radii.pill },
  hMarker: { position: 'absolute', width: 2, height: 16, marginLeft: -1, borderRadius: 1 },
});
