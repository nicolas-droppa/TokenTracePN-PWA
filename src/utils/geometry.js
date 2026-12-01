import { ARC_CONFIG, NODE_CONFIG } from '../constants/layout';
import { ARC_TYPES } from '../constants/net';

export const edgePoint = (node, toward) => {
    const dx = toward.x - node.x;
    const dy = toward.y - node.y;

    if (dx === 0 && dy === 0) return { x: node.x, y: node.y };

    let t = 0;

    if (node.type === 'place') t = NODE_CONFIG.PLACE_RADIUS_PX / Math.hypot(dx, dy);

    else if (node.type === 'transition') t = ( NODE_CONFIG.TRANSITION_SIZE_PX / 2 ) / Math.max(Math.abs(dx), Math.abs(dy));

    return { x: node.x + t * dx, y: node.y + t * dy };
};

export const controlPoint = (from, to, offset) => {
    const unitVector = normal(from, to);

    return {
        x: (from.x + to.x) / 2 + unitVector.x * offset,
        y: (from.y + to.y) / 2 + unitVector.y * offset,
    };
};

/**
 * Unit vector in direction (from -> to)
 */
export const normal = (from, to) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    if (length === 0) return { x: 0, y: 0 };
    return { x: -dy / length, y: dx / length };
};

/** 
 * Mid point on quadratic line
 */
export const curvePoint = (start, control, end) => ({
    x: 0.25 * start.x + 0.5 * control.x + 0.25 * end.x,
    y: 0.25 * start.y + 0.5 * control.y + 0.25 * end.y,
});

/**
 * Bend of every arc (offset of its control point from the straight line, in px).
 * @param {Array<{id: string, source: string, target: string, arcType: string}>} arcs
 * @param {{ curve: number, spread: number }} sizes - Bend for a two-way pair.
 * @returns {Map<string, number>} Arc id -> offset.
 */
export const arcOffsets = (arcs, { curve, spread }) => {
    const groups = new Map(); // arcs in the same direction

    for (const arc of arcs) {
        const key = `${arc.source} ${arc.target}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(arc);
    }

    const offsets = new Map();

    for (const group of groups.values()) {
        const { source, target } = group[0];
        const hasReverse = groups.has(`${target} ${source}`);
        const sorted = [...group].sort((a, b) => ARC_TYPES.indexOf(a.arcType) - ARC_TYPES.indexOf(b.arcType));

        sorted.forEach((arc, index) => {
            // two-way pair: stay on own side of the line
            // one-way: spread around the straight line
            const offset = hasReverse ? curve + index * spread : (index - (sorted.length - 1) / 2) * spread;
            offsets.set(arc.id, offset);
        });
    }

    return offsets;
};

/**
 * Returns the point where a ray exits a node.
 * @param {{x: number, y: number, type: 'place'|'transition'}} node
 * @param {{x: number, y: number}} origin - Start of the ray, inside the node.
 * @param {{x: number, y: number}} toward - Any point in the direction of the ray.
 * @returns {{x: number, y: number}}
 */
export const rayExit = (node, origin, toward) => {
    const dx = toward.x - origin.x;
    const dy = toward.y - origin.y;
    const length = Math.hypot(dx, dy);
    if (length === 0) return { x: origin.x, y: origin.y };

    const ux = dx / length;
    const uy = dy / length;
    const ox = origin.x - node.x;
    const oy = origin.y - node.y;
    let distance;

    if (node.type === 'place') {
        // ray hits the circle at distance (d) from the origin: d = -b + sqrt(b^2 - c)
        const radius = NODE_CONFIG.PLACE_RADIUS_PX;
        const b = ox * ux + oy * uy;
        const c = ox * ox + oy * oy - radius * radius;
        distance = -b + Math.sqrt(Math.max(0, b * b - c));
    } else {
        // first side of the square the ray hits
        const half = NODE_CONFIG.TRANSITION_SIZE_PX / 2;
        const toX = ux !== 0 ? (Math.sign(ux) * half - ox) / ux : Infinity;
        const toY = uy !== 0 ? (Math.sign(uy) * half - oy) / uy : Infinity;
        distance = Math.min(toX, toY);
    }

    return { x: origin.x + ux * distance, y: origin.y + uy * distance };
};

/**
 * Returns the point where a ray exits a node, spread to avoid overlapping arcs.
 * @param {{x: number, y: number, type: 'place'|'transition'}} node
 * @param {{x: number, y: number}} side - Unit normal of the arc (normal(source, target)).
 * @param {number} offset - Arc offset from arcOffsets.
 * @returns {{x: number, y: number}}
 */
export const spreadOrigin = (node, side, offset) => {
    const size = node.type === 'place' ? NODE_CONFIG.PLACE_RADIUS_PX : NODE_CONFIG.TRANSITION_SIZE_PX / 2;
    const limit = size * 0.7;
    const shift = Math.max(-limit, Math.min(limit, offset * ARC_CONFIG.END_SPREAD_RATIO));
    return { x: node.x + side.x * shift, y: node.y + side.y * shift };
};
