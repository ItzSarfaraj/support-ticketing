import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getAlertCount } from '../api/alerts';

const AlertCountContext = createContext(null);
export const useAlertCount = () => useContext(AlertCountContext);

export function AlertCountProvider({ children }) {
  const [count, setCount] = useState(0);
  const [breaching, setBreaching] = useState(0);

  const refresh = useCallback(() => {
    getAlertCount()
      .then((result) => {
        setCount(result.count);
        setBreaching(result.breaching);
      })
      .catch(() => {}); // a failed refresh just keeps the old number
  }, []);

  // Refresh once now, then once a minute
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => clearInterval(timer);
  }, [refresh]);

  return (
    <AlertCountContext.Provider value={{ count, breaching, refresh }}>
      {children}
    </AlertCountContext.Provider>
  );
}