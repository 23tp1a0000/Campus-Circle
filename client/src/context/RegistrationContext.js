import { createContext, useCallback, useContext, useMemo, useState } from 'react';

// Holds registration progress ONLY in memory (component state) — never in
// localStorage/sessionStorage. A page refresh loses progress by design (see
// docs/authentication.md and the design spec's rule against persisting
// sensitive registration state) rather than risk leaking a partially-verified
// signup. Non-sensitive fields (full name, hall ticket, selected college) are
// kept here too, purely so Back/Next doesn't re-ask for them.
const RegistrationContext = createContext(null);

const initialState = {
  phone: '',
  registrationToken: null,
  tokenExpiresAt: null,
  resendAfterSeconds: 30,
  idCardUploaded: false,
  idCardPreview: null, // object URL for the chosen image, revoked on reset
  fullName: '',
  hallTicketNumber: '',
  collegeId: '',
};

export function RegistrationProvider({ children }) {
  const [state, setState] = useState(initialState);

  const setPhone = useCallback((phone) => setState((s) => ({ ...s, phone })), []);

  const setResendAfter = useCallback(
    (resendAfterSeconds) => setState((s) => ({ ...s, resendAfterSeconds })),
    []
  );

  const setVerified = useCallback(
    (phone, registrationToken, expiresIn) =>
      setState((s) => ({
        ...s,
        phone,
        registrationToken,
        tokenExpiresAt: Date.now() + expiresIn * 1000,
      })),
    []
  );

  const setIdCard = useCallback(
    (uploaded, previewUrl) =>
      setState((s) => {
        if (s.idCardPreview) URL.revokeObjectURL(s.idCardPreview);
        return { ...s, idCardUploaded: uploaded, idCardPreview: uploaded ? previewUrl : null };
      }),
    []
  );

  const setStudentDetails = useCallback(
    (fields) => setState((s) => ({ ...s, ...fields })),
    []
  );

  const reset = useCallback(() => {
    setState((s) => {
      if (s.idCardPreview) URL.revokeObjectURL(s.idCardPreview);
      return initialState;
    });
  }, []);

  const hasValidToken = Boolean(state.registrationToken && state.tokenExpiresAt > Date.now());

  const value = useMemo(
    () => ({
      ...state,
      hasValidToken,
      setPhone,
      setResendAfter,
      setVerified,
      setIdCard,
      setStudentDetails,
      reset,
    }),
    [state, hasValidToken, setPhone, setResendAfter, setVerified, setIdCard, setStudentDetails, reset]
  );

  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
}

export function useRegistration() {
  const ctx = useContext(RegistrationContext);
  if (!ctx) throw new Error('useRegistration must be used within RegistrationProvider');
  return ctx;
}
