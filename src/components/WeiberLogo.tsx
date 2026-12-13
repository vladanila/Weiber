interface WeiberLogoProps {
  className?: string;
  variant?: "mark" | "watermark";
}

export function WeiberLogo({
  className = "size-7",
  variant = "mark",
}: WeiberLogoProps) {
  if (variant === "watermark") {
    return (
      <svg
        viewBox="0 0 120 120"
        className={className}
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="10"
          y="10"
          width="44"
          height="44"
          rx="12"
          stroke="currentColor"
          strokeWidth="6"
        />
        <rect
          x="66"
          y="10"
          width="44"
          height="44"
          rx="22"
          stroke="currentColor"
          strokeWidth="6"
        />
        <rect
          x="10"
          y="66"
          width="44"
          height="44"
          rx="22"
          stroke="currentColor"
          strokeWidth="6"
        />
        <rect
          x="66"
          y="66"
          width="44"
          height="44"
          rx="12"
          stroke="currentColor"
          strokeWidth="6"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 36 36"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <rect
        width="36"
        height="36"
        rx="10"
        fill="var(--bg-elevated)"
        stroke="var(--border-strong)"
        strokeWidth="1.25"
      />
      <rect x="6.5" y="6.5" width="9.5" height="9.5" rx="2.75" fill="var(--accent)" />
      <rect x="20" y="6.5" width="9.5" height="9.5" rx="4.75" fill="var(--amber)" />
      <rect x="6.5" y="20" width="9.5" height="9.5" rx="4.75" fill="var(--sky)" />
      <rect x="20" y="20" width="9.5" height="9.5" rx="2.75" fill="var(--text-primary)" />
    </svg>
  );
}
