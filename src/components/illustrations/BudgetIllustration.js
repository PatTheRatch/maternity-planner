import Svg, { Rect, Path, Circle } from 'react-native-svg';

export default function BudgetIllustration({ width = 300, height }) {
  const h = height ?? Math.round((200 / 280) * width);
  const w = height ? Math.round((280 / 200) * h) : width;
  return (
    <Svg width={w} height={h} viewBox="0 0 280 200">
      {/* house */}
      <Path
        d="M60 92l80-54 80 54v78H60V92z"
        fill="#E6F1FB"
        stroke="#185FA5"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* income vs expenses bars */}
      <Rect x="92" y="110" width="96" height="12" rx="6" fill="#1D9E75" opacity="0.95" />
      <Rect x="92" y="132" width="72" height="12" rx="6" fill="#185FA5" opacity="0.85" />

      {/* heart */}
      <Path
        d="M236 54c6-8 18-6 20 4 2 10-10 18-20 26-10-8-22-16-20-26 2-10 14-12 20-4z"
        fill="#F4C0D1"
        opacity="0.9"
      />

      {/* warm dots */}
      <Circle cx="46" cy="54" r="5" fill="#B5D4F4" />
      <Circle cx="36" cy="74" r="3" fill="#B5D4F4" opacity="0.8" />
      <Circle cx="250" cy="104" r="4" fill="#B5D4F4" opacity="0.85" />
      <Circle cx="262" cy="122" r="3" fill="#B5D4F4" opacity="0.7" />
    </Svg>
  );
}

