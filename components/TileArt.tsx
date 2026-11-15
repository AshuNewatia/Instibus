export default function TileArt() {
  return (
    <svg
      viewBox="0 0 360 480"
      className="h-full w-full"
      role="img"
      aria-label="Pattern of quarter-circle tiles in InstiBus colors"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <clipPath id="tile-cell">
          <rect width="120" height="120" rx="18" />
        </clipPath>
      </defs>
      <rect width="360" height="480" fill="var(--background)" />
      <g clipPath="url(#tile-cell)" transform="translate(0 0)">
        <rect width="120" height="120" fill="var(--accent-soft)" />
        <circle cx="0" cy="0" r="120" fill="var(--sage)" />
      </g>
      <g clipPath="url(#tile-cell)" transform="translate(120 0)">
        <rect width="120" height="120" fill="var(--surface)" />
        <circle cx="120" cy="0" r="120" fill="var(--accent-soft)" />
      </g>
      <g clipPath="url(#tile-cell)" transform="translate(240 0)">
        <rect width="120" height="120" fill="var(--accent)" />
        <circle cx="120" cy="120" r="120" fill="var(--accent-soft)" />
      </g>
      <g clipPath="url(#tile-cell)" transform="translate(0 120)">
        <rect width="120" height="120" fill="var(--surface)" />
        <circle cx="0" cy="120" r="120" fill="var(--accent-soft)" />
      </g>
      <g clipPath="url(#tile-cell)" transform="translate(120 120)">
        <rect width="120" height="120" fill="var(--accent-soft)" />
        <circle cx="120" cy="0" r="120" fill="var(--sage)" />
      </g>
      <g clipPath="url(#tile-cell)" transform="translate(240 120)">
        <rect width="120" height="120" fill="var(--surface)" />
        <circle cx="0" cy="0" r="120" fill="var(--accent-soft)" />
      </g>
      <g clipPath="url(#tile-cell)" transform="translate(0 240)">
        <rect width="120" height="120" fill="var(--accent)" />
        <circle cx="0" cy="120" r="120" fill="var(--surface)" />
      </g>
      <g clipPath="url(#tile-cell)" transform="translate(120 240)">
        <rect width="120" height="120" fill="var(--surface)" />
        <circle cx="120" cy="120" r="120" fill="var(--sage)" />
      </g>
      <g clipPath="url(#tile-cell)" transform="translate(240 240)">
        <rect width="120" height="120" fill="var(--accent-soft)" />
        <circle cx="120" cy="0" r="120" fill="var(--accent)" />
      </g>
      <g clipPath="url(#tile-cell)" transform="translate(0 360)">
        <rect width="120" height="120" fill="var(--surface)" />
        <circle cx="0" cy="0" r="120" fill="var(--sage)" />
      </g>
      <g clipPath="url(#tile-cell)" transform="translate(120 360)">
        <rect width="120" height="120" fill="var(--accent-soft)" />
        <circle cx="120" cy="120" r="120" fill="var(--surface)" />
      </g>
      <g clipPath="url(#tile-cell)" transform="translate(240 360)">
        <rect width="120" height="120" fill="var(--surface)" />
        <circle cx="0" cy="120" r="120" fill="var(--accent-soft)" />
      </g>
    </svg>
  );
}
