import { cellToCanvas } from '../../../utils/grid';
import { canvasToScreen } from './canvasPanZoom';
import { CANVAS_CONFIG, NODE_CONFIG } from '../../../constants/layout';

export const getAnchor = (element, { places = [], transitions = [] } = {}) => {
    if (!element) return null;

    if (typeof element.x === 'number' && typeof element.y === 'number') {
        return { x: element.x, y: element.y };
    }

    if (!element.source || !element.target) return null;

    const nodes = [...places, ...transitions];
    const sourceNode = nodes.find((node) => node.id === element.source);
    const targetNode = nodes.find((node) => node.id === element.target);

    if (!sourceNode || !targetNode) return null;

    return {
        x: (sourceNode.x + targetNode.x) / 2,
        y: (sourceNode.y + targetNode.y) / 2,
    };
};

const getNodeRadiusPx = (element) => {
    if (!element) return 0;
    if (element.type === 'arc') return 0;
    if (element.type === 'place') return NODE_CONFIG.PLACE_RADIUS_PX;
    if (element.type === 'transition') return NODE_CONFIG.TRANSITION_SIZE_PX / 2;
    return 0;
};

/**
 * Screen position of a popup next to an element: above it, or below when it does not fit.
 * The quick actions bar passes the height of edit form, so both open on the same side.
 * @param {Object} options
 * @param {number} [options.sideHeight] - Height used only to choose the side (up/down).
 */
export const computePopupPosition = ({ element, anchor, popup, bounds, pan, zoom, sideHeight }) => {
    if (!anchor || !popup.width || !popup.height) return null;

    const canvasAnchor = cellToCanvas(anchor);
    const screenAnchor = canvasToScreen(canvasAnchor, pan, zoom);

    const anchorX = screenAnchor.x;
    const anchorY = screenAnchor.y;
    const popupWidth = popup.width;
    const popupHeight = popup.height;
    const decideHeight = Math.max(sideHeight ?? 0, popupHeight);
    const nodeRadius = (getNodeRadiusPx(element) + CANVAS_CONFIG.POPUP_TO_ELEMENT_GAP_PX) * zoom;
    const border = CANVAS_CONFIG.POPUP_BORDER_PX;
    const usableMinX = border;
    const usableMaxX = Math.max(border, bounds.width - CANVAS_CONFIG.RULER_THICKNESS_PX - border);
    const usableMinY = border;
    const usableMaxY = Math.max(border, bounds.height - CANVAS_CONFIG.RULER_THICKNESS_PX - border);

    // Choose the side with the deciding height
    const fitsUp = anchorY - nodeRadius - decideHeight >= usableMinY;
    const fitsDown = anchorY + nodeRadius + decideHeight <= usableMaxY;
    const spaceUp = anchorY - nodeRadius - usableMinY;
    const spaceDown = usableMaxY - (anchorY + nodeRadius);
    const side = fitsUp ? 'up' : fitsDown ? 'down' : spaceDown > spaceUp ? 'down' : 'up';

    // Place the popup with its real size on that side
    const chosenLeft = anchorX - popupWidth / 2;
    const chosenTop = side === 'up' ? anchorY - nodeRadius - popupHeight : anchorY + nodeRadius;

    const left = Math.min(Math.max(chosenLeft, usableMinX), Math.max(usableMinX, usableMaxX - popupWidth));
    const top = Math.min(Math.max(chosenTop, usableMinY), Math.max(usableMinY, usableMaxY - popupHeight));

    return { left, top, side };
};
