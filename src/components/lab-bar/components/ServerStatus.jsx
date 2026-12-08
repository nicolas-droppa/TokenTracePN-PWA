import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SERVER_STATUS } from '../../../constants/labs';
import { useDismiss } from '../../../hooks/useDismiss';
import { useLabRunStore } from '../../../store/useLabRunStore';
import { useTheme } from '../../../store/useSettingsStore';
import { serverStatusColor } from '../../../utils/serverStatusColor';
import { ThemedIcon } from '../../ui/ThemedIcon';
import { ServerPopover } from './ServerPopover';

export const ServerStatus = () => {
    const { t } = useTranslation();
    const theme = useTheme();
    const status = useLabRunStore((state) => state.serverStatus);
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef(null);
    const color = serverStatusColor(status, theme);
    const statusText = t(`labPanel:server.${status}`);
    const hint = t(`labPanel:serverHint.${status}`);
    const closePopover = useCallback(() => setIsOpen(false), []);

    useDismiss(rootRef, isOpen, closePopover);

    return (
        <div ref={rootRef} className="relative flex w-full justify-center">
            <button
                type="button"
                title={`${statusText}. ${hint}`}
                aria-label={`${statusText}. ${hint}`}
                aria-expanded={isOpen}
                aria-haspopup="dialog"
                aria-controls={isOpen ? 'lab-server-popover' : undefined}
                onClick={() => setIsOpen((open) => !open)}
                className="group relative flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--hover)] focus-visible:outline focus-visible:outline-2"
                style={{ '--hover': `${theme.text.label}14`, outlineColor: theme.place.stroke }}
            >
                <ThemedIcon src={`${import.meta.env.BASE_URL}icons/server.svg`} size={18} />
                <span
                    aria-hidden="true"
                    className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: color, boxShadow: `0 0 0 2px ${theme.sidebar.bg}` }}
                />
            </button>

            {isOpen && <ServerPopover status={status} onClose={closePopover} />}
        </div>
    );
};
