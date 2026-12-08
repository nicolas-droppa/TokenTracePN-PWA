import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../store/useSettingsStore';
import { usePetriStore } from '../../../store/usePetriStore';
import { ElementForm } from '../../inspector/ElementForm';
import { selectInspectedElement } from '../../../store/slices/editorSlice';
import { Divider } from '../../ui/Divider';
import { usePopupPosition } from '../../../hooks/canvas/usePopupPosition';
import { useDismiss } from '../../../hooks/useDismiss';
import { MOBILE_MEDIA_QUERY } from '../../../constants/workspace';
import { CANVAS_CONFIG } from '../../../constants/layout';
import { useMediaQuery } from '../../../hooks/useMediaQuery';

export const ElementPopup = ({ width, height, pan, zoom }) => {
    const element = usePetriStore(selectInspectedElement);

    if (!element) return null;

    return <PopupCard element={element} width={width} height={height} pan={pan} zoom={zoom} />;
};

const PopupCard = ({ element, width, height, pan, zoom }) => {
    const { t } = useTranslation('canvas');
    const closeInspector = usePetriStore((s) => s.closeInspector);

    const select = usePetriStore((s) => s.select);

    const back = closeInspector;
    const close = useCallback(() => {
        closeInspector();
        select(null);
    }, [closeInspector, select]);
    const handleDismiss = useCallback((reason) => {
        if (reason === 'escape') {
            closeInspector();
            return;
        }
        close();
    }, [close, closeInspector]);

    const places = usePetriStore((s) => s.places);
    const transitions = usePetriStore((s) => s.transitions);
    const theme = useTheme();

    const { popupRef, position } = usePopupPosition(element, {
        pan,
        zoom,
        width,
        height,
        places,
        transitions,
    });

    useDismiss(popupRef, Boolean(element), handleDismiss);

    const typeLabel = element.type ? t(`common:net.${element.type}`) : '';

    const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);

    const cornerOffset = CANVAS_CONFIG.RULER_THICKNESS_PX + CANVAS_CONFIG.MOBILE_POPUP_POSITION_OFFSET_IN_CANVAS_PX;

    const positionStyle = isMobile
        ? { right: cornerOffset, bottom: cornerOffset }
        : { left: position?.left ?? 0, top: position?.top ?? 0 };

    return (
        <div
            ref={popupRef}
            className="absolute z-20 w-48 overflow-hidden rounded-lg border"
            style={{
                ...positionStyle,
                visibility: isMobile || position ? 'visible' : 'hidden',
                backgroundColor: theme.sidebar.bg,
                borderColor: theme.sidebar.border,
            }}
        >
            <div className="px-3 pb-2 pt-2">
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        aria-label={t('popup.back')}
                        title={t('popup.back')}
                        onClick={back}
                        className="-ml-1 flex size-6 shrink-0 items-center justify-center rounded-md text-base leading-none transition-colors hover:bg-[var(--hover)]"
                        style={{ color: theme.text.label, '--hover': `${theme.text.label}1f` }}
                    >
                        ‹
                    </button>

                    <div
                        className="flex-1 text-center text-[9px] font-medium uppercase tracking-[0.15em]"
                        style={{ color: theme.text.label }}
                    >
                        {typeLabel}
                    </div>

                    <button
                        type="button"
                        aria-label={t('popup.close')}
                        onClick={close}
                        className="-mr-1 flex size-6 shrink-0 items-center justify-center rounded-md text-base leading-none transition-colors hover:bg-[var(--hover)]"
                        style={{ color: theme.text.label, '--hover': `${theme.text.label}1f` }}
                    >
                        ×
                    </button>
                </div>

                {element.type === 'arc' ? (
                    <div
                        className="mt-1 flex items-center justify-center gap-1 font-mono text-[11px] tracking-[0.02em]"
                        style={{ color: theme.text.token }}
                        title={`${element.source} → ${element.target}`}
                    >
                        <span className="min-w-0 truncate">{element.source}</span>
                        <span className="shrink-0" style={{ color: theme.text.label }}>→</span>
                        <span className="min-w-0 truncate">{element.target}</span>
                    </div>
                ) : (
                    <div
                        className="mt-1 truncate text-center font-mono text-[11px] tracking-[0.02em]"
                        style={{ color: theme.text.token }}
                        title={element.id}
                    >
                        id: {element.id}
                    </div>
                )}
            </div>

            <Divider />

            <div className="px-3 pb-3 pt-1">
                <ElementForm element={element} />
            </div>
        </div>
    );
};
