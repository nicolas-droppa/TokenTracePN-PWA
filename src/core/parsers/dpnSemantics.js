import { ATTRIBUTE_SCHEMA, PLACE_TO_TRANSITION_ONLY } from '../../constants/dpn.js';
import { ARC_TYPE } from '../../constants/net.js';
import { DIAGNOSTIC } from '../../constants/diagnostics.js';
import { canonicalKey, kindOf, matchesSchema } from './dpnSchema.js';

/**
 * Runs all semantic rules over the AST.
 * @param {Object} model - AST from dpnParser.
 * @returns {Array} Diagnostics sorted by position.
 */
export function checkSemantics(model) {
    if (!Array.isArray(model?.statements)) return [];

    const ctx = buildContext(model);

    return [
        // names and references
        ...checkUniqueNames(ctx),
        ...checkUndeclaredNames(ctx),
        // arcs
        ...checkArcEndpoints(ctx),
        ...checkSpecialArcDirection(ctx),
        ...checkUniqueArcs(ctx),
        ...checkBlockingArcs(ctx),
        ...checkArcWeights(ctx),
        // attributes
        ...checkUniqueAttributes(ctx),
        ...checkUnknownAttributes(ctx),
        ...checkAttributeValues(ctx),
        // hints
        ...checkUnconnectedNodes(ctx),
    ].sort((a, b) => a.line - b.line || a.col - b.col);
}

// private

/**
 * Builds derived views of the AST shared by all rules.
 * @param {Object} model - The parsed model containing statements.
 * @returns {Object} Context.
 */
function buildContext(model) {
    const { statements } = model;
    const declarations = statements.filter((s) => s.type === 'declaration');

    return {
        statements,
        declarations,
        arcs: statements.filter((s) => s.type === 'arc'),
        configurations: statements.filter((s) => s.type === 'configuration'),
        symbols: new Map(declarations.map((d) => [d.name, d])),
    };
}

/**
 * Creates a diagnostic in the shape shared by parser and semantics.
 * The text is not created here, UI translates the code (diagnostics:<code>).
 * @param {'error'|'warning'|'info'} severity
 * @param {string} code - DIAGNOSTIC code.
 * @param {Object} params - Data for the message: names, lines, types (no text).
 * @param {{line: number, col: number}} pos - Any AST node or position object.
 * @returns {Object} Diagnostic.
 */
function diagnostic(severity, code, params, pos) {
    return {
        severity,
        code,
        params,
        line: pos.line,
        col: pos.col,
    };
}

/**
 * Returns every repeated occurrence of a key together with its first occurrence.
 * @param {Array} items - Items to check.
 * @param {Function} getKey - Returns the comparison key for an item.
 * @returns {Array<{item: *, first: *, key: string}>} Duplicates.
 */
function findDuplicates(items, getKey) {
    const seen = new Map();
    const duplicates = [];

    for (const item of items) {
        const key = getKey(item);
        const first = seen.get(key);

        if (first) duplicates.push({ item, first, key });
        else seen.set(key, item);
    }

    return duplicates;
}

/**
 * Label used in messages and duplicate keys: node name, or "from->to" for arcs.
 * @param {Object} statement - AST node.
 * @returns {string}
 */
function labelOf(statement) {
    return statement.type === 'arc' ? `${statement.from}->${statement.to}` : statement.name;
}

/**
 * Arcs are grouped per statement (duplicates are separate arcs), nodes per name.
 */
function groupOf(statement) {
    return statement.type === 'arc' ? `${labelOf(statement)}@${statement.start}` : labelOf(statement);
}

/**
 * Returns the effective arc type for a statement.
 * @param {Object} statement - Arc statement.
 * @returns {'regular'|'read'|'inhibitor'|'reset'}
 */
function arcTypeOf(statement) {
    const typeAttr = statement.attributes.find((attr) => canonicalKey(attr.key) === 'type');
    return typeAttr?.value ?? ARC_TYPE.REGULAR;
}

/**
 * Pairs every attribute with the schema entry it should match.
 * @param {Object} ctx - Context from buildContext.
 * @returns {Array<{attr: Object, kind: string, key: string, expected: *, schema: Object}>}
 *          expected is undefined when the attribute is not in the schema for that kind.
 */
function schemaEntries({ statements, symbols }) {
    return statements.flatMap((statement) => {
        const kind = kindOf(statement, symbols);
        const schema = ATTRIBUTE_SCHEMA[kind];
        if (!schema) return [];

        return statement.attributes.map((attr) => {
            const key = canonicalKey(attr.key);
            const expected = Object.hasOwn(schema, key) ? schema[key] : undefined;
            return { attr, kind, key, expected, schema };
        });
    });
}

/**
 * Finds a schema key close enough to be a typo (makrings -> markings).
 * @param {string} key - Unknown key.
 * @param {Object} schema - Schema for the node kind.
 * @returns {string|undefined} Suggested key.
 */
function suggestKey(key, schema) {
    let best;
    let bestDistance = Infinity;

    for (const candidate of Object.keys(schema)) {
        const distance = levenshtein(key, candidate);
        if (distance < bestDistance) {
            best = candidate;
            bestDistance = distance;
        }
    }

    return best && bestDistance <= 2 && bestDistance < best.length / 2 ? best : undefined;
}

/** 
 * Computes the Levenshtein distance between two strings.
 * @param {string} a - First string.
 * @param {string} b - Second string.
 * @returns {number} Levenshtein distance.
 */
function levenshtein(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);

    for (let i = 1; i <= a.length; i++) {
        const curr = [i];
        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
        }
        prev = curr;
    }

    return prev[b.length];
}

/**
 * place p1; place p1;
 */
function checkUniqueNames({ declarations }) {
    return findDuplicates(declarations, (decl) => decl.name).map(({ item, first }) =>
        diagnostic('error', DIAGNOSTIC.DUPLICATE_DECLARATION, { name: item.name, line: first.line }, item.namePos)
    );
}

/**
 * p1 -> t9; p9 (x: 10); (t9, p9 not declared)
 */
function checkUndeclaredNames({ arcs, configurations, symbols }) {
    const references = [
        ...arcs.flatMap((arc) => [
            { name: arc.from, pos: arc.fromPos },
            { name: arc.to, pos: arc.toPos },
        ]),
        ...configurations.map((config) => ({ name: config.name, pos: config.namePos })),
    ];

    return references
        .filter(({ name }) => !symbols.has(name))
        .map(({ name, pos }) => diagnostic('error', DIAGNOSTIC.UNDECLARED_NAME, { name }, pos));
}

/**
 * p1 -> p2; t1 -> t2;
 */
function checkArcEndpoints({ arcs, symbols }) {
    return arcs
        .map((arc) => ({ arc, from: symbols.get(arc.from), to: symbols.get(arc.to) }))
        .filter(({ from, to }) => from && to && from.keyword === to.keyword)
        .map(({ arc, from, to }) =>
            diagnostic('error', DIAGNOSTIC.INVALID_ARC_ENDPOINTS, { kind: from.keyword, from: arc.from, to: arc.to }, arc)
        );
}

/**
 * t1 -> p1 (type: "inhibitor");   
 * inhibitor/reset/read : place -> transition
 */
function checkSpecialArcDirection({ arcs, symbols }) {
    return arcs.flatMap((arc) => {
        const typeAttr = arc.attributes.find((attr) => canonicalKey(attr.key) === 'type');
        if (!typeAttr || !PLACE_TO_TRANSITION_ONLY.has(typeAttr.value)) return [];

        const from = symbols.get(arc.from);
        if (!from || from.keyword === 'place') return [];

        return [diagnostic('error', DIAGNOSTIC.SPECIAL_ARC_DIRECTION, { type: typeAttr.value }, typeAttr)];
    });
}

/**
 * p1 -> t1; p1 -> t1;   (arcs of the same type are merged, different types may coexist)
 */
function checkUniqueArcs({ arcs }) {
    return findDuplicates(arcs, (arc) => `${labelOf(arc)}:${arcTypeOf(arc)}`).map(({ item, first }) => {
        const type = arcTypeOf(item);
        const code = type === ARC_TYPE.RESET ? DIAGNOSTIC.DUPLICATE_RESET_ARC : DIAGNOSTIC.DUPLICATE_ARC;
        return diagnostic('info', code, { arc: labelOf(item), type, line: first.line }, item);
    });
}

/**
 * p1 -> t1 (w: 2); p1 -> t1 (t: "inhibitor", w: 1);
 * The inhibitor needs fewer tokens than the other arcs need at least, so t1 can never fire.
 * Weights of the same type are summed, the same way the builder merges them.
 */
function checkBlockingArcs({ arcs, symbols }) {
    const pairs = new Map(); // "p->t" -> { inhibitor: first inhibitor statement, weights: { type: sum } }

    for (const arc of arcs) {
        if (symbols.get(arc.from)?.keyword !== 'place' || symbols.get(arc.to)?.keyword !== 'transition') continue;

        const type = arcTypeOf(arc);
        const pair = pairs.get(labelOf(arc)) ?? { inhibitor: null, weights: {} };
        pair.weights[type] = (pair.weights[type] ?? 0) + weightOf(arc);
        if (type === ARC_TYPE.INHIBITOR && !pair.inhibitor) pair.inhibitor = arc;
        pairs.set(labelOf(arc), pair);
    }

    return [...pairs.values()]
        .filter(({ inhibitor, weights }) =>
            inhibitor && weights[ARC_TYPE.INHIBITOR] <= Math.max(weights[ARC_TYPE.REGULAR] ?? 0, weights[ARC_TYPE.READ] ?? 0)
        )
        .map(({ inhibitor }) =>
            diagnostic('warning', DIAGNOSTIC.BLOCKED_TRANSITION, { place: inhibitor.from, transition: inhibitor.to }, inhibitor)
        );
}

/**
 * Weight written on an arc statement, 1 when missing or invalid (invalid values are reported elsewhere).
 * @param {Object} statement - Arc statement.
 * @returns {number}
 */
function weightOf(statement) {
    const weightAttr = statement.attributes.find((attr) => canonicalKey(attr.key) === 'weight');
    const weight = Number(weightAttr?.value);
    return Number.isInteger(weight) && weight > 0 ? weight : 1;
}

/**
 * p1 -> t1 (type: "reset", w: 2);
 */
function checkArcWeights({ arcs }) {
    return arcs.flatMap((arc) => {
        const type = arcTypeOf(arc);
        const weightAttr = arc.attributes.find((attr) => canonicalKey(attr.key) === 'weight');

        if (type === ARC_TYPE.RESET && weightAttr) {
            return [diagnostic('error', DIAGNOSTIC.RESET_ARC_WEIGHT, { arc: labelOf(arc) }, weightAttr)];
        }

        return [];
    });
}

/**
 * place p1 (m: 2, tokens: 3); p1 (x: 10); p1 (x: 20); p1 -> t1 (w: 1, w: 2);
 */
function checkUniqueAttributes({ statements }) {
    const entries = statements.flatMap((statement) =>
        statement.attributes.map((attr) => ({ owner: labelOf(statement), group: groupOf(statement), attr }))
    );

    return findDuplicates(entries, (entry) => `${entry.group}.${canonicalKey(entry.attr.key)}`).map(({ item, first }) =>
        diagnostic(
            'warning',
            DIAGNOSTIC.DUPLICATE_ATTRIBUTE,
            { key: item.attr.key, owner: item.owner, firstKey: first.attr.key, line: first.attr.line },
            item.attr
        )
    );
}

/**
 * place p1 (makrings: 2); 
 * - results in error with suggestion
 * place p1 (color: "red"); 
 * - results error
 */
function checkUnknownAttributes(ctx) {
    return schemaEntries(ctx)
        .filter(({ expected }) => expected === undefined)
        .map(({ attr, kind, key, schema }) => {
            const suggestion = suggestKey(key, schema);
            return diagnostic('error', DIAGNOSTIC.UNKNOWN_ATTRIBUTE, { key: attr.key, kind, suggestion }, attr);
        });
}

/**
 * place p1 (tokens: "abc"); p1 -> t1 (weight: 0); p1 -> t1 (type: "unknown");
 */
function checkAttributeValues(ctx) {
    return schemaEntries(ctx)
        .filter(({ attr, expected }) => expected !== undefined && !matchesSchema(attr.value, expected))
        .map(({ attr, expected }) =>
            Array.isArray(expected)
                ? diagnostic('error', DIAGNOSTIC.INVALID_ATTRIBUTE_OPTION, { key: attr.key, options: expected }, attr)
                : diagnostic('error', DIAGNOSTIC.INVALID_ATTRIBUTE_TYPE, { key: attr.key, expected }, attr)
        );
}

/**
 * place lonely;   
 * no arc connects to object.
 */
function checkUnconnectedNodes({ declarations, arcs }) {
    const connected = new Set(arcs.flatMap((arc) => [arc.from, arc.to]));

    return declarations
        .filter((decl) => !connected.has(decl.name))
        .map((decl) => diagnostic('info', DIAGNOSTIC.NOT_CONNECTED, { kind: decl.keyword, name: decl.name }, decl.namePos));
}
