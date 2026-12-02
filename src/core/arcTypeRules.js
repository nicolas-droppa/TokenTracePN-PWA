import { ARC_TYPES } from '../constants/net';
import { PLACE_TO_TRANSITION_ONLY } from '../constants/dpn';

/**
 * Which types an existing arc can be switched to, and why the others cannot.
 * Shared by the arc type select in the edit form and the quick actions dropdown.
 * @param {{ places: Array, arcs: Array }} net
 * @param {{ id: string, source: string, target: string }} arc
 * @returns {Array<{ type: string, disabledReason: null | 'placeToTransitionOnly' | 'taken' }>}
 */
export const arcTypeOptions = (net, arc) => {
    const fromPlace = net.places.some((place) => place.id === arc.source);
    const taken = new Set(
        net.arcs
            .filter((other) => other.source === arc.source && other.target === arc.target && other.id !== arc.id)
            .map((other) => other.arcType)
    );

    return ARC_TYPES.map((type) => {
        let disabledReason = null;
        if (PLACE_TO_TRANSITION_ONLY.has(type) && !fromPlace) disabledReason = 'placeToTransitionOnly';
        else if (taken.has(type)) disabledReason = 'taken';
        return { type, disabledReason };
    });
};

/** Whether an arc can have another type than regular at all (only place -> transition arcs can). */
export const canChangeArcType = (net, arc) => net.places.some((place) => place.id === arc.source);


