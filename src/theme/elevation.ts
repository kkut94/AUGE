import { Platform, type ViewStyle } from 'react-native';

import type { ElevationSpec } from './types';

/** Convert an elevation token into platform shadow styles. */
export function shadowStyle(spec: ElevationSpec, color: string): ViewStyle {
  if (Platform.OS === 'android') {
    return { elevation: spec.androidElevation, shadowColor: color };
  }
  return {
    shadowColor: color,
    shadowOpacity: spec.shadowOpacity,
    shadowRadius: spec.shadowRadius,
    shadowOffset: { width: 0, height: spec.shadowOffsetY },
  };
}
