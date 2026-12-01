/**
 * Logos por negócio (ficheiros em /public/brands).
 * Para mudar um logo de sítio basta alterar o id do negócio aqui.
 */
export interface BusinessBrand {
  name: string;
  /** versão escura (para o tema claro) */
  dark: string;
  /** versão branca (para o modo noite) */
  light: string;
  /** proporção largura/altura aproximada, para reservar espaço */
  ratio: number;
}

const FREITAS: BusinessBrand = {
  name: "Freitas Renovações",
  dark: "/brands/freitas-dark.svg",
  light: "/brands/freitas-light.svg",
  ratio: 2433 / 562,
};

const CENTENARIO: BusinessBrand = {
  name: "Centenario — Construção Nova",
  dark: "/brands/centenario-dark.png",
  light: "/brands/centenario-light.png",
  ratio: 358 / 261,
};

const QAMAR: BusinessBrand = {
  name: "Qamar Properties",
  dark: "/brands/qamar-dark.png",
  light: "/brands/qamar-light.png",
  ratio: 840 / 148,
};

export const BUSINESS_BRANDS: Record<string, BusinessBrand> = {
  "biz-construcao": FREITAS,
  "biz-promocao": CENTENARIO,
  "biz-predios": CENTENARIO,
  "biz-wholetailing": QAMAR,
};

export function getBusinessBrand(bizId?: string | null): BusinessBrand | null {
  if (!bizId) return null;
  return BUSINESS_BRANDS[bizId] ?? null;
}
