import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../../../store/useSettingsStore';
import { useNodeConnecting } from '../../../hooks/canvas/useNodeConnecting';
import { displayName } from '../../../core/models';
import { THEMES } from '../../../theme';
import { NODE_CONFIG } from '../../../constants/layout';
import { usePetriStore } from '../../../store/usePetriStore';

/**
 * Renders a single transition. In run mode an enabled transition is filled
 * and clickable; firing it flashes briefly as feedback.
 *
 * @param {Object} props
 * @param {Object} props.transition - The transition object.
 * @param {boolean} props.isRunning - Whether simulation is active.
 * @param {boolean} props.isEnabled - Whether transition can fire.
 * @param {Function} props.onFire - Fires the transition.
 * @param {Function} props.onMouseDown - Drag start handler.
 */
export const TransitionNode = ({
  transition,
  isRunning = false,
  isEnabled = false,
  onFire,
  onMouseDown,
}) => {
  const { t } = useTranslation('canvas');
  const activeThemeKey = useSettingsStore((state) => state.activeTheme);
  const theme = THEMES[activeThemeKey] || THEMES.dark;

  const [isFlashing, setIsFlashing] = React.useState(false);

  const isRenaming = usePetriStore((s) => s.renamingId === transition.id);
  const { isConnectingSource, isInvalidTarget, isInvalidSource, containerProps } = useNodeConnecting(transition, onMouseDown);

  const size = NODE_CONFIG.TRANSITION_SIZE_PX;

  const isFireable = isRunning && isEnabled;
  const isDisabled = isInvalidTarget || isInvalidSource || (isRunning && !isEnabled);

  const strokeColor = isDisabled ? theme.disabled.stroke : theme.transition.stroke;
  const labelColor = isDisabled ? theme.disabled.text : theme.text.label;

  const handleClick = (e) => {
    if (!isRunning) {
      containerProps.onClick(e);
      return;
    }
    e.stopPropagation();
    if (!isEnabled) return;

    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 140);
    onFire?.();
  };

  const cursorClass = isRunning
    ? isEnabled
      ? 'cursor-pointer'
      : 'cursor-not-allowed'
    : undefined;

  return (
    <g
      transform={`translate(${transition.x}, ${transition.y})`}
      {...containerProps}
      onClick={handleClick}
      className={cursorClass ?? containerProps.className}
    >
      {isInvalidSource && (
        <title>{t('arcRules.invalidSource')}</title>
      )}
      
      {/* Connecting Indicator */}
      {isConnectingSource && (
        <rect
          x={-size / 2 - 6}
          y={-size / 2 - 6}
          width={size + 12}
          height={size + 12}
          fill="none"
          stroke={theme.arc.stroke}
          strokeWidth="2"
          strokeDasharray="4 4"
          rx={NODE_CONFIG.TRANSITION_CORNER_RADIUS_PX + 2}
          pointerEvents="none"
        />
      )}

      {/* Shape */}
      <rect
        x={-size / 2}
        y={-size / 2}
        width={size}
        height={size}
        fill={theme.transition.fill}
        stroke={isFlashing ? theme.text.token : strokeColor}
        strokeWidth={NODE_CONFIG.STROKE_WIDTH_PX}
        rx={NODE_CONFIG.TRANSITION_CORNER_RADIUS_PX}
        transform={`scale(${isFlashing ? 0.9 : 1})`}
        style={{
          transformOrigin: 'center',
          transformBox: 'fill-box',
          transition: isFlashing
            ? 'transform 100ms ease-out'
            : 'transform 100ms ease-out, stroke 120ms ease-out',
        }}
      />

      {/* Label */}
      <text
        textAnchor="middle"
        y={size / 2 + 18}
        fill={labelColor}
        className="text-xs font-medium select-none"
        pointerEvents="none"
      >
        {isRenaming ? '' : displayName(transition)}
      </text>
    </g>
  );
};
