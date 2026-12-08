import { useEffect } from 'react';
import { useLabRunStore } from '../store/useLabRunStore';
import { LAB_SERVER, SERVER_STATUS } from '../constants/labs';

/** Checks the lab server on mount, on window focus and periodically with backoff. */
export function useServerPolling() {
    const checkServer = useLabRunStore((s) => s.checkServer);
    const status = useLabRunStore((s) => s.serverStatus);

    useEffect(() => {
        checkServer();
        window.addEventListener('focus', checkServer);
        return () => window.removeEventListener('focus', checkServer);
    }, [checkServer]);

    useEffect(() => {
        let delay = LAB_SERVER.POLL_MS[status] ?? LAB_SERVER.POLL_MS[SERVER_STATUS.UNKNOWN];
        let timer;
        let stopped = false;

        const tick = async () => {
            if (!document.hidden) await checkServer();
            if (stopped) return;
            delay = Math.min(delay * 2, LAB_SERVER.MAX_POLL_MS);
            timer = setTimeout(tick, delay);
        };

        timer = setTimeout(tick, delay);
        return () => {
            stopped = true;
            clearTimeout(timer);
        };
    }, [status, checkServer]);
}
