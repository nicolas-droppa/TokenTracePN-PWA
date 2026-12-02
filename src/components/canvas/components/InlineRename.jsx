import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../store/useSettingsStore';
import { usePetriStore } from '../../../store/usePetriStore';
import { selectRenamingElement } from '../../../store/slices/editorSlice';
import { cellToCanvas } from '../../../utils/grid';
import { canvasToScreen } from '../../../hooks/canvas/helpers/canvasPanZoom';
import { NODE_CONFIG } from '../../../constants/layout';

const INPUT_WIDTH_PX = 140;

/**
 * Text field over the label of the node being renamed.
 * Enter or clicking elsewhere saves, Escape cancels. An empty label shows the id again.
 */
export const InlineRename = ({ pan, zoom }) => {
    const node = usePetriStore(selectRenamingElement);
    if (!node) return null;

    return <RenameInput key={node.id} node={node} pan={pan} zoom={zoom} />;
};

const RenameInput = ({ node, pan, zoom }) => {
    const { t } = useTranslation('canvas');
    const theme = useTheme();
    const setAttribute = usePetriStore((s) => s.setAttribute);
    const stopRenaming = usePetriStore((s) => s.stopRenaming);

    const [value, setValue] = useState(node.label ?? '');
    const finishedRef = useRef(false); // Enter and the blur after it must not save twice

    const finish = (save) => {
        if (finishedRef.current) return;
        finishedRef.current = true;

        const label = value.trim();
        if (save && label !== (node.label ?? '')) setAttribute(node.id, 'label', label);
        stopRenaming();
    };

    // Same place as the label drawn under the node (PlaceNode / TransitionNode)
    const center = canvasToScreen(cellToCanvas(node), pan, zoom);
    const labelOffset =
        (node.type === 'place' ? NODE_CONFIG.PLACE_RADIUS_PX + 13 : NODE_CONFIG.TRANSITION_SIZE_PX / 2 + 14) * zoom;

    return (
        <input
            autoFocus
            onFocus={(e) => e.target.select()}
            value={value}
            placeholder={node.id}
            aria-label={t('quickActions.rename')}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
                if (e.key === 'Enter') finish(true);
                if (e.key === 'Escape') finish(false);
            }}
            onBlur={() => finish(true)}
            className="absolute z-20 rounded border px-1.5 py-0.5 text-center text-xs font-medium outline-none"
            style={{
                left: center.x,
                top: center.y + labelOffset,
                width: INPUT_WIDTH_PX,
                transform: 'translate(-50%, -50%)',
                backgroundColor: theme.sidebar.inputBg,
                borderColor: theme.sidebar.inputBorder,
                color: theme.text.code,
            }}
        />
    );
};
