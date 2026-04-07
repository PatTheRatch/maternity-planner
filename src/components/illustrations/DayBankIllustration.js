import Svg, { Rect, Circle, Path, Line } from 'react-native-svg';

export default function DayBankIllustration({ height = 200, width }) {
  const h = height;
  const w = width ?? Math.round((280 / 200) * h);
  return (
    <Svg width={w} height={h} viewBox="0 0 280 200">
      {/* suitcase */}
      <Rect x="64" y="68" width="152" height="96" rx="18" fill="#E6F1FB" stroke="#185FA5" strokeWidth="3" />
      <Rect x="96" y="52" width="88" height="26" rx="13" fill="#B5D4F4" opacity="0.9" />
      <Rect x="112" y="56" width="56" height="18" rx="9" fill="#E6F1FB" opacity="0.9" />
      <Line x1="94" y1="92" x2="186" y2="92" stroke="#B5D4F4" strokeWidth="6" strokeLinecap="round" />
      <Line x1="94" y1="116" x2="186" y2="116" stroke="#B5D4F4" strokeWidth="6" strokeLinecap="round" />

      {/* wheels */}
      <Circle cx="92" cy="168" r="6" fill="#185FA5" opacity="0.9" />
      <Circle cx="188" cy="168" r="6" fill="#185FA5" opacity="0.9" />

      {/* sun */}
      <Circle cx="230" cy="46" r="14" fill="#FAC775" opacity="0.95" />
      <Path
        d="M230 22v10M230 60v10M206 46h10M244 46h10M214 30l7 7M239 55l7 7M246 30l-7 7M221 55l-7 7"
        stroke="#FAC775"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* waves */}
      <Path
        d="M40 184c18-10 34-10 52 0s34 10 52 0 34-10 52 0 34 10 52 0"
        fill="none"
        stroke="#378ADD"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* small sparkle */}
      <Path d="M50 44l4 10 10 4-10 4-4 10-4-10-10-4 10-4 4-10z" fill="#378ADD" opacity="0.9" />
    </Svg>
  );
}

