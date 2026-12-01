/**
 * Marcas (logos quadrados) por negócio — ficheiros em /public/brands.
 * Aparecem DENTRO dos quadrados de cada negócio. Para mudar um logo de sítio
 * basta alterar o id do negócio aqui.
 */
export interface BusinessBrand {
  name: string;
  /** símbolo quadrado escuro, sem fundo (tema claro) */
  mark: string;
  /** símbolo quadrado branco, sem fundo (modo noite) */
  markLight: string;
}

const FREITAS: BusinessBrand = { name: "Freitas Renovações", mark: "/brands/freitas-mark.svg", markLight: "/brands/freitas-mark-light.svg" };
const CENTENARIO: BusinessBrand = { name: "Centenário — Construção Nova", mark: "/brands/centenario-mark.png", markLight: "/brands/centenario-mark-light.png" };
const QAMAR: BusinessBrand = { name: "Qamar Properties", mark: "/brands/qamar-mark.png", markLight: "/brands/qamar-mark-light.png" };

export const BUSINESS_BRANDS: Record<string, BusinessBrand> = {
  "biz-construcao": FREITAS,
  "biz-promocao": CENTENARIO,
  "biz-predios": CENTENARIO,
  "biz-fixflip": CENTENARIO,
  "biz-wholetailing": QAMAR,
};

export function getBusinessBrand(bizId?: string | null): BusinessBrand | null {
  if (!bizId) return null;
  return BUSINESS_BRANDS[bizId] ?? null;
}
