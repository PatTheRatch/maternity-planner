import Svg, { Rect, Circle, Path, Line } from 'react-native-svg';

export default function WorkIllustration({ height = 200, width }) {
  const h = height;
  const w = width ?? Math.round((280 / 200) * h);
  return (
    <Svg width={w} height={h} viewBox="0 0 280 200">
      {/* building */}
      <Rect x="36" y="34" width="178" height="128" rx="16" fill="#E6F1FB" stroke="#185FA5" strokeWidth="3" />

      {/* windows (2x3 grid) */}
      {[
        [60, 60],
        [102, 60],
        [144, 60],
        [60, 92],
        [102, 92],
        [144, 92],
      ].map(([x, y], idx) => (
        <Rect key={idx} x={x} y={y} width="26" height="18" rx="5" fill="#B5D4F4" />
      ))}

      {/* clock */}
      <Circle cx="228" cy="46" r="18" fill="#185FA5" opacity="0.95" />
      <Line x1="228" y1="46" x2="228" y2="37" stroke="#E6F1FB" strokeWidth="3" strokeLinecap="round" />
      <Line x1="228" y1="46" x2="238" y2="52" stroke="#E6F1FB" strokeWidth="3" strokeLinecap="round" />

      {/* movement dots */}
      <Circle cx="18" cy="70" r="6" fill="#378ADD" opacity="0.9" />
      <Circle cx="22" cy="116" r="6" fill="#378ADD" opacity="0.7" />
      <Circle cx="260" cy="96" r="6" fill="#378ADD" opacity="0.8" />

      {/* journey line */}
      <Path d="M44 176h150" stroke="#B5D4F4" strokeWidth="6" strokeLinecap="round" />
      <Circle cx="198" cy="176" r="7" fill="#185FA5" opacity="0.9" />
    </Svg>
  );
}

