import { describe, it, expect } from 'vitest';
import { ARC_TYPE } from '@/constants/net';
import { createArc, createPlace, createTransition } from '@/core/models';
import { netToPython } from '@/labs/netToPython';

const netWith = (...arcs) => ({
    places: [createPlace({ id: 'p', label: 'Place', tokens: 2 })],
    transitions: [createTransition({ id: 't', label: 'Transition' })],
    arcs,
});

describe('netToPython', () => {
    it('uses zeros instead of infinity in H when the net has no inhibitor arcs', () => {
        const payload = netToPython(netWith());

        expect(payload.matrices.H).toEqual([[0]]);
        expect(payload.matrices.H.flat().every((value) => value !== null && Number.isFinite(value))).toBe(true);
    });

    it('uses the inhibitor weight in H', () => {
        const net = netWith(createArc({
            source: 'p',
            target: 't',
            arcType: ARC_TYPE.INHIBITOR,
            weight: 3,
        }));

        expect(netToPython(net).matrices.H).toEqual([[3]]);
    });

    it('survives a JSON round trip without losing data', () => {
        const net = netWith(
            createArc({ source: 'p', target: 't', weight: 2 }),
            createArc({ source: 'p', target: 't', arcType: ARC_TYPE.INHIBITOR, weight: 3 }),
        );
        const payload = netToPython(net);

        expect(JSON.parse(JSON.stringify(payload))).toEqual(payload);
    });

    it('puts regular arcs into I and O by direction', () => {
        const { matrices } = netToPython(netWith(
            createArc({ source: 'p', target: 't', weight: 2 }),
            createArc({ source: 't', target: 'p' }),
        ));
        expect(matrices.I).toEqual([[2]]);
        expect(matrices.O).toEqual([[1]]);
    });

    it('puts read and reset arcs into R and RST', () => {
        const { matrices } = netToPython(netWith(
            createArc({ source: 'p', target: 't', arcType: ARC_TYPE.READ, weight: 2 }),
            createArc({ source: 'p', target: 't', arcType: ARC_TYPE.RESET }),
        ));
        expect(matrices.R).toEqual([[2]]);
        expect(matrices.RST).toEqual([[1]]);
    });

    it('keeps rows and marking in the order of places', () => {
        const payload = netToPython({
            places: [createPlace({ id: 'a' }), createPlace({ id: 'b', tokens: 5 })],
            transitions: [createTransition({ id: 't' })],
            arcs: [createArc({ source: 'b', target: 't' })],
        });
        expect(payload.places).toEqual(['a', 'b']);
        expect(payload.marking).toEqual([0, 5]);
        expect(payload.matrices.I).toEqual([[0], [1]]);
    });

    it('lists only nodes that have a label', () => {
        const payload = netToPython({
            places: [createPlace({ id: 'p', label: 'Idle' }), createPlace({ id: 'q' })],
            transitions: [createTransition({ id: 't' })],
            arcs: [],
        });
        expect(payload.labels).toEqual({ p: 'Idle' });
    });

    it('handles an empty net', () => {
        expect(netToPython({ places: [], transitions: [], arcs: [] })).toEqual({
            places: [], transitions: [], marking: [], labels: {},
            matrices: { I: [], O: [], R: [], H: [], RST: [] },
        });
    });
});
