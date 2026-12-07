import { createContext, useCallback, useContext, useMemo, useState } from 'react';

// Same in-memory-only rule as RegistrationContext: the reset token and phone
// never touch persistent storage.
const PasswordResetContext = createContext(null);

const initialState = { phone: '', resetToken: null, tokenExpiresAt: null };

export function PasswordResetProvider({ children }) {
  const [state, setState] = useState(initialState);

  const setPhone = useCallback((phone) => setState((s) => ({ ...s, phone })), []);

  const setVerified = useCallback(
    (phone, resetToken, expiresIn) =>
      setState({ phone, resetToken, tokenExpiresAt: Date.now() + expiresIn * 1000 }),
    []
  );

  const reset = useCallback(() => setState(initialState), []);

  const hasValidToken = Boolean(state.resetToken && state.tokenExpiresAt > Date.now());

  const value = useMemo(
    () => ({ ...state, hasValidToken, setPhone, setVerified, reset }),
    [state, hasValidToken, setPhone, setVerified, reset]
  );

  return <PasswordResetContext.Provider value={value}>{children}</PasswordResetContext.Provider>;
}

export function usePasswordReset() {
  const ctx = useContext(PasswordResetContext);
  if (!ctx) throw new Error('usePasswordReset must be used within PasswordResetProvider');
  return ctx;
}
