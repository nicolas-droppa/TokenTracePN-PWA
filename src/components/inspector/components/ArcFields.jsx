import React from 'react';
import { useTranslation } from 'react-i18next';
import { ARC_TYPE } from '../../../constants/net';
import { usePetriStore } from '../../../store/usePetriStore';
import { InputField } from './InputField';
import { arcTypeOptions } from '../../../core/arcTypeRules';

export const ArcFields = ({ element, isRunning, theme }) => {
    const { t } = useTranslation('inspector');
    const setAttribute = usePetriStore((s) => s.setAttribute);
    const places = usePetriStore((s) => s.places);
    const transitions = usePetriStore((s) => s.transitions);
    const arcs = usePetriStore((s) => s.arcs);

    const takenTypes = new Set(
        arcs
            .filter((arc) => arc.source === element.source && arc.target === element.target && arc.id !== element.id)
            .map((arc) => arc.arcType)
    );
    const isDisabled = (type) => takenTypes.has(type) || (type !== ARC_TYPE.REGULAR && !isPlaceToTransition);

    const isPlaceToTransition =
        places.some((place) => place.id === element.source) &&
        transitions.some((transition) => transition.id === element.target);

    const selectedArcType = isPlaceToTransition ? (element.arcType || ARC_TYPE.REGULAR) : ARC_TYPE.REGULAR;
    const isResetArc = selectedArcType === ARC_TYPE.RESET;

    return (
        <div className="space-y-2.5">
            {!isResetArc && (
                <InputField
                    label={t('fields.weight')}
                    type="number"
                    min={1}
                    value={element.weight ?? 1}
                    disabled={isRunning}
                    onChange={(nextValue) =>
                        setAttribute(element.id, 'weight', Math.max(1, parseInt(nextValue, 10) || 1))
                    }
                    theme={theme}
                />
            )}

            <InputField
                label={t('fields.type')}
                select
                value={selectedArcType}
                disabled={isRunning}
                onChange={(nextValue) => setAttribute(element.id, 'type', nextValue)}
                options={[
                    { value: ARC_TYPE.REGULAR, label: t('common:arcTypes.regular'), disabled: isDisabled(ARC_TYPE.REGULAR) },
                    { value: ARC_TYPE.READ, label: t('common:arcTypes.read'), disabled: isDisabled(ARC_TYPE.READ) },
                    { value: ARC_TYPE.INHIBITOR, label: t('common:arcTypes.inhibitor'), disabled: isDisabled(ARC_TYPE.INHIBITOR) },
                    { value: ARC_TYPE.RESET, label: t('common:arcTypes.reset'), disabled: isDisabled(ARC_TYPE.RESET) },
                ]}
                theme={theme}
            />
        </div>
    );
};
