import React from 'react';

/**
 * Original Aurelia monogram crest + wordmark SVG.
 */
export function Logo({ compact = false, className = '', onClick }) {
  const inner = (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={compact ? 34 : 40}
        height={compact ? 34 : 40}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="1"
          stroke="#E4C590"
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        <rect
          x="6"
          y="6"
          width="36"
          height="36"
          stroke="#E4C590"
          strokeWidth="0.7"
          strokeOpacity="0.35"
        />
        <path
          d="M24 11L34.5 36H30.5L28 29.8H20L17.5 36H13.5L24 11ZM24 17.8L21.1 26H26.9L24 17.8Z"
          fill="#E4C590"
        />
        <path d="M24 6.5L25.6 8.1L24 9.7L22.4 8.1L24 6.5Z" fill="#E4C590" />
      </svg>
      <span className="flex flex-col leading-none text-left">
        <span
          className={`font-serif tracking-[0.28em] text-cream ${
            compact ? 'text-[1.15rem]' : 'text-[1.35rem]'
          }`}
        >
          AURELIA
        </span>
        <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.38em] text-gold/85">
          Hearth &amp; Table
        </span>
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-gold"
        aria-label="Aurelia Home"
      >
        {inner}
      </button>
    );
  }

  return inner;
}
