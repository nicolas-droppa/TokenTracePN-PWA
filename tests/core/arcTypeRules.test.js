import { describe, it, expect } from 'vitest';
import { arcTypeOptions } from '@/core/arcTypeRules';
import { createPlace, createTransition, createArc } from '@/core/models';
import { ARC_TYPE } from '@/constants/net';

const netWith = (...arcs) => ({ places: [createPlace({ id: 'p' })], transitions: [createTransition({ id: 't' })], arcs });
const reasons = (options) => Object.fromEntries(options.map((o) => [o.type, o.disabledReason]));

describe('arcTypeOptions', () => {
    it('disables types already used between the same nodes', () => {
        const regular = createArc({ source: 'p', target: 't' });
        const net = netWith(regular, createArc({ source: 'p', target: 't', arcType: ARC_TYPE.READ }));

        expect(reasons(arcTypeOptions(net, regular))).toEqual({
            regular: null, read: 'taken', inhibitor: null, reset: null,
        });
    });

    it('allows only regular on a transition -> place arc', () => {
        const arc = createArc({ source: 't', target: 'p' });
        expect(reasons(arcTypeOptions(netWith(arc), arc))).toEqual({
            regular: null, read: 'placeToTransitionOnly', inhibitor: 'placeToTransitionOnly', reset: 'placeToTransitionOnly',
        });
    });
});
