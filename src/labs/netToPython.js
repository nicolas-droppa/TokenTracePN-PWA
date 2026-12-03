import { buildMatrices } from '../core/analysis/matrices';
import { PYTHON_MATRIX_NAMES } from '../constants/labs';

export function netToPython(net) {
    const built = buildMatrices(net);

    // inhibitor arcs are converted to 0 in the contract; json has no infinity
    const toContractValue = (value) => (Number.isFinite(value) ? value : 0);

    const matrices = Object.fromEntries(
        Object.entries(PYTHON_MATRIX_NAMES).map(([viewKey, name]) => [
            name,
            built[viewKey].map((row) => row.map(toContractValue)),
        ]),
    );

    const labels = Object.fromEntries(
        [...net.places, ...net.transitions]
            .filter((node) => node.label)
            .map((node) => [node.id, node.label]),
    );

    return {
        places: net.places.map((p) => p.id),
        transitions: net.transitions.map((t) => t.id),
        marking: net.places.map((p) => p.tokens),
        labels,
        matrices,
    };
}
