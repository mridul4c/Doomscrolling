import Svg, { Circle, Line } from 'react-native-svg';

/** The "Q" mark (a ring with a tail), drawn in vectors so it stays sharp at any card size. */
export function CardLogo({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden>
      <Circle cx="48" cy="46" r="30" stroke={color} strokeWidth="11" fill="none" />
      <Line x1="62" y1="60" x2="82" y2="80" stroke={color} strokeWidth="11" strokeLinecap="round" />
    </Svg>
  );
}
