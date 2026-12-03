export const BRAND = {
  name: 'Rollcall',
};

export function TallyMark({ size = 28, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M7 5v22M13 5v22M19 5v22M25 5v22M3 23 29 9" />
    </svg>
  );
}
