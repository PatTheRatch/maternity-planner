import Svg, { Rect, Line, Text as SvgText } from 'react-native-svg';

export default function CompareIllustration({ height = 180, width }) {
  const h = height;
  const w = width ?? Math.round((280 / 180) * h);
  return (
    <Svg width={w} height={h} viewBox="0 0 280 180">
      {/* dashed break-even line */}
      <Line x1="34" y1="92" x2="246" y2="92" stroke="#B5D4F4" strokeWidth="3" strokeDasharray="6 6" />

      {/* columns */}
      <Rect x="56" y="36" width="44" height="108" rx="10" fill="#185FA5" opacity="0.95" />
      <Rect x="118" y="60" width="44" height="84" rx="10" fill="#1D9E75" opacity="0.95" />
      <Rect x="180" y="84" width="44" height="60" rx="10" fill="#BA7517" opacity="0.95" />

      {/* labels */}
      <SvgText x="78" y="168" fontSize="11" fontWeight="600" fill="#888" textAnchor="middle">
        5 days
      </SvgText>
      <SvgText x="140" y="168" fontSize="11" fontWeight="600" fill="#888" textAnchor="middle">
        4 days
      </SvgText>
      <SvgText x="202" y="168" fontSize="11" fontWeight="600" fill="#888" textAnchor="middle">
        3 days
      </SvgText>
    </Svg>
  );
}

