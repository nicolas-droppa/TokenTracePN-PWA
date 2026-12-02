import { findElement } from '../../core/models';

/**
 * Editor UI state: active tool, selection and arc-connecting process.
 * @param {Function} set - Zustand set.
 * @param {Function} get - Zustand get.
 */
export const createEditorSlice = (set, get) => ({
    selectedTool: 'select',
    selectedId: null,
    inspectedId: null,
    renamingId: null,
    connectingSourceId: null,
    isMatrixEditable: false,

    setSelectedTool: (tool) => set({ selectedTool: tool }),

    toggleMatrixEditable: () => set((state) => ({ isMatrixEditable: !state.isMatrixEditable })),

    select: (id) => set({ selectedId: id ?? null }),

    /**
     * Opens the inspector for a given element and selects it.
     * @param {string} id - ID of the element to inspect.
     */
    openInspector: (id) => set({ inspectedId: id, selectedId: id }),

    closeInspector: () => set({ inspectedId: null }),

    /**
     * Starts renaming a node right on the canvas (the quick actions bar hides meanwhile).
     * @param {string} id - ID of the place or transition.
     */
    startRenaming: (id) => set({ renamingId: id, selectedId: id, inspectedId: null }),

    stopRenaming: () => set({ renamingId: null }),

    startConnecting: (sourceId) => set({ connectingSourceId: sourceId }),

    cancelConnecting: () => set({ connectingSourceId: null }),

    finishConnecting: (targetId, arcType) => {
        const { connectingSourceId, addArc } = get();
        if (!connectingSourceId) return;

        addArc(connectingSourceId, targetId, arcType);
        set({ connectingSourceId: null });
    },
});

export const selectSelectedElement = (state) => findElement(state, state.selectedId);

export const selectInspectedElement = (state) => findElement(state, state.inspectedId);

export const selectRenamingElement = (state) => findElement(state, state.renamingId);
