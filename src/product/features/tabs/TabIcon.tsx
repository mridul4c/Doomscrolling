import type { ColorValue } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

export type TabIconName = 'today' | 'plan' | 'progress' | 'settings';

/** Small vector icons for the tab bar (no icon font needed). */
export function TabIcon({
  name,
  color,
  size = 24,
}: {
  name: TabIconName;
  color: ColorValue;
  size?: number;
}) {
  const common = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden>
      {name === 'today' ? (
        <>
          <Circle cx="12" cy="12" r="8" {...common} />
          <Path d="M8.5 12.5l2.5 2.5 4.5-5" {...common} />
        </>
      ) : null}
      {name === 'plan' ? (
        <>
          <Line x1="9" y1="6.5" x2="20" y2="6.5" {...common} />
          <Line x1="9" y1="12" x2="20" y2="12" {...common} />
          <Line x1="9" y1="17.5" x2="20" y2="17.5" {...common} />
          <Circle cx="4.5" cy="6.5" r="1" {...common} />
          <Circle cx="4.5" cy="12" r="1" {...common} />
          <Circle cx="4.5" cy="17.5" r="1" {...common} />
        </>
      ) : null}
      {name === 'progress' ? (
        <>
          <Rect x="4" y="12" width="4" height="8" rx="1" {...common} />
          <Rect x="10" y="7" width="4" height="13" rx="1" {...common} />
          <Rect x="16" y="3.5" width="4" height="16.5" rx="1" {...common} />
        </>
      ) : null}
      {name === 'settings' ? (
        <>
          <Line x1="4" y1="7" x2="20" y2="7" {...common} />
          <Line x1="4" y1="17" x2="20" y2="17" {...common} />
          <Circle cx="9" cy="7" r="2.5" {...common} />
          <Circle cx="15" cy="17" r="2.5" {...common} />
        </>
      ) : null}
    </Svg>
  );
}
