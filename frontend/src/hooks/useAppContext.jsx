import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [systemStatus, setSystemStatus] = useState(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState('');

  const refreshStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError('');
    try {
      const data = await api.getStatus();
      setSystemStatus(data);
    } catch (err) {
      setStatusError(err.message || 'Unable to reach DejaFix backend');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  return (
    <AppContext.Provider
      value={{
        memoryEnabled,
        setMemoryEnabled,
        systemStatus,
        statusLoading,
        statusError,
        refreshStatus,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
