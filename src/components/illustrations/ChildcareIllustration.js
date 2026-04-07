import Svg, { Circle, Path } from 'react-native-svg';

export default function ChildcareIllustration({ height = 200, width }) {
  const h = height;
  const w = width ?? Math.round((280 / 200) * h);
  return (
    <Svg width={w} height={h} viewBox="0 0 280 200">
      {/* circles */}
      <Circle cx="120" cy="96" r="80" fill="#E6F1FB" opacity="0.95" />
      <Circle cx="178" cy="112" r="55" fill="#EAF3DE" opacity="0.92" />
      {/* overlap accent */}
      <Circle cx="154" cy="104" r="44" fill="#B5D4F4" opacity="0.35" />

      {/* star inside left */}
      <Path
        d="M120 60l8 18 20 2-15 13 5 19-18-10-18 10 5-19-15-13 20-2 8-18z"
        fill="#185FA5"
        opacity="0.9"
      />

      {/* shield inside right */}
      <Path
        d="M178 86c14 0 26 8 26 8v20c0 22-18 34-26 38-8-4-26-16-26-38V94s12-8 26-8z"
        fill="#3B6D11"
        opacity="0.9"
      />

      {/* hearts */}
      <Path d="M58 62c3-4 9-3 10 2 1 5-5 9-10 13-5-4-11-8-10-13 1-5 7-6 10-2z" fill="#F4C0D1" opacity="0.9" />
      <Path d="M236 74c3-4 9-3 10 2 1 5-5 9-10 13-5-4-11-8-10-13 1-5 7-6 10-2z" fill="#F4C0D1" opacity="0.85" />
      <Path d="M230 138c3-4 9-3 10 2 1 5-5 9-10 13-5-4-11-8-10-13 1-5 7-6 10-2z" fill="#F4C0D1" opacity="0.8" />

      {/* wavy line */}
      <Path
        d="M46 176c20-10 34-10 54 0s34 10 54 0 34-10 54 0 34 10 54 0"
        fill="none"
        stroke="#9FE1CB"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.9"
      />
    </Svg>
  );
}

