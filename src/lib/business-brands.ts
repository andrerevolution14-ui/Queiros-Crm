/**
 * Marcas (logos quadrados) por negócio — ficheiros em /public/brands.
 * Aparecem DENTRO dos quadrados de cada negócio. Para mudar um logo de sítio
 * basta alterar o id do negócio aqui.
 */
export interface BusinessBrand {
  name: string;
  /** símbolo quadrado (azul-marinho sobre transparente) */
  mark: string;
}

const FREITAS: BusinessBrand = { name: "Freitas Renovações", mark: "/brands/freitas-mark.svg" };
const CENTENARIO: BusinessBrand = { name: "Centenário — Construção Nova", mark: "/brands/centenario-mark.png" };
const QAMAR: BusinessBrand = { name: "Qamar Properties", mark: "/brands/qamar-mark.png" };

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
