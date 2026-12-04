/** Exact, bounded research arithmetic. No rounding, Number conversion or tolerance. */
export type Rational = { numerator: string; denominator: string };
const integer = /^(0|[1-9]\d{0,255})$/;
export function rational(numerator: bigint, denominator = 1n): Rational {
  if (numerator < 0n || denominator <= 0n ||
    numerator.toString().length > 256 || denominator.toString().length > 256) throw new Error("RATIONAL_BOUND");
  let a = numerator; let b = denominator;
  while (b) { const remainder = a % b; a = b; b = remainder; }
  return { numerator: (numerator / a).toString(), denominator: (denominator / a).toString() };
}
export function parseRational(value: Rational): Rational {
  if (!integer.test(value.numerator) || !integer.test(value.denominator)) throw new Error("INVALID_RATIONAL");
  const result = rational(BigInt(value.numerator), BigInt(value.denominator));
  if (result.numerator !== value.numerator || result.denominator !== value.denominator) throw new Error("NONCANONICAL_RATIONAL");
  return result;
}
export function add(a: Rational, b: Rational): Rational {
  return rational(BigInt(a.numerator) * BigInt(b.denominator) + BigInt(b.numerator) * BigInt(a.denominator),
    BigInt(a.denominator) * BigInt(b.denominator));
}
export function multiply(a: Rational, b: Rational): Rational {
  return rational(BigInt(a.numerator) * BigInt(b.numerator), BigInt(a.denominator) * BigInt(b.denominator));
}
export function divide(a: Rational, b: Rational): Rational {
  return rational(BigInt(a.numerator) * BigInt(b.denominator), BigInt(a.denominator) * BigInt(b.numerator));
}
export function minimum(a: Rational, b: Rational): Rational {
  return BigInt(a.numerator) * BigInt(b.denominator) <= BigInt(b.numerator) * BigInt(a.denominator) ? a : b;
}