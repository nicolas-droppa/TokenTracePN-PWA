import { ARC_TYPE } from '../../../constants/net';
import { canChangeArcType } from '../../../core/arcTypeRules';

/**
 * Quick actions shown above the selected element, in a fixed order per element type.
 * An action that does not apply stays in its place, disabled with a reason,
 * so the toolbar never changes its layout.
 *
 * @param {{ id: string, type: 'place'|'transition'|'arc', tokens?: number, weight?: number, arcType?: string }} element
 * @param {{ places: Array, arcs: Array }} net
 * @returns {Array<{ id: string, disabledReason: string | null }>} Reason is a key in canvas:quickActions.disabled.
 */
export const quickActionsFor = (element, net) => {
    const action = (id, disabledReason = null) => ({ id, disabledReason });

    switch (element?.type) {
        case 'place':
            return [
                action('edit'),
                action('delete'),
                action('rename'),
                action('tokensPlus'),
                action('tokensMinus', element.tokens > 0 ? null : 'noTokens'),
            ];
        case 'transition':
            return [action('edit'), action('delete'), action('rename')];
        case 'arc': {
            const isReset = element.arcType === ARC_TYPE.RESET;
            return [
                action('edit'),
                action('delete'),
                action('arcType', canChangeArcType(net, element) ? null : 'onlyRegular'),
                action('weightPlus', isReset ? 'resetWeight' : null),
                action('weightMinus', isReset ? 'resetWeight' : element.weight > 1 ? null : 'minWeight'),
            ];
        }
        default:
            return [];
    }
};

/**
 * Net command of an action that changes the net directly (+/- tokens or weight).
 * Other actions (edit, rename, arc type) only open UI and have no command.
 * @returns {{ type: 'setAttribute', id: string, key: string, value: number } | null}
 */
export const quickActionCommand = (actionId, element) => {
    switch (actionId) {
        case 'tokensPlus':
            return { type: 'setAttribute', id: element.id, key: 'tokens', value: element.tokens + 1 };
        case 'tokensMinus':
            return { type: 'setAttribute', id: element.id, key: 'tokens', value: Math.max(0, element.tokens - 1) };
        case 'weightPlus':
            return { type: 'setAttribute', id: element.id, key: 'weight', value: element.weight + 1 };
        case 'weightMinus':
            return { type: 'setAttribute', id: element.id, key: 'weight', value: Math.max(1, element.weight - 1) };
        default:
            return null;
    }
};
