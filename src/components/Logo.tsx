import React from 'react';

export interface LogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | number;
  variant?: 'icon' | 'full' | 'animated';
  theme?: 'default' | 'monochrome' | 'gold';
  className?: string;
  showText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  variant = 'full',
  theme = 'default',
  className = '',
  showText = true,
}) => {
  // Dimension mapping
  const sizeMap: Record<string, { icon: number; textClass: string; gap: string }> = {
    xs: { icon: 18, textClass: 'text-xs font-semibold tracking-tight', gap: 'gap-1.5' },
    sm: { icon: 24, textClass: 'text-sm font-semibold tracking-tight', gap: 'gap-2' },
    md: { icon: 32, textClass: 'text-base font-bold tracking-tight', gap: 'gap-2.5' },
    lg: { icon: 44, textClass: 'text-xl font-extrabold tracking-tight', gap: 'gap-3' },
    xl: { icon: 64, textClass: 'text-3xl font-black tracking-tight', gap: 'gap-4' },
    '2xl': { icon: 96, textClass: 'text-4xl font-black tracking-tight', gap: 'gap-5' },
    '3xl': { icon: 128, textClass: 'text-5xl font-black tracking-tight', gap: 'gap-6' },
  };

  const currentSize = typeof size === 'number' 
    ? { icon: size, textClass: 'text-base font-bold tracking-tight', gap: 'gap-2.5' }
    : (sizeMap[size] || sizeMap.md);

  const shouldRenderText = (variant === 'full' || showText) && variant !== 'icon';

  // Gradient ID prefix to prevent SVG gradient conflicts
  const idPrefix = React.useId().replace(/:/g, '');

  return (
    <div className={`inline-flex items-center ${currentSize.gap} select-none ${className}`}>
      {/* High Performance Vector SVG Icon */}
      <svg
        width={currentSize.icon}
        height={currentSize.icon}
        viewBox="0 0 512 512"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0 transition-transform duration-300 hover:scale-105"
        aria-label="NoteFlow Feather Quill Logo"
      >
        <defs>
          {/* Feather Vane Gradient */}
          <linearGradient id={`${idPrefix}-quill`} x1="0%" y1="0%" x2="100%" y2="100%">
            {theme === 'gold' ? (
              <>
                <stop offset="0%" stopColor="#FEF3C7" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#D97706" />
              </>
            ) : theme === 'monochrome' ? (
              <>
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#E5E7EB" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="70%" stopColor="#F3F4F6" />
                <stop offset="100%" stopColor="#E5E7EB" />
              </>
            )}
          </linearGradient>

          {/* Fountain Pen Nib Gradient */}
          <linearGradient id={`${idPrefix}-nib`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>

          {/* Flowing Ink Wave Stroke Gradient */}
          <linearGradient id={`${idPrefix}-ink`} x1="0%" y1="0%" x2="100%" y2="0%">
            {theme === 'gold' ? (
              <>
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#D97706" />
              </>
            ) : theme === 'monochrome' ? (
              <>
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#9CA3AF" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#6366F1" />
                <stop offset="50%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#06B6D4" />
              </>
            )}
          </linearGradient>

          {/* Subtle Ambient Glow */}
          <filter id={`${idPrefix}-glow`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <g filter={`url(#${idPrefix}-glow)`}>
          {/* Feather Vanes (Soft layered vector curves) */}
          <path
            fill={`url(#${idPrefix}-quill)`}
            d="
              M 390,70
              C 320,80 230,130 170,220
              C 145,258 130,298 122,342
              C 134,310 156,280 185,255
              C 230,215 295,185 365,168
              C 340,195 300,230 245,268
              C 200,298 165,335 142,380
              C 160,352 188,330 220,312
              C 275,282 345,255 410,240
              C 385,270 345,305 290,340
              C 240,372 195,410 162,455
              C 185,420 220,395 260,378
              C 315,355 380,335 435,325
              C 410,340 380,360 345,385
              C 295,420 250,455 210,490
              L 190,465
              C 220,425 265,385 315,350
              C 365,315 420,290 470,270
              C 430,230 380,180 330,130
              C 360,115 390,95 415,75
              Z
            "
            opacity="0.96"
          />

          {/* Inner Vane Texture Overlay */}
          <path
            fill="#FFFFFF"
            opacity="0.25"
            d="
              M 390,70
              C 340,85 270,125 210,185
              C 185,210 165,240 150,270
              C 160,250 175,232 195,215
              C 245,172 315,135 385,110
              L 390,70 Z
            "
          />

          {/* Central Feather Shaft/Spine */}
          <path
            fill="none"
            stroke="#E5E7EB"
            strokeWidth="7"
            strokeLinecap="round"
            d="
              M 405,75
              C 330,150 240,260 148,395
              L 135,415
            "
          />

          {/* Metallic Fountain Pen Nib Collar */}
          <path
            fill={`url(#${idPrefix}-nib)`}
            d="
              M 148,395
              L 135,415
              L 122,434
              L 115,444
              C 112,448 108,452 104,458
              L 124,464
              C 130,458 136,450 140,444
              L 148,395 Z
            "
          />

          {/* Precision Fountain Pen Nib Tip */}
          <path
            fill={`url(#${idPrefix}-nib)`}
            stroke="#B45309"
            strokeWidth="1.5"
            d="
              M 135,415
              L 118,442
              L 98,470
              C 96,473 93,475 90,477
              L 93,470
              L 106,448
              L 124,424
              Z
            "
          />
          {/* Nib Breather Hole & Center Slit */}
          <circle cx="112" cy="450" r="3.5" fill="#050505" />
          <line x1="112" y1="450" x2="90" y2="477" stroke="#050505" strokeWidth="2.5" strokeLinecap="round" />

          {/* Flowing Ink Wave Stroke */}
          <path
            fill="none"
            stroke={`url(#${idPrefix}-ink)`}
            strokeWidth="14"
            strokeLinecap="round"
            d="
              M 90,477
              C 120,488 170,490 230,475
              C 300,458 360,442 430,448
              C 460,450 485,458 500,465
            "
          />

          {/* Ink Stroke Highlight Curve */}
          <path
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.8"
            d="
              M 92,476
              C 120,486 170,488 230,473
              C 300,456 360,440 430,446
              C 460,448 485,456 498,463
            "
          />
        </g>
      </svg>

      {/* Styled NoteFlow Typography Lockup */}
      {shouldRenderText && (
        <span className={`${currentSize.textClass} text-white`}>
          Note
          <span className={theme === 'monochrome' ? 'text-neutral-400' : 'bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent'}>
            Flow
          </span>
        </span>
      )}
    </div>
  );
};

export default Logo;
