import { describe, it, expect } from 'vitest';
import { applyCommand } from '@/core/netCommands';
import { createPlace, createTransition, createArc } from '@/core/models';
import { ARC_TYPE } from '@/constants/net';

const baseNet = (...arcs) => ({
    places: [createPlace({ id: 'p' })],
    transitions: [createTransition({ id: 't' })],
    arcs,
});

const arcOf = (net, id) => net.arcs.find((arc) => arc.id === id);

describe('updateArc', () => {
    it('changes type and weight in one step', () => {
        const net = baseNet(createArc({ source: 'p', target: 't' }));

        const next = applyCommand(net, {
            type: 'updateArc',
            id: 'p->t:regular',
            values: { type: ARC_TYPE.INHIBITOR, weight: 3 },
        });

        expect(arcOf(next, 'p->t:inhibitor')).toMatchObject({ arcType: ARC_TYPE.INHIBITOR, weight: 3 });
    });

    it('returns the same net when the arc does not exist', () => {
        const net = baseNet();

        const next = applyCommand(net, { type: 'updateArc', id: 'p->t:regular', values: { weight: 2 } });

        expect(next).toBe(net);
    });

    it('forces weight 1 when the type becomes reset', () => {
        const net = baseNet(createArc({ source: 'p', target: 't', weight: 3 }));

        const next = applyCommand(net, {
            type: 'updateArc',
            id: 'p->t:regular',
            values: { type: ARC_TYPE.RESET, weight: 5 },
        });

        expect(arcOf(next, 'p->t:reset')).toMatchObject({ arcType: ARC_TYPE.RESET, weight: 1 });
    });

    it.each([ARC_TYPE.READ, ARC_TYPE.INHIBITOR, ARC_TYPE.RESET])(
        'rejects %s on a transition -> place arc', (arcType) => {
            const net = baseNet(createArc({ source: 't', target: 'p' }));

            const next = applyCommand(net, { type: 'updateArc', id: 't->p:regular', values: { type: arcType } });

            expect(next).toBe(net);
        }
    );

    it.each([0, -1, 'abc'])('rejects invalid weight %s', (weight) => {
        const net = baseNet(createArc({ source: 'p', target: 't', weight: 2 }));

        const next = applyCommand(net, {
            type: 'updateArc',
            id: 'p->t:regular',
            values: { weight },
        });

        expect(next).toBe(net);
    });

    it('does not mutate the original net', () => {
        const arc = createArc({ source: 'p', target: 't', weight: 1 });
        const net = baseNet(arc);

        const next = applyCommand(net, {
            type: 'updateArc',
            id: 'p->t:regular',
            values: { weight: 4 },
        });

        expect(arc.weight).toBe(1);
        expect(net.arcs[0].weight).toBe(1);
        expect(next.arcs[0].weight).toBe(4);
        expect(next).not.toBe(net);
    });
});

describe('setAttribute', () => {
    it('changes the weight of an arc', () => {
        const net = baseNet(createArc({ source: 'p', target: 't', weight: 1 }));

        const next = applyCommand(net, {
            type: 'setAttribute',
            id: 'p->t:regular',
            key: 'weight',
            value: 5,
        });

        expect(arcOf(next, 'p->t:regular').weight).toBe(5);
    });

    it('changes the tokens of a place', () => {
        const net = baseNet();

        const next = applyCommand(net, {
            type: 'setAttribute',
            id: 'p',
            key: 'tokens',
            value: 7,
        });

        expect(next.places[0].tokens).toBe(7);
    });

    it('returns the same net for an unknown attribute', () => {
        const net = baseNet();

        expect(applyCommand(net, {
            type: 'setAttribute',
            id: 'p',
            key: 'unknown',
            value: 3,
        })).toBe(net);
    });
});

describe('addArc', () => {
    it('adds an arc with the given weight', () => {
        const net = baseNet();

        const next = applyCommand(net, {
            type: 'addArc',
            source: 'p',
            target: 't',
            weight: 4,
        });

        expect(arcOf(next, 'p->t:regular')).toMatchObject({ weight: 4, arcType: ARC_TYPE.REGULAR });
    });

    it('does not add a second arc between the same nodes', () => {
        const net = baseNet(createArc({ source: 'p', target: 't' }));

        const next = applyCommand(net, {
            type: 'addArc',
            source: 'p',
            target: 't',
            weight: 5,
        });

        expect(next).toBe(net);
        expect(next.arcs).toHaveLength(1);
    });

    it('rejects place -> place', () => {
        const net = {
            places: [createPlace({ id: 'p1' }), createPlace({ id: 'p2' })],
            transitions: [createTransition({ id: 't' })],
            arcs: [],
        };

        const next = applyCommand(net, {
            type: 'addArc',
            source: 'p1',
            target: 'p2',
            weight: 1,
        });

        expect(next).toBe(net);
    });

    it('adds an arc of another type next to an existing one', () => {
        const net = baseNet(createArc({ source: 'p', target: 't' }));

        const next = applyCommand(net, { type: 'addArc', source: 'p', target: 't', arcType: ARC_TYPE.RESET });

        expect(next.arcs.map((arc) => arc.id)).toEqual(['p->t:regular', 'p->t:reset']);
    });
});


describe('deleteElement', () => {
    it('removes a place together with its arcs', () => {
        const net = {
            places: [createPlace({ id: 'p1' }), createPlace({ id: 'p2' })],
            transitions: [createTransition({ id: 't' })],
            arcs: [
                createArc({ source: 'p1', target: 't' }),
                createArc({ source: 't', target: 'p2' }),
            ],
        };

        const next = applyCommand(net, { type: 'deleteElement', id: 'p1' });

        expect(next.places.map((place) => place.id)).not.toContain('p1');
        expect(next.arcs).toHaveLength(1);
        expect(next.arcs[0].id).toBe('t->p2:regular');
    });
});

describe('updateArc with several types', () => {
    it('refuses to change the type to one that already exists between the nodes', () => {
        const net = baseNet(
            createArc({ source: 'p', target: 't' }),
            createArc({ source: 'p', target: 't', arcType: ARC_TYPE.READ }),
        );

        const next = applyCommand(net, { type: 'updateArc', id: 'p->t:regular', values: { type: ARC_TYPE.READ } });

        expect(next).toBe(net);
    });
});
