'use client';

import { useState } from 'react';

export default function CareerHero3D() {
  const [tilt, setTilt] = useState({ x: 4, y: 8 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      x: Number((-py * 12).toFixed(2)),
      y: Number((px * 14).toFixed(2))
    });
  };

  const resetTilt = () => setTilt({ x: 4, y: 8 });

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      className="w-full h-56 sm:h-64 flex items-center justify-center select-none"
      style={{ perspective: '1000px' }}
    >
      <div
        className="transition-transform duration-300 ease-out"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`
        }}
      >
        {/* Clean 3D Isometric Briefcase + CV Document SVG */}
        <svg
          viewBox="0 0 320 240"
          className="w-64 sm:w-72 h-auto drop-shadow-[0_22px_28px_rgba(0,0,0,0.42)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Career 3D Illustration"
        >
          {/* Soft Ground Shadow */}
          <ellipse cx="160" cy="212" rx="92" ry="14" fill="#021D17" fillOpacity="0.55" />

          {/* Back Folder / Briefcase Body (3D Extruded) */}
          <path
            d="M66 96L160 54L254 96V174L160 216L66 174V96Z"
            fill="#0A5C4B"
          />
          {/* Left Face */}
          <path
            d="M66 96L160 138V216L66 174V96Z"
            fill="#0E6F5B"
          />
          {/* Right Face */}
          <path
            d="M254 96L160 138V216L254 174V96Z"
            fill="#074A3C"
          />

          {/* Top Handle */}
          <path
            d="M132 76V62C132 56.477 136.477 52 142 52H178C183.523 52 188 56.477 188 62V76"
            stroke="#86B817"
            strokeWidth="7"
            strokeLinecap="round"
          />

          {/* Crisp 3D CV / Document Sheet Emerging from Top */}
          <g transform="translate(0, -6)">
            <path
              d="M96 64L160 36L224 64L160 92L96 64Z"
              fill="#FFFFFF"
            />
            <path
              d="M96 64L160 92V124L96 96V64Z"
              fill="#E2E8F0"
            />
            <path
              d="M224 64L160 92V124L224 96V64Z"
              fill="#CBD5E1"
            />
            {/* Document Accent Lines */}
            <path d="M126 62L160 47L186 58" stroke="#86B817" strokeWidth="4" strokeLinecap="round" />
            <path d="M134 71L168 56" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* Front Flap */}
          <path
            d="M66 96L160 138L254 96L160 120L66 96Z"
            fill="#11836B"
          />

          {/* Center Metallic Clasp */}
          <rect
            x="151"
            y="129"
            width="18"
            height="14"
            rx="3"
            fill="#86B817"
          />
          <rect
            x="155"
            y="133"
            width="10"
            height="6"
            rx="1.5"
            fill="#053F33"
          />
        </svg>
      </div>
    </div>
  );
}
