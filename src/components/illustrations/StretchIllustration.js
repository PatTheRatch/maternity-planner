import Svg, { Line, Path, Rect, Polygon, Circle, Text as SvgText } from 'react-native-svg';

export default function StretchIllustration({ height = 200, width }) {
  const h = height;
  const w = width ?? Math.round((280 / 200) * h);
  return (
    <Svg width={w} height={h} viewBox="0 0 280 200">
      {/* main timeline arrow */}
      <Line x1="44" y1="120" x2="226" y2="120" stroke="#185FA5" strokeWidth="6" strokeLinecap="round" />
      <Polygon points="226,120 212,112 212,128" fill="#185FA5" />

      {/* return calendar */}
      <Rect x="44" y="56" width="54" height="44" rx="10" fill="#E6F1FB" stroke="#185FA5" strokeWidth="2.5" />
      <SvgText x="71" y="83" fontSize="10" fontWeight="700" fill="#185FA5" textAnchor="middle">
        Return
      </SvgText>

      {/* extended calendar */}
      <Rect x="172" y="44" width="66" height="52" rx="12" fill="#EAF3DE" stroke="#3B6D11" strokeWidth="2.5" />
      <SvgText x="205" y="74" fontSize="10" fontWeight="700" fill="#3B6D11" textAnchor="middle">
        Extended
      </SvgText>

      {/* dashed arc */}
      <Path
        d="M78 120c26-40 70-52 122-46"
        fill="none"
        stroke="#378ADD"
        strokeWidth="4"
        strokeDasharray="6 6"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* coins below */}
      <Circle cx="112" cy="156" r="7" fill="#FAC775" opacity="0.95" />
      <Circle cx="132" cy="162" r="5" fill="#FAC775" opacity="0.9" />
      <Circle cx="152" cy="156" r="6" fill="#FAC775" opacity="0.92" />
    </Svg>
  );
}

