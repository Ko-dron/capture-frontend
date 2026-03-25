import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

export default function LoadingBar() {
  const [loading, setLoading] = useState(false);
  const activeCount = useRef(0);

  const increment = useCallback(() => {
    activeCount.current++;
    setLoading(true);
  }, []);

  const decrement = useCallback(() => {
    activeCount.current = Math.max(0, activeCount.current - 1);
    if (activeCount.current === 0) setLoading(false);
  }, []);

  useEffect(() => {
    const reqId = api.interceptors.request.use(
      (config) => { increment(); return config; },
      (err) => { decrement(); return Promise.reject(err); }
    );
    const resId = api.interceptors.response.use(
      (res) => { decrement(); return res; },
      (err) => { decrement(); return Promise.reject(err); }
    );
    return () => {
      api.interceptors.request.eject(reqId);
      api.interceptors.response.eject(resId);
    };
  }, [increment, decrement]);

  return (
    <AnimatePresence>
      {loading && (
        <motion.div
          className="fixed top-0 left-0 right-0 z-[110] h-0.5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="h-full bg-accent rounded-r-full"
            initial={{ width: '0%' }}
            animate={{ width: ['0%', '60%', '80%', '90%'] }}
            transition={{ duration: 8, ease: 'easeOut' }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
