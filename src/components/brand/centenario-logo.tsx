"use client";

import Image from "next/image";
import { useState } from "react";

interface CentenarioLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showSubtitle?: boolean;
}

export function CentenarioLogo({ size = "md", showSubtitle = true }: CentenarioLogoProps) {
  const [imageError, setImageError] = useState(false);
  const dims =
    size === "sm"
      ? { w: 160, h: 42, cls: "h-9 w-auto max-w-[150px]" }
      : size === "lg"
      ? { w: 260, h: 70, cls: "h-14 w-auto max-w-[200px]" }
      : size === "xl"
      ? { w: 320, h: 84, cls: "h-16 w-auto max-w-[220px]" }
      : { w: 210, h: 56, cls: "h-12 w-auto max-w-[180px]" };

  if (!imageError) {
    return (
      <div className="flex items-center justify-center select-none py-1">
        <Image
          src="/logo.png"
          alt="Centenario"
          width={dims.w}
          height={dims.h}
          className={`${dims.cls} object-contain transition-all duration-300 drop-shadow-[0_2px_10px_rgba(13,148,136,0.18)]`}
          priority
          onError={() => setImageError(true)}
        />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 select-none py-1">
      <span
        className="font-black text-3xl tracking-wider leading-none"
        style={{
          background: "linear-gradient(135deg, #0d9488, #0284c7)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        }}
      >
        𝕮
      </span>
      <div>
        <span className="font-extrabold text-[17px] tracking-wider block text-slate-900 leading-none">
          CENTENARIO
        </span>
        {showSubtitle && (
          <span className="text-[10px] font-bold text-[#0d9488] tracking-widest uppercase block mt-1">
            Life & Business CRM
          </span>
        )}
      </div>
    </div>
  );
}
