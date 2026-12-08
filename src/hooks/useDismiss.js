import { useEffect } from 'react';

/** Calls onClose with the dismissal reason on an outside pointer down or Escape. */
export function useDismiss(ref, isOpen, onClose) {
    useEffect(() => {
        if (!isOpen) return undefined;

        const handlePointerDown = (event) => {
            const element = ref.current;
            if (!element || element.contains(event.target)) return;

            const activeElement = document.activeElement;
            if (activeElement && element.contains(activeElement)) activeElement.blur();
            onClose('outside');
        };
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') onClose('escape');
        };

        window.addEventListener('pointerdown', handlePointerDown);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('pointerdown', handlePointerDown);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [ref, isOpen, onClose]);
}
