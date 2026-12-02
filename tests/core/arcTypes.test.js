import { describe, it, expect } from 'vitest';
import { netFromCode } from '@/core/parsers/dpn';
import { applyCommandToCode } from '@/core/parsers/dpnEdits';
import { ARC_TYPE } from '@/constants/net';

const NET = 'place p; transition t;\n';

const arcsOf = (code) => netFromCode(code).net.arcs.map(({ id, weight }) => ({ id, weight }));

describe('several arc types between the same nodes', () => {
    it('builds one arc per type', () => {
        expect(arcsOf(`${NET}p -> t;\np -> t (t: "read");\np -> t (t: "reset");`)).toEqual([
            { id: 'p->t:regular', weight: 1 },
            { id: 'p->t:read', weight: 1 },
            { id: 'p->t:reset', weight: 1 },
        ]);
    });

    it('sums weights of the same type, reset stays 1', () => {
        const code = `${NET}p -> t (t: "inhibitor", w: 1);\np -> t (t: "inhibitor", w: 2);\np -> t (t: "reset");\np -> t (t: "reset");`;
        expect(arcsOf(code)).toEqual([
            { id: 'p->t:inhibitor', weight: 3 },
            { id: 'p->t:reset', weight: 1 },
        ]);
    });
});

describe('code edits with several arc types', () => {
    const code = `${NET}p -> t;\np -> t (t: "read");`;

    it('deletes only the statement of the given type', () => {
        expect(applyCommandToCode(code, { type: 'deleteElement', id: 'p->t:read' })).toBe(`${NET}p -> t;\n`);
    });

    it('changes the weight on the statement of the given type', () => {
        expect(applyCommandToCode(code, { type: 'setAttribute', id: 'p->t:read', key: 'weight', value: 3 }))
            .toBe(`${NET}p -> t;\np -> t (t: "read", w: 3);`);
    });

    it('changes the type of one statement and leaves the other', () => {
        expect(applyCommandToCode(code, { type: 'updateArc', id: 'p->t:regular', values: { type: ARC_TYPE.INHIBITOR } }))
            .toBe(`${NET}p -> t (t: "inhibitor");\np -> t (t: "read");`);
    });
});

describe('label edits', () => {
    it('removes the label attribute when the new label is empty', () => {
        const code = 'place p (x: 1, l: "Idle", m: 2);';
        expect(applyCommandToCode(code, { type: 'setAttribute', id: 'p', key: 'label', value: '' }))
            .toBe('place p (x: 1, m: 2);');
    });

    it('removes the whole attribute list when the label was the only attribute', () => {
        expect(applyCommandToCode('place p (l: "Idle");', { type: 'setAttribute', id: 'p', key: 'label', value: '' }))
            .toBe('place p;');
    });
});
