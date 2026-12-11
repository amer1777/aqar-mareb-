export function BrandLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          stroke={inverted ? '#C9A86A' : '#B89352'}
          strokeWidth="1.5"
        />
        <path
          d="M8 24V14.5L16 8L24 14.5V24"
          stroke={inverted ? '#FAF8F3' : '#0D281D'}
          strokeWidth="1.75"
          strokeLinecap="square"
        />
        <path
          d="M13 24V17.5C13 15.8431 14.3431 14.5 16 14.5C17.6569 14.5 19 15.8431 19 17.5V24"
          stroke={inverted ? '#C9A86A' : '#B89352'}
          strokeWidth="1.5"
        />
      </svg>
      <span
        className={`font-display text-xl sm:text-2xl font-bold tracking-tight ${
          inverted ? 'text-[#FAF8F3]' : 'text-[#0D281D]'
        }`}
      >
        عقار مأرب
      </span>
    </span>
  );
}
