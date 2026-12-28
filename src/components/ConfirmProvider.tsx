import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

import { ConfirmSheet } from './ConfirmSheet';

export type ConfirmOptions = {
  title: string;
  message?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  primaryStyle?: 'primary' | 'danger';
};

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

/**
 * Unified app-wide confirmation popup system.
 * Call `const confirm = useConfirm()` anywhere to prompt before exiting,
 * saving, replacing, or deleting with one consistent smooth popup.
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const settle = useCallback((result: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setOptions(null);
    if (resolve) resolve(result);
  }, []);

  const confirm = useCallback<ConfirmFn>((next) => {
    if (resolverRef.current) {
      resolverRef.current(false);
    }
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setOptions(next);
    });
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmSheet
        visible={options !== null}
        title={options?.title ?? ''}
        message={options?.message}
        primaryLabel={options?.primaryLabel ?? 'Confirm'}
        secondaryLabel={options?.secondaryLabel ?? 'Cancel'}
        primaryStyle={options?.primaryStyle ?? 'primary'}
        onPrimary={() => settle(true)}
        onSecondary={() => settle(false)}
        onClose={() => settle(false)}
      />
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used inside ConfirmProvider');
  }
  return ctx;
}
