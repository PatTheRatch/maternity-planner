import Svg, { Rect, Line, Text as SvgText, Path } from 'react-native-svg';

export default function PayIllustration({ width = 300, height }) {
  const h = height ?? Math.round((200 / 280) * width);
  const w = height ? Math.round((280 / 200) * h) : width;
  return (
    <Svg width={w} height={h} viewBox="0 0 280 200">
      {/* bars */}
      <Rect x="50" y="50" width="48" height="110" rx="10" fill="#185FA5" opacity="0.95" />
      <Rect x="116" y="80" width="48" height="80" rx="10" fill="#BA7517" opacity="0.95" />
      <Rect x="182" y="110" width="48" height="50" rx="10" fill="#888780" opacity="0.95" />

      {/* dashed threshold */}
      <Line x1="34" y1="92" x2="246" y2="92" stroke="#B5D4F4" strokeWidth="3" strokeDasharray="6 6" />

      {/* small arrow */}
      <Path d="M28 120v-28m0 0l-8 8m8-8l8 8" stroke="#378ADD" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* labels */}
      <SvgText x="74" y="182" fontSize="11" fontWeight="600" fill="#1a1a1a" textAnchor="middle">
        Full pay
      </SvgText>
      <SvgText x="140" y="182" fontSize="11" fontWeight="600" fill="#1a1a1a" textAnchor="middle">
        SMP
      </SvgText>
      <SvgText x="206" y="182" fontSize="11" fontWeight="600" fill="#1a1a1a" textAnchor="middle">
        Unpaid
      </SvgText>
    </Svg>
  );
}

