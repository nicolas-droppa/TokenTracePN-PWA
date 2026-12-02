/**
 * Quick actions bar above the selected element: icons of the actions.
 * The order of actions per element type is in components/canvas/helpers/quickActions.js.
 */
const ICONS = `${import.meta.env.BASE_URL}icons/actions/`;

export const QUICK_ACTION_ICONS = {
    edit: `${ICONS}edit.svg`,
    delete: `${ICONS}delete.svg`,
    rename: `${ICONS}rename.svg`,
    tokensPlus: `${ICONS}plus.svg`,
    tokensMinus: `${ICONS}minus.svg`,
    arcType: `${ICONS}arc-type.svg`,
    weightPlus: `${ICONS}plus.svg`,
    weightMinus: `${ICONS}minus.svg`,
};

export const QUICK_ACTION_SHORTCUTS = {
    delete: ['Delete', 'Backspace'],
    rename: ['F2'],
    close: ['Escape'],
};
