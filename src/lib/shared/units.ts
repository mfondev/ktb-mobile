export type WeightUnit = "kg" | "lb";
export type LengthUnit = "cm" | "in";

const KG_PER_LB = 0.45359237;
const CM_PER_INCH = 2.54;

/** Convert a typed value to kilograms. The result is stored as it is, without rounding. */
export function toKg(value: number, unit: WeightUnit): number {
  return unit === "kg" ? value : value * KG_PER_LB;
}

/** Convert stored kilograms to the user's unit. Round only with a `format` function. */
export function fromKg(kg: number, unit: WeightUnit): number {
  return unit === "kg" ? kg : kg / KG_PER_LB;
}

/** Convert a typed value to centimetres. The result is stored as it is, without rounding. */
export function toCm(value: number, unit: LengthUnit): number {
  return unit === "cm" ? value : value * CM_PER_INCH;
}

/** Convert stored centimetres to the user's unit. Round only with a `format` function. */
export function fromCm(cm: number, unit: LengthUnit): number {
  return unit === "cm" ? cm : cm / CM_PER_INCH;
}

/** Round for display and drop a trailing ".0". */
export function formatNumber(value: number, decimals = 1): string {
  return new Intl.NumberFormat("en-GB", { maximumFractionDigits: decimals }).format(value);
}

/** Show a stored weight in the user's unit, such as "60 kg" or "132.3 lb". */
export function formatWeight(kg: number, unit: WeightUnit, decimals = 1): string {
  return `${formatNumber(fromKg(kg, unit), decimals)} ${unit}`;
}

/** Kilogram plates come in 1.25 kg, so a lifted weight needs two decimals. Pounds need one. */
const loadDecimals = (unit: WeightUnit) => (unit === "kg" ? 2 : 1);

/** Show a lifted weight, such as "51.25 kg". */
export function formatLoad(kg: number, unit: WeightUnit): string {
  return formatWeight(kg, unit, loadDecimals(unit));
}

/** A lifted weight as a number for an input in the user's unit. */
export function loadValue(kg: number | null, unit: WeightUnit): number {
  return Number(fromKg(kg ?? 0, unit).toFixed(loadDecimals(unit)));
}

/** Show a stored length in the user's unit, such as "80 cm" or "31.5 in". */
export function formatLength(cm: number, unit: LengthUnit, decimals = 1): string {
  return `${formatNumber(fromCm(cm, unit), decimals)} ${unit}`;
}

/** Step for the plus and minus buttons, matching the smallest common plate pair. */
export function weightStep(unit: WeightUnit): number {
  return unit === "kg" ? 2.5 : 5;
}

/** Show seconds as "45 sec", "1:30" or "1:02:00". */
export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  if (whole < 60) return `${whole} sec`;
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = String(whole % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

/** One weight for each day for the chart: the latest of that day. */
export function chartWeights<T extends { measured_at: string; created_at: string }>(entries: T[], dayOf: (time: string) => string): T[] {
  const oldestFirst = [...entries].sort((a, b) => Date.parse(a.measured_at) - Date.parse(b.measured_at) || Date.parse(a.created_at) - Date.parse(b.created_at));
  return [...new Map(oldestFirst.map((entry) => [dayOf(entry.measured_at), entry])).values()];
}
