/* eslint-disable @next/next/no-img-element */
import { getBusinessBrand } from "@/lib/business-brands";
import { cn } from "@/lib/utils";

/** Símbolo quadrado do negócio, para usar dentro de um quadrado (tile). */
export function BusinessMark({ bizId, className }: { bizId?: string | null; className?: string }) {
  const brand = getBusinessBrand(bizId);
  if (!brand) return null;
  return (
    <img
      src={brand.mark}
      alt={brand.name}
      title={brand.name}
      draggable={false}
      className={cn("brand-logo w-full h-full p-1.5", className)}
    />
  );
}
