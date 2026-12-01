/* eslint-disable @next/next/no-img-element */
import { getBusinessBrand } from "@/lib/business-brands";
import { cn } from "@/lib/utils";

/** Logo do negócio (troca automaticamente para a versão branca no modo noite). */
export function BusinessLogo({
  bizId,
  className,
  heightClass = "h-6",
}: {
  bizId?: string | null;
  className?: string;
  heightClass?: string;
}) {
  const brand = getBusinessBrand(bizId);
  if (!brand) return null;
  return (
    <span className={cn("inline-flex items-center shrink-0", className)} title={brand.name}>
      <img src={brand.dark} alt={brand.name} className={cn("brand-logo w-auto dark:hidden", heightClass)} draggable={false} />
      <img src={brand.light} alt="" aria-hidden className={cn("brand-logo w-auto hidden dark:block", heightClass)} draggable={false} />
    </span>
  );
}
