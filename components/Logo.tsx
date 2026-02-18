
import React from 'react';

const Logo: React.FC<{ className?: string }> = ({ className = "w-12 h-12" }) => {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="relative w-10 h-10 bg-[#1a1c23] rounded-lg border border-gray-700 flex items-center justify-center overflow-hidden">
        <svg viewBox="0 0 100 100" className="w-8 h-8 text-white fill-current">
          <path d="M10 70 L30 50 L50 65 L85 25 L85 45 M85 25 L65 25" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className="font-montserrat text-lg font-extrabold tracking-tighter leading-none">ASPIRANTE</span>
        <span className="font-montserrat text-sm font-light italic tracking-[0.2em] leading-none opacity-80">INVESTIDOR</span>
      </div>
    </div>
  );
};

export default Logo;
