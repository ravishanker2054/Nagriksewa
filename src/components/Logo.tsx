export function Logo({
  className = 'w-9 h-9',
  bgColor = '#102A43',
  accentColor = '#159447',
  highlightColor = '#2385D1',
}: {
  className?: string;
  bgColor?: string;
  accentColor?: string;
  highlightColor?: string;
}) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="44" height="44" rx="10" fill={bgColor} />
      <path
        d="M8 31L16.5 21.5L22 26.5L28.5 18.5L36 31H8Z"
        fill={accentColor}
        fillOpacity="0.32"
      />
      <path
        d="M8 31L16.5 21.5L22 26.5L28.5 18.5L36 31"
        stroke={accentColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="14" r="3.75" fill="#FFFFFF" />
      <path
        d="M15.5 23.5C15.5 20.5 18.4 18.5 22 18.5C25.6 18.5 28.5 20.5 28.5 23.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="33" cy="11" r="2.2" fill={highlightColor} />
      <path
        d="M27.5 11.5C29.3 10.6 31 10.6 33 11"
        stroke={highlightColor}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
