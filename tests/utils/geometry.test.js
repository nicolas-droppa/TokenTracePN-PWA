import { describe, it, expect } from 'vitest';
import { arcOffsets, rayExit } from '@/utils/geometry';

const arc = (source, target, arcType = 'regular') => ({ id: `${source}->${target}:${arcType}`, source, target, arcType });
const SIZES = { curve: 20, spread: 16 };

describe('arcOffsets', () => {
    it('keeps a single arc straight', () => {
        expect(arcOffsets([arc('p', 't')], SIZES).get('p->t:regular')).toBe(0);
    });

    it('bends both arcs of a two-way pair', () => {
        const offsets = arcOffsets([arc('p', 't'), arc('t', 'p')], SIZES);
        expect(offsets.get('p->t:regular')).toBe(20);
        expect(offsets.get('t->p:regular')).toBe(20);
    });

    it('spreads arcs of different types around the straight line, in type order', () => {
        const offsets = arcOffsets([arc('p', 't', 'reset'), arc('p', 't', 'regular'), arc('p', 't', 'read')], SIZES);
        expect([offsets.get('p->t:regular'), offsets.get('p->t:read'), offsets.get('p->t:reset')]).toEqual([-16, 0, 16]);
    });

    it('keeps parallel arcs on their own side when there is a reverse arc', () => {
        const offsets = arcOffsets([arc('p', 't'), arc('p', 't', 'read'), arc('t', 'p')], SIZES);
        expect([offsets.get('p->t:regular'), offsets.get('p->t:read')]).toEqual([20, 36]);
    });
});

describe('rayExit', () => {
    it('leaves a place on its circle', () => {
        const point = rayExit({ x: 0, y: 0, type: 'place' }, { x: 0, y: 10 }, { x: 100, y: 10 });
        expect(Math.hypot(point.x, point.y)).toBeCloseTo(24);
        expect(point.y).toBe(10);
    });

    it('leaves a transition on its side', () => {
        expect(rayExit({ x: 0, y: 0, type: 'transition' }, { x: 0, y: -10 }, { x: 100, y: -10 })).toEqual({ x: 24, y: -10 });
    });
});
