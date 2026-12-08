import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../store/useSettingsStore';
import { usePetriStore } from '../../../store/usePetriStore';
import { selectSelectedElement } from '../../../store/slices/editorSlice';
import { usePopupPosition } from '../../../hooks/canvas/usePopupPosition';
import { useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts';
import { useDismiss } from '../../../hooks/useDismiss';
import { quickActionsFor, quickActionCommand } from '../helpers/quickActions';
import { arcTypeOptions } from '../../../core/arcTypeRules';
import { QUICK_ACTION_ICONS, QUICK_ACTION_SHORTCUTS } from '../../../constants/quickActions';
import { ThemedIcon } from '../../ui/ThemedIcon';
import { CANVAS_CONFIG } from '../../../constants/layout';

/**
 * Small bar of quick actions above the selected element.
 * Hidden while the full edit form is open, while renaming, dragging or running the simulation.
 */
export const QuickActionsBar = ({ width, height, pan, zoom, hidden = false }) => {
    const element = usePetriStore(selectSelectedElement);
    const inspectedId = usePetriStore((s) => s.inspectedId);
    const renamingId = usePetriStore((s) => s.renamingId);
    const isRunning = usePetriStore((s) => s.mode === 'run');

    if (!element || hidden || inspectedId || renamingId || isRunning) return null;

    return <Bar key={element.id} element={element} width={width} height={height} pan={pan} zoom={zoom} />;
};

const Bar = ({ element, width, height, pan, zoom }) => {
    const { t } = useTranslation('canvas');
    const theme = useTheme();
    const places = usePetriStore((s) => s.places);
    const transitions = usePetriStore((s) => s.transitions);
    const arcs = usePetriStore((s) => s.arcs);
    const execute = usePetriStore((s) => s.execute);
    const select = usePetriStore((s) => s.select);
    const openInspector = usePetriStore((s) => s.openInspector);
    const startRenaming = usePetriStore((s) => s.startRenaming);
    const deleteElement = usePetriStore((s) => s.deleteElement);
    const setAttribute = usePetriStore((s) => s.setAttribute);

    const [isTypeMenuOpen, setTypeMenuOpen] = useState(false);
    const typeMenuRef = useRef(null);
    const closeTypeMenu = useCallback(() => setTypeMenuOpen(false), []);
    useDismiss(typeMenuRef, isTypeMenuOpen, closeTypeMenu);

    const { popupRef, position } = usePopupPosition(element, {
        pan, zoom, width, height, places, transitions,
        sideHeight: CANVAS_CONFIG.EDIT_POPUP_HEIGHT_PX[element.type],
    });

    const net = { places, transitions, arcs };
    const actions = quickActionsFor(element, net);

    const run = (actionId) => {
        const command = quickActionCommand(actionId, element);
        if (command) return execute(command);

        switch (actionId) {
            case 'edit':
                return openInspector(element.id);
            case 'delete':
                return deleteElement(element.id);
            case 'rename':
                return startRenaming(element.id);
            case 'arcType':
                return setTypeMenuOpen((open) => !open);
            default:
                return undefined;
        }
    };

    const canRename = element.type !== 'arc';

    useKeyboardShortcuts([
        { codes: QUICK_ACTION_SHORTCUTS.delete, handler: () => deleteElement(element.id) },
        { codes: QUICK_ACTION_SHORTCUTS.rename, handler: () => startRenaming(element.id), enabled: canRename },
        {
            codes: QUICK_ACTION_SHORTCUTS.close,
            handler: () => (isTypeMenuOpen ? setTypeMenuOpen(false) : select(null)),
        },
    ]);

    return (
        <div
            ref={popupRef}
            role="toolbar"
            aria-label={t('quickActions.label')}
            className="absolute z-20 flex items-center gap-0.5 rounded-lg border p-1"
            style={{
                left: position?.left ?? 0,
                top: position?.top ?? 0,
                visibility: position ? 'visible' : 'hidden',
                backgroundColor: theme.sidebar.bg,
                borderColor: theme.sidebar.border,
            }}
        >
            {actions.map(({ id, disabledReason }) => {
                const label = t(`quickActions.${id}`);
                const isDisabled = Boolean(disabledReason);

                return (
                    <div key={id} className="relative" ref={id === 'arcType' ? typeMenuRef : undefined}>
                        <button
                            type="button"
                            // aria-disabled instead of disabled: disabled buttons get no hover, so no tooltip
                            aria-disabled={isDisabled}
                            aria-label={label}
                            title={isDisabled ? t(`quickActions.disabled.${disabledReason}`) : label}
                            onClick={() => !isDisabled && run(id)}
                            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                                isDisabled ? 'cursor-not-allowed opacity-30' : 'cursor-pointer hover:bg-[var(--hover)]'
                            }`}
                            style={{ '--hover': `${theme.text.label}1f` }}
                        >
                            <ThemedIcon src={QUICK_ACTION_ICONS[id]} size={18} className="opacity-90" />
                        </button>

                        {id === 'arcType' && isTypeMenuOpen && (
                            <ArcTypeMenu
                                options={arcTypeOptions(net, element)}
                                current={element.arcType}
                                onChoose={(type) => {
                                    setTypeMenuOpen(false);
                                    if (type !== element.arcType) setAttribute(element.id, 'type', type);
                                }}
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );
};

/**
 * Dropdown with arc types under the arc type button. Taken types stay visible but disabled.
 */
const ArcTypeMenu = ({ options, current, onChoose }) => {
    const { t } = useTranslation('canvas');
    const theme = useTheme();

    return (
        <div
            role="menu"
            className="absolute left-0 top-full z-30 mt-1 min-w-32 rounded-md border py-1"
            style={{ backgroundColor: theme.sidebar.bg, borderColor: theme.sidebar.border }}
        >
            {options.map(({ type, disabledReason }) => (
                <button
                    key={type}
                    type="button"
                    role="menuitemradio"
                    aria-checked={type === current}
                    aria-disabled={Boolean(disabledReason)}
                    title={disabledReason ? t(`quickActions.disabled.${disabledReason}`) : undefined}
                    onClick={() => !disabledReason && onChoose(type)}
                    className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs ${
                        disabledReason ? 'cursor-not-allowed opacity-40' : 'cursor-pointer hover:bg-[var(--hover)]'
                    }`}
                    style={{
                        '--hover': `${theme.text.label}1f`,
                        color: type === current ? theme.text.code : theme.text.label,
                        fontWeight: type === current ? 600 : 400,
                    }}
                >
                    {t(`common:arcTypes.${type}`)}
                </button>
            ))}
        </div>
    );
};
