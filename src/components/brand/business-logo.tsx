/* eslint-disable @next/next/no-img-element */
import { getBusinessBrand } from "@/lib/business-brands";
import { cn } from "@/lib/utils";

/** Símbolo quadrado do negócio, sem fundo, centrado dentro do quadrado onde for colocado. */
export function BusinessMark({ bizId, className }: { bizId?: string | null; className?: string }) {
  const brand = getBusinessBrand(bizId);
  if (!brand) return null;
  const cls = cn("brand-logo block w-full h-full object-contain object-center p-[18%]", className);
  return (
    <>
      <img src={brand.mark} alt={brand.name} title={brand.name} draggable={false} className={cn(cls, "dark:hidden")} />
      <img src={brand.markLight} alt="" aria-hidden draggable={false} className={cn(cls, "hidden dark:block")} />
    </>
  );
}
