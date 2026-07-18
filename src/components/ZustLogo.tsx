import React, { useState } from 'react';

interface ZustLogoProps {
  className?: string;
  size?: number;
  logoUrl?: string;
}

export default function ZustLogo({ className = '', size = 48, logoUrl }: ZustLogoProps) {
  const [hasError, setHasError] = useState(false);
  const finalLogoUrl = logoUrl || '/logo.png';

  if (hasError) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 400 400"
        className={`${className} select-none`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer Glow / Circular border */}
        <circle cx="200" cy="200" r="185" stroke="#13529a" strokeWidth="4" />
        <circle cx="200" cy="200" r="150" fill="#13529a" />
        <circle cx="200" cy="200" r="142" stroke="#ffffff" strokeWidth="2" />

        <path
          d="M 200,90 C 265,90 320,130 320,200 C 320,280 200,325 200,325 C 200,325 80,280 80,200 C 80,130 135,90 200,90 Z"
          fill="#ffffff"
        />

        <path
          d="M 130,125 C 160,145 180,165 200,200 C 220,165 240,145 270,125 C 250,110 225,103 200,103 C 175,103 150,110 130,125 Z"
          fill="#13529a"
        />
        <polygon
          points="200,128 203,137 212,137 205,142 208,151 200,146 192,151 195,142 188,137 197,137"
          fill="#ffffff"
        />

        <path
          d="M 200,265 C 215,255 245,250 290,255 L 290,215 C 245,210 215,215 200,225 C 185,215 155,210 110,215 L 110,255 C 155,250 185,255 200,265 Z"
          fill="#ffffff"
          stroke="#13529a"
          strokeWidth="3.5"
        />
        <path d="M 200,225 L 200,265" stroke="#13529a" strokeWidth="3.5" />

        <line x1="200" y1="210" x2="200" y2="175" stroke="#13529a" strokeWidth="4" strokeLinecap="round" />
        <line x1="180" y1="213" x2="155" y2="185" stroke="#13529a" strokeWidth="4" strokeLinecap="round" />
        <line x1="220" y1="213" x2="245" y2="185" stroke="#13529a" strokeWidth="4" strokeLinecap="round" />
        <line x1="162" y1="222" x2="128" y2="205" stroke="#13529a" strokeWidth="4" strokeLinecap="round" />
        <line x1="238" y1="222" x2="272" y2="205" stroke="#13529a" strokeWidth="4" strokeLinecap="round" />
        <line x1="147" y1="233" x2="108" y2="225" stroke="#13529a" strokeWidth="4" strokeLinecap="round" />
        <line x1="253" y1="233" x2="292" y2="225" stroke="#13529a" strokeWidth="4" strokeLinecap="round" />

        {/* Bilingual Text along outer circle */}
        {/* Top Arabic Text Curve */}
        <path id="arabic-text-path" d="M 90,200 A 110,110 0 0,1 310,200" fill="none" />
        <text fontFamily="Arial, sans-serif" fontSize="16" fontWeight="bold" fill="white" letterSpacing="1">
          <textPath href="#arabic-text-path" startOffset="50%" textAnchor="middle">
            جامعة زمزم للعلوم والتكنولوجيا
          </textPath>
        </text>

        {/* Bottom English Text Curve */}
        <path id="english-text-path" d="M 90,200 A 110,110 0 0,0 310,200" fill="none" />
        <text fontFamily="Inter, sans-serif" fontSize="11" fontWeight="800" fill="white" letterSpacing="1.2">
          <textPath href="#english-text-path" startOffset="50%" textAnchor="middle">
            ZAMZAM UNIVERSITY OF SCIENCE & TECHNOLOGY
          </textPath>
        </text>
      </svg>
    );
  }

  return (
    <div 
      className={`zust-logo-shell inline-flex items-center justify-center p-1.5 rounded-xl shrink-0 ${className}`}
      style={{ height: `${size}px`, width: `${size * 2.8}px` }}
    >
      <img
        src={finalLogoUrl}
        className="h-full w-full object-contain"
        alt="ZUST Logo"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
      />
    </div>
  );
}
