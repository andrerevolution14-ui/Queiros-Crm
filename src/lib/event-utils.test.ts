import { describe, it, expect } from "vitest";
import { getAutoEndTime } from "./event-utils";

describe("getAutoEndTime", () => {
  it("deve ajustar a hora de fim para 1 hora depois quando o início é 15:00 e o fim anterior era 11:00", () => {
    const result = getAutoEndTime("15:00", "11:00");
    expect(result).toBe("16:00");
  });

  it("deve ajustar a hora de fim para 16:30 quando o início é 15:30", () => {
    const result = getAutoEndTime("15:30", "11:00");
    expect(result).toBe("16:30");
  });

  it("deve manter a hora de fim se já for pelo menos 1 hora mais tarde", () => {
    // 10:00 início, 12:00 fim (2 horas) -> mantém 12:00
    const result = getAutoEndTime("10:00", "12:00");
    expect(result).toBe("12:00");
  });

  it("deve ajustar se a hora de fim atual for apenas 30 minutos depois", () => {
    // 15:00 início e 15:30 fim -> avança para 16:00
    const result = getAutoEndTime("15:00", "15:30");
    expect(result).toBe("16:00");
  });

  it("deve limitar a 23:59 se passar da meia-noite no mesmo dia", () => {
    const result = getAutoEndTime("23:15", "11:00");
    expect(result).toBe("23:59");
  });

  it("deve preencher 1 hora depois quando o fim atual estiver vazio", () => {
    const result = getAutoEndTime("14:00", "");
    expect(result).toBe("15:00");
  });
});
