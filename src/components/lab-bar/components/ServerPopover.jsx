import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SERVER_START_COMMANDS, SERVER_STATUS } from '../../../constants/labs';
import { useLabRunStore } from '../../../store/useLabRunStore';
import { useTheme } from '../../../store/useSettingsStore';
import { serverStatusColor } from '../../../utils/serverStatusColor';

export const ServerPopover = ({ status, onClose }) => {
    const { t } = useTranslation();
    const theme = useTheme();
    const checkServer = useLabRunStore((state) => state.checkServer);
    const [isChecking, setIsChecking] = useState(false);
    const color = serverStatusColor(status, theme);
    const showStartCommands = status === SERVER_STATUS.OFFLINE || status === SERVER_STATUS.UNKNOWN;

    const handleCheck = async () => {
        setIsChecking(true);
        try {
            await checkServer();
        } finally {
            setIsChecking(false);
        }
    };

    return (
        <div
            id="lab-server-popover"
            role="dialog"
            aria-label={t('labPanel:serverPopover.title')}
            className="absolute bottom-0 right-full z-50 mr-2 w-64 rounded-md border p-3 text-left text-xs shadow-lg"
            style={{
                backgroundColor: theme.sidebar.bg,
                borderColor: theme.sidebar.border,
                color: theme.text.label,
            }}
        >
            <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                    <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                    />
                    <strong style={{ color: theme.text.label }}>{t(`labPanel:server.${status}`)}</strong>
                </div>
                <button
                    type="button"
                    aria-label={t('labPanel:serverPopover.close')}
                    onClick={onClose}
                    className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-base leading-none transition-colors hover:bg-[var(--hover)]"
                    style={{ '--hover': `${theme.text.label}20` }}
                >
                    ×
                </button>
            </div>
            <p className="mb-2">{t(`labPanel:serverHint.${status}`)}</p>
            {showStartCommands && (
                <>
                    <div className="mb-3 space-y-2">
                        {SERVER_START_COMMANDS.map(({ platform, command }) => (
                            <div key={platform}>
                                <p className="mb-1 text-[10px]">{t(`labPanel:serverPopover.${platform}`)}</p>
                                <pre
                                    className="overflow-x-auto rounded px-2 py-1 font-mono text-[10px]"
                                    style={{ backgroundColor: theme.sidebar.inputBg, color: theme.text.code }}
                                >
                                    {command}
                                </pre>
                            </div>
                        ))}
                    </div>
                </>
            )}
            <button
                type="button"
                disabled={isChecking}
                onClick={handleCheck}
                className="w-full cursor-pointer rounded border px-2 py-1 font-medium transition-opacity hover:opacity-80 disabled:cursor-wait disabled:opacity-60"
                style={{ borderColor: theme.sidebar.border, color: theme.text.label }}
            >
                {t(`labPanel:serverPopover.${isChecking ? 'checking' : 'recheck'}`)}
            </button>
        </div>
    );
};
