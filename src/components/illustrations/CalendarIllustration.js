import Svg, { Rect, Circle, Path, Line } from 'react-native-svg';

export default function CalendarIllustration({ width = 300, height }) {
  const h = height ?? Math.round((220 / 280) * width);
  const w = height ? Math.round((280 / 220) * h) : width;
  return (
    <Svg width={w} height={h} viewBox="0 0 280 220">
      <Rect x="10" y="10" width="260" height="200" rx="22" fill="#E6F1FB" />
      <Line x1="40" y1="70" x2="240" y2="70" stroke="#B5D4F4" strokeWidth="6" strokeLinecap="round" />
      <Line x1="40" y1="105" x2="240" y2="105" stroke="#B5D4F4" strokeWidth="6" strokeLinecap="round" />
      <Circle cx="140" cy="125" r="34" fill="#185FA5" opacity="0.95" />

      {/* sparkles */}
      <Path d="M236 28l4 10 10 4-10 4-4 10-4-10-10-4 10-4 4-10z" fill="#378ADD" opacity="0.9" />
      <Path d="M252 50l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" fill="#378ADD" opacity="0.7" />

      {/* journey arc */}
      <Path
        d="M40 178c26 18 58 26 100 26 44 0 78-10 110-30"
        fill="none"
        stroke="#B5D4F4"
        strokeWidth="10"
        strokeLinecap="round"
      />
    </Svg>
  );
}

