/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

interface CentenarioLogoProps {
  /** classe de altura, ex: "h-7" */
  heightClass?: string;
  className?: string;
}

/** Logo horizontal Centenário (versão escura no tema claro, branca no modo noite). */
export function CentenarioLogo({ heightClass = "h-7", className }: CentenarioLogoProps) {
  return (
    <span className={cn("inline-flex items-center select-none", className)}>
      <img src="/brands/centenario-logo-dark.png" alt="Centenário — Construção Nova" draggable={false} className={cn("brand-logo w-auto dark:hidden", heightClass)} />
      <img src="/brands/centenario-logo-light.png" alt="" aria-hidden draggable={false} className={cn("brand-logo w-auto hidden dark:block", heightClass)} />
    </span>
  );
}
