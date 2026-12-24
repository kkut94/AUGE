import { useEffect, useState } from 'react';

import { PrimaryButton, type PrimaryButtonProps } from './PrimaryButton';

/**
 * Destructive action that needs a second tap within 4 seconds. Works the same
 * on every platform and with screen readers (no native alert required).
 */
export function ConfirmButton({ label, confirmLabel, onConfirm, ...rest }: Omit<PrimaryButtonProps, 'onPress'> & { confirmLabel: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <PrimaryButton
      {...rest}
      variant="danger"
      label={armed ? confirmLabel : label}
      accessibilityHint={armed ? 'Tap again to confirm' : 'Requires a second tap to confirm'}
      onPress={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    />
  );
}
