import Svg, { Rect, Path, Circle } from 'react-native-svg';

export default function PatternIllustration({ height = 180, width }) {
  const h = height;
  const w = width ?? Math.round((280 / 180) * h);
  return (
    <Svg width={w} height={h} viewBox="0 0 280 180">
      {/* week columns */}
      {[0, 1, 2, 3, 4].map((i) => {
        const x = 40 + i * 48;
        const isDayOff = i === 4;
        return (
          <Rect
            key={i}
            x={x}
            y="56"
            width="40"
            height="86"
            rx="8"
            fill={isDayOff ? '#E6F1FB' : '#185FA5'}
            stroke={isDayOff ? '#B5D4F4' : 'transparent'}
            strokeWidth={isDayOff ? 3 : 0}
            strokeDasharray={isDayOff ? '6 6' : undefined}
            opacity={0.95}
          />
        );
      })}

      {/* checkmarks */}
      {[
        [52, 98],
        [100, 98],
        [148, 98],
        [196, 98],
      ].map(([x, y], idx) => (
        <Path
          key={idx}
          d={`M${x} ${y}l8 8 16-18`}
          fill="none"
          stroke="#E6F1FB"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* rest symbol */}
      <Path
        d="M234 108c10-8 16-8 26 0-10 8-16 8-26 0z"
        fill="#B5D4F4"
        opacity="0.9"
      />

      {/* sun */}
      <Circle cx="242" cy="40" r="12" fill="#FAC775" opacity="0.95" />
    </Svg>
  );
}

