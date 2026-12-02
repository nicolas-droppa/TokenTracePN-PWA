import { describe, it, expect } from 'vitest';
import { quickActionsFor, quickActionCommand } from '@/components/canvas/helpers/quickActions';
import { createPlace, createTransition, createArc } from '@/core/models';
import { ARC_TYPE } from '@/constants/net';

const net = {
    places: [createPlace({ id: 'p', tokens: 0 })],
    transitions: [createTransition({ id: 't' })],
    arcs: [],
};

const ids = (actions) => actions.map((action) => action.id);
const reasons = (actions) => Object.fromEntries(actions.map((action) => [action.id, action.disabledReason]));

describe('quickActionsFor', () => {
    it('keeps a fixed order per element type', () => {
        expect(ids(quickActionsFor(net.places[0], net))).toEqual(['edit', 'delete', 'rename', 'tokensPlus', 'tokensMinus']);
        expect(ids(quickActionsFor(net.transitions[0], net))).toEqual(['edit', 'delete', 'rename']);
        expect(ids(quickActionsFor(createArc({ source: 'p', target: 't' }), net)))
            .toEqual(['edit', 'delete', 'arcType', 'weightPlus', 'weightMinus']);
    });

    it('disables minus tokens on an empty place', () => {
        expect(reasons(quickActionsFor(createPlace({ id: 'p', tokens: 0 }), net)).tokensMinus).toBe('noTokens');
        expect(reasons(quickActionsFor(createPlace({ id: 'p', tokens: 2 }), net)).tokensMinus).toBeNull();
    });

    it('disables weight on a reset arc and minus weight at 1', () => {
        const reset = reasons(quickActionsFor(createArc({ source: 'p', target: 't', arcType: ARC_TYPE.RESET }), net));
        expect([reset.weightPlus, reset.weightMinus]).toEqual(['resetWeight', 'resetWeight']);

        const regular = reasons(quickActionsFor(createArc({ source: 'p', target: 't', weight: 1 }), net));
        expect([regular.weightPlus, regular.weightMinus]).toEqual([null, 'minWeight']);
    });

    it('disables the type of a transition -> place arc', () => {
        expect(reasons(quickActionsFor(createArc({ source: 't', target: 'p' }), net)).arcType).toBe('onlyRegular');
    });
});

describe('quickActionCommand', () => {
    it('changes tokens and weight by one, never below the limit', () => {
        expect(quickActionCommand('tokensPlus', createPlace({ id: 'p', tokens: 2 })).value).toBe(3);
        expect(quickActionCommand('tokensMinus', createPlace({ id: 'p', tokens: 0 })).value).toBe(0);
        expect(quickActionCommand('weightMinus', createArc({ source: 'p', target: 't', weight: 1 })).value).toBe(1);
    });

    it('has no command for actions that only open UI', () => {
        expect(quickActionCommand('edit', net.places[0])).toBeNull();
    });
});
