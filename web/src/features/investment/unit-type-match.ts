export interface UnitTypeEligibilityResult {
  isEligible: boolean;
  reason: string | null;
}

interface ParsedUnitTypeDescriptor {
  normalized: string;
  family: string | null;
  modifiers: ReadonlySet<string>;
}

/**
 * Normalizes Vietnamese unit type labels for case-, diacritic-, and spacing-insensitive matching.
 */
function normalizeUnitText(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parses a unit type string into a normalized family plus subtype modifiers.
 * Specialized property types are checked before bedroom counts so labels like
 * "Penthouse 4PN" or "Biệt thự 4PN" are never misclassified as standard "4pn".
 */
function parseUnitTypeDescriptor(raw: string): ParsedUnitTypeDescriptor {
  const normalized = normalizeUnitText(raw);
  const modifiers = new Set<string>();

  if (/\bpenthouse\b/.test(normalized)) {
    return { normalized, family: "penthouse", modifiers };
  }

  if (/\bsky\s*villa\b/.test(normalized)) {
    return { normalized, family: "sky_villa", modifiers };
  }

  if (/\b(?:duplex|thong\s*tang)\b/.test(normalized)) {
    return { normalized, family: "duplex", modifiers };
  }

  if (
    /\b(?:shop\s*house|nha\s*pho\s*thuong\s*mai|thuong\s*mai\s*dich\s*vu)\b/.test(
      normalized,
    )
  ) {
    if (/\bboutique\b/.test(normalized)) modifiers.add("boutique");
    if (/\bkhoi\s*de\b/.test(normalized)) modifiers.add("khoi_de");
    if (/\b(?:goc|corner)\b/.test(normalized)) modifiers.add("corner");
    return { normalized, family: "shophouse", modifiers };
  }

  if (/\b(?:biet\s*thu|villa)\b/.test(normalized)) {
    if (/\bdon\s*lap\b/.test(normalized)) modifiers.add("don_lap");
    if (/\bsong\s*lap\b/.test(normalized)) modifiers.add("song_lap");
    if (/\btu\s*lap\b/.test(normalized)) modifiers.add("tu_lap");
    if (/\blien\s*lap\b/.test(normalized)) modifiers.add("lien_lap");
    if (/\b(?:goc|corner)\b/.test(normalized)) modifiers.add("corner");
    return { normalized, family: "biet_thu", modifiers };
  }

  if (/\b(?:lien\s*ke|nha\s*pho|townhouse)\b/.test(normalized)) {
    if (/\b(?:goc|corner)\b/.test(normalized)) modifiers.add("corner");
    return { normalized, family: "lien_ke", modifiers };
  }

  if (/\bstudio\b/.test(normalized)) {
    return { normalized, family: "studio", modifiers };
  }

  const bedroomMatch =
    /(?:^|\b)([1-9])\s*(?:pn|phong\s*ngu|br|bedroom|ngu)(?=$|\b|\+|[^a-z0-9]|[1-9]\s*(?:wc|vs|toilet|bath)\b)/.exec(
      normalized,
    );
  if (bedroomMatch?.[1]) {
    if (
      /\+(?!\s*[1-9]\s*(?:wc|vs|toilet|bath)\b)/.test(normalized) ||
      /\bplus\b/.test(normalized) ||
      /\bcong\s*1\b/.test(normalized)
    ) {
      modifiers.add("plus");
    }
    if (/\b(?:goc|corner)\b/.test(normalized)) {
      modifiers.add("corner");
    }
    if (/\bdual[\s-]*key\b/.test(normalized)) {
      modifiers.add("dual_key");
    }
    return {
      normalized,
      family: `${bedroomMatch[1]}pn`,
      modifiers,
    };
  }

  if (/\bdual[\s-]*key\b/.test(normalized)) {
    return { normalized, family: "dual_key", modifiers };
  }

  return { normalized, family: null, modifiers };
}

/**
 * Checks whether a candidate unit type is eligible under a scheme's applicableUnitTypes rules.
 * Uses exact normalized matching plus one-way semantic subtype inclusion:
 * broad rules (e.g. "2PN", "Biệt thự") match narrower subtypes (e.g. "2PN + 1", "Biệt thự Đơn lập"),
 * while narrow rules (e.g. "2PN+", "Biệt thự Đơn lập") only match units carrying those modifiers.
 */
export function isUnitTypeMatchingApplicable(
  applicableUnitTypes: readonly string[],
  unitType?: string | null,
): UnitTypeEligibilityResult {
  if (applicableUnitTypes.length === 0 || !unitType || !unitType.trim()) {
    return { isEligible: true, reason: null };
  }

  const target = parseUnitTypeDescriptor(unitType);
  const matched = applicableUnitTypes.some((ruleRaw) => {
    if (!ruleRaw.trim()) return false;
    const rule = parseUnitTypeDescriptor(ruleRaw);
    if (rule.normalized === target.normalized) {
      return true;
    }
    if (rule.family === "dual_key" && target.modifiers.has("dual_key")) {
      return true;
    }
    if (rule.family !== null && rule.family === target.family) {
      return Array.from(rule.modifiers).every((mod) =>
        target.modifiers.has(mod),
      );
    }
    return false;
  });

  if (matched) {
    return { isEligible: true, reason: null };
  }

  return {
    isEligible: false,
    reason: `Chỉ áp dụng cho loại căn: ${applicableUnitTypes.join(", ")}.`,
  };
}
