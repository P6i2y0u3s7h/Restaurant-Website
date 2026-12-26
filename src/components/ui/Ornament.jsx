import React from 'react';

/**
 * Aurelia geometric diamond divider ornament inspired by classic fine-dining crests.
 */
export function DiamondDivider({ className = '', align = 'center' }) {
  const justify =
    align === 'left'
      ? 'justify-start'
      : align === 'right'
        ? 'justify-end'
        : 'justify-center';

  return (
    <div
      className={`flex items-center gap-2.5 select-none ${justify} ${className}`}
      aria-hidden="true"
    >
      <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold/75" />
      <span className="h-1.5 w-1.5 rotate-45 border border-gold/80" />
      <span className="h-2.5 w-2.5 rotate-45 bg-gold shadow-[0_0_12px_rgba(228,197,144,0.5)]" />
      <span className="h-1.5 w-1.5 rotate-45 border border-gold/80" />
      <span className="h-px w-10 bg-gradient-to-l from-transparent to-gold/75" />
    </div>
  );
}

/**
 * Small inline section eyebrow label with subtle diamond ornament below it.
 */
export function SectionHeading({
  subtitle,
  title,
  description,
  align = 'center',
  className = '',
  titleClassName = '',
}) {
  const alignClass =
    align === 'left'
      ? 'text-left items-start'
      : align === 'right'
        ? 'text-right items-end'
        : 'text-center items-center';

  return (
    <div className={`flex flex-col ${alignClass} ${className}`}>
      {subtitle && <span className="section-subtitle mb-3">{subtitle}</span>}
      <DiamondDivider align={align} className="mb-5" />
      {title && <h2 className={`section-title ${titleClassName}`}>{title}</h2>}
      {description && (
        <p
          className={`mt-5 max-w-2xl text-[0.95rem] leading-relaxed text-cream-muted/85 ${
            align === 'center' ? 'mx-auto' : ''
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}

/**
 * Elegant rotating circular gold badge (used on hero corner & about section).
 */
export function CircularSeal({
  text = 'FINE DINING • EST 2014 • AURELIA NYC • ',
  centerContent,
  size = 112,
  onClick,
  className = '',
}) {
  const radius = 38;
  const content = (
    <div
      style={{ width: size, height: size }}
      className={`relative flex items-center justify-center rounded-full border border-gold/35 bg-obsidian/75 backdrop-blur-md transition-all duration-500 hover:border-gold hover:bg-obsidian/95 ${className}`}
    >
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 h-full w-full animate-spin-slow"
        aria-hidden="true"
      >
        <defs>
          <path
            id={`seal-path-${size}`}
            d={`M 50, 50 m -${radius}, 0 a ${radius},${radius} 0 1,1 ${
              radius * 2
            },0 a ${radius},${radius} 0 1,1 -${radius * 2},0`}
          />
        </defs>
        <text
          fill="#E4C590"
          fontSize="7.4"
          fontWeight="600"
          letterSpacing="2.2"
          fontFamily="DM Sans, sans-serif"
        >
          <textPath href={`#seal-path-${size}`}>{text}</textPath>
        </text>
      </svg>
      <div className="relative z-10 flex items-center justify-center text-gold">
        {centerContent}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        aria-label="Book a table"
      >
        {content}
      </button>
    );
  }

  return content;
}
