import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { listColleges } from '../services/collegeService';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [collegesLoaded, setCollegesLoaded] = useState(false);
  const [collegesLoading, setCollegesLoading] = useState(false);
  const [collegesError, setCollegesError] = useState(null);

  const loadColleges = useCallback(async ({ force = false } = {}) => {
    if (collegesLoading || (collegesLoaded && !force)) return colleges;
    setCollegesLoading(true);
    setCollegesError(null);
    try {
      const rows = await listColleges();
      setColleges(rows);
      setCollegesLoaded(true);
      return rows;
    } catch (error) {
      setCollegesError(error);
      throw error;
    } finally {
      setCollegesLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collegesLoading, collegesLoaded]);

  const value = useMemo(
    () => ({
      categories,
      setCategories,
      colleges,
      collegesLoaded,
      collegesLoading,
      collegesError,
      loadColleges,
    }),
    [categories, colleges, collegesLoaded, collegesLoading, collegesError, loadColleges]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
