export interface Rational {
  numerator: bigint;
  denominator: bigint;
}

export interface RationalOperation {
  value: Rational;
  steps: string[];
}

export function gcd(a: bigint, b: bigint): bigint {
  let left = a < 0n ? -a : a;
  let right = b < 0n ? -b : b;
  while (right !== 0n) {
    [left, right] = [right, left % right];
  }
  return left;
}

export function rational(numerator: bigint, denominator = 1n): Rational {
  if (denominator === 0n) throw new Error("Cannot divide by zero");
  const sign = denominator < 0n ? -1n : 1n;
  const divisor = gcd(numerator, denominator);
  return {
    numerator: (numerator / divisor) * sign,
    denominator: (denominator / divisor) * sign,
  };
}

export function fromDecimal(raw: string): Rational | null {
  const match = raw.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
  if (!match || (!match[2] && !match[3])) return null;

  const sign = match[1] === "-" ? -1n : 1n;
  const whole = match[2] || "0";
  const decimal = match[3] || "";
  const exponent = Number(match[4] || 0);
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 1000 || whole.length + decimal.length > 1000) return null;

  const digits = BigInt(`${whole}${decimal}` || "0") * sign;
  const scale = decimal.length - exponent;
  return scale >= 0
    ? rational(digits, 10n ** BigInt(scale))
    : rational(digits * 10n ** BigInt(-scale));
}

export function toNumber(value: Rational): number {
  return Number(value.numerator) / Number(value.denominator);
}

export function formatRational(value: Rational): string {
  return value.denominator === 1n
    ? String(value.numerator)
    : `${value.numerator}/${value.denominator}`;
}

const lcm = (a: bigint, b: bigint) => (a / gcd(a, b)) * b;

function simplifiedOperation(rawNumerator: bigint, rawDenominator: bigint, steps: string[]): RationalOperation {
  const divisor = gcd(rawNumerator, rawDenominator);
  const value = rational(rawNumerator, rawDenominator);
  if (divisor > 1n) {
    steps.push(`Simplify by GCD ${divisor}: ${rawNumerator}/${rawDenominator} = ${formatRational(value)}`);
  } else if (value.denominator !== 1n) {
    steps.push(`Already simplified (GCD 1): ${formatRational(value)}`);
  }
  return { value, steps };
}

export function add(a: Rational, b: Rational, subtract = false): RationalOperation {
  const denominator = lcm(a.denominator, b.denominator);
  const left = a.numerator * (denominator / a.denominator);
  const right = b.numerator * (denominator / b.denominator);
  const numerator = subtract ? left - right : left + right;
  const rawResult = `${numerator}/${denominator}`;
  const leftText = `${left}/${denominator}`;
  const rightText = `${right}/${denominator}`;
  const symbol = subtract ? "−" : "+";
  const steps = [`Common denominator ${denominator}: ${formatRational(a)} ${symbol} ${formatRational(b)} = ${leftText} ${symbol} ${rightText} = ${rawResult}`];
  return simplifiedOperation(numerator, denominator, steps);
}

export function multiply(a: Rational, b: Rational): RationalOperation {
  const numerator = a.numerator * b.numerator;
  const denominator = a.denominator * b.denominator;
  return simplifiedOperation(numerator, denominator, [
    `Multiply numerators and denominators: ${formatRational(a)} × ${formatRational(b)} = ${numerator}/${denominator}`,
  ]);
}

export function divide(a: Rational, b: Rational): RationalOperation {
  if (b.numerator === 0n) throw new Error("Cannot divide by zero");
  const numerator = a.numerator * b.denominator;
  const denominator = a.denominator * b.numerator;
  return simplifiedOperation(numerator, denominator, [
    `Invert and multiply: ${formatRational(a)} ÷ ${formatRational(b)} = ${numerator}/${denominator}`,
  ]);
}

export function remainder(a: Rational, b: Rational): RationalOperation {
  if (b.numerator === 0n) throw new Error("Cannot divide by zero");
  const quotient = toNumber(a) / toNumber(b);
  const wholeQuotient = BigInt(Math.trunc(quotient));
  const product = rational(wholeQuotient * b.numerator, b.denominator);
  return add(a, product, true);
}

export function power(a: Rational, b: Rational): Rational | null {
  if (b.denominator !== 1n || b.numerator > 1000n || b.numerator < -1000n) return null;
  const exponent = Number(b.numerator);
  if (exponent === 0) return rational(1n);
  if (a.numerator === 0n && exponent < 0) throw new Error("Cannot raise zero to a negative power");
  const magnitude = BigInt(Math.abs(exponent));
  const numerator = a.numerator ** magnitude;
  const denominator = a.denominator ** magnitude;
  return exponent < 0 ? rational(denominator, numerator) : rational(numerator, denominator);
}

export function factorial(value: Rational): Rational | null {
  if (value.denominator !== 1n || value.numerator < 0n || value.numerator > 170n) return null;
  let result = 1n;
  for (let n = 2n; n <= value.numerator; n++) result *= n;
  return rational(result);
}