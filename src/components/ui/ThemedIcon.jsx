import React from 'react';
import { useSettingsStore } from '../../store/useSettingsStore';

/**
 * Black stroke SVG icon from public/icons, inverted in dark themes.
 * @param {Object} props
 * @param {string} props.src - Icon URL.
 * @param {number} [props.size=18] - Size in px.
 * @param {string} [props.className]
 */
export const ThemedIcon = ({ src, size = 18, className = '' }) => {
    const activeTheme = useSettingsStore((s) => s.activeTheme);

    return (
        <img
            src={src}
            alt=""
            aria-hidden="true"
            width={size}
            height={size}
            className={`shrink-0 object-contain ${className}`}
            style={{ filter: activeTheme === 'light' ? 'none' : 'invert(1)' }}
        />
    );
};
