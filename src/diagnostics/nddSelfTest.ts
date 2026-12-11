export type NativeSelfTestStep = { id: string; label: string; mode: "basic" | "scientific" | "graphing"; keys?: string[]; expected: string; equation?: string; };
export const NDD_SELF_TEST_STEPS: NativeSelfTestStep[] = [
  { id: "basic-add", label: "Basic calculator · addition", mode: "basic", keys: ["2", "+", "3", "="], expected: "5" },
  { id: "scientific-sine", label: "Scientific calculator · sine (DEG)", mode: "scientific", keys: ["sin", "3", "0", "="], expected: "0.5" },
  { id: "graph-parabola", label: "Graphing calculator · parabola", mode: "graphing", equation: "x^2", expected: "Graph [−10, 10]" },
];
export type NativeSelfTestSession = { active: boolean; index: number; results: Array<{ id: string; mode: string; expected: string; actual: string; passed: boolean; timestamp: string; error?: string }>; };
const KEY = "novacalc-ndd-native-self-test";
export function readNativeSelfTest(): NativeSelfTestSession | null {
  try { const raw = sessionStorage.getItem(KEY); return raw ? JSON.parse(raw) as NativeSelfTestSession : null; } catch { return null; }
}
export function writeNativeSelfTest(value: NativeSelfTestSession | null) {
  if (value) sessionStorage.setItem(KEY, JSON.stringify(value)); else sessionStorage.removeItem(KEY);
  window.dispatchEvent(new CustomEvent("novacalc:ndd-self-test"));
}
