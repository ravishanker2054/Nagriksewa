export function NepalFlag({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Flag of Nepal"
    >
      <title>Nepal</title>
      <path
        d="M2.5 2.5L20.5 13H9.5L21.5 25.5H2.5V2.5Z"
        fill="#DC143C"
        stroke="#003893"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Upper Moon */}
      <path
        d="M5.2 9.4C5.7 10.6 6.9 11.3 8.2 11.2C9.3 11.1 10.2 10.4 10.6 9.4C9.9 10.1 8.9 10.4 7.9 10.3C6.8 10.2 5.8 9.9 5.2 9.4Z"
        fill="#FFFFFF"
      />
      <circle cx="7.9" cy="8.9" r="1.2" fill="#FFFFFF" />
      {/* Lower Sun */}
      <circle cx="8.2" cy="19.6" r="2.1" fill="#FFFFFF" />
      <path
        d="M8.2 16.3L8.7 17.5L9.9 16.8L9.6 18.1L10.9 18.2L9.9 19.1L11.1 19.9L9.8 20.2L10.4 21.4L9.1 21.0L8.9 22.3L8.2 21.3L7.4 22.3L7.2 21.0L5.9 21.4L6.5 20.2L5.2 19.9L6.4 19.1L5.4 18.2L6.7 18.1L6.4 16.8L7.6 17.5L8.2 16.3Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
