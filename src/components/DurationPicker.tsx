import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { parseCustomDuration } from '@/features/app-limits/limitSchema';
import { spacing } from '@/theme';
import { formatDuration } from '@/utils/duration';

import { Chip, ChipRow } from './Chip';
import { TextField } from './TextField';

export type DurationPickerProps = {
  valueSeconds: number;
  onChange: (seconds: number) => void;
  presets: number[];
  /** Label used for a preset of 0 seconds (e.g. "Off"). */
  zeroLabel?: string;
  allowCustom?: boolean;
  testIDPrefix?: string;
};

/** Preset chips plus an optional custom hours/minutes entry (spec §7.4). */
export function DurationPicker({ valueSeconds, onChange, presets, zeroLabel = 'Off', allowCustom = true, testIDPrefix = 'duration' }: DurationPickerProps) {
  const isPreset = presets.includes(valueSeconds);
  const [custom, setCustom] = useState(!isPreset);
  const [hours, setHours] = useState(isPreset ? '' : String(Math.floor(valueSeconds / 3600) || ''));
  const [minutes, setMinutes] = useState(isPreset ? '' : String(Math.floor((valueSeconds % 3600) / 60) || ''));
  const [error, setError] = useState<string | null>(null);

  const applyCustom = (h: string, m: string) => {
    setHours(h);
    setMinutes(m);
    const parsed = parseCustomDuration(h, m);
    if (parsed === null) {
      setError('Use whole numbers only');
      return;
    }
    setError(null);
    onChange(parsed);
  };

  return (
    <View style={styles.wrap}>
      <ChipRow>
        {presets.map((p) => (
          <Chip
            key={p}
            testID={`${testIDPrefix}-${p}`}
            label={p === 0 ? zeroLabel : formatDuration(p)}
            selected={!custom && valueSeconds === p}
            onPress={() => {
              setCustom(false);
              setError(null);
              onChange(p);
            }}
          />
        ))}
        {allowCustom ? <Chip testID={`${testIDPrefix}-custom`} label="Custom" selected={custom} onPress={() => setCustom(true)} /> : null}
      </ChipRow>
      {custom ? (
        <View style={styles.customRow}>
          <TextField label="Hours" keyboardType="number-pad" value={hours} onChangeText={(t) => applyCustom(t, minutes)} placeholder="0" suffix="h" maxLength={2} testID={`${testIDPrefix}-hours`} />
          <TextField label="Minutes" keyboardType="number-pad" value={minutes} onChangeText={(t) => applyCustom(hours, t)} placeholder="0" suffix="m" maxLength={3} testID={`${testIDPrefix}-minutes`} error={error} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  customRow: { flexDirection: 'row', gap: spacing.md },
});
