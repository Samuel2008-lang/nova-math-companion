// One angle-unit setting (DEG/RAD) shared by every part of the app.
// The calculator keypad, Nova Assistant and Algebra Solver all read the same stored value.
export type AngleUnit = "deg" | "rad";
export const ANGLE_UNIT_KEY = "novacalc-angle-unit";

export function getStoredAngleUnit(): AngleUnit {
  try { return localStorage.getItem(ANGLE_UNIT_KEY) === "rad" ? "rad" : "deg"; }
  catch { return "deg"; }
}

export function storeAngleUnit(unit: AngleUnit): void {
  try { localStorage.setItem(ANGLE_UNIT_KEY, unit); } catch { /* the choice stays active for this session */ }
}
