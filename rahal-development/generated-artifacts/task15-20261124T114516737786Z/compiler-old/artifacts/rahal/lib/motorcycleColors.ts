/** The original Add Motorcycle vocabulary. Values stored by new selections are locale-independent. */
export const MOTORCYCLE_COLORS = [
  { value: 'Black', key: 'catalog.color.black' },
  { value: 'White', key: 'catalog.color.white' },
  { value: 'Red', key: 'catalog.color.red' },
  { value: 'Blue', key: 'catalog.color.blue' },
  { value: 'Green', key: 'catalog.color.green' },
  { value: 'Silver', key: 'catalog.color.silver' },
  { value: 'Gray', key: 'catalog.color.gray' },
  { value: 'Yellow', key: 'catalog.color.yellow' },
  { value: 'Orange', key: 'catalog.color.orange' },
] as const;

export type MotorcycleColor = (typeof MOTORCYCLE_COLORS)[number]['value'];

/** Recognize common case variants for display, but never rewrite legacy data implicitly. */
export function knownMotorcycleColor(value: string | undefined | null): MotorcycleColor | null {
  const normalized = value?.trim().toLocaleLowerCase('en') ?? '';
  return MOTORCYCLE_COLORS.find((item) => item.value.toLocaleLowerCase('en') === normalized)?.value ?? null;
}

/** A choice can only submit an existing canonical value (or clear an optional color). */
export function selectableMotorcycleColor(value: string): boolean {
  return value === '' || MOTORCYCLE_COLORS.some((item) => item.value === value);
}