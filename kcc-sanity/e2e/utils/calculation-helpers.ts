/**
 * Calculation Helpers
 * Implements business logic formulas used in calculations
 * Central source of truth for price/discount/tax calculations
 */

const VOLUME_DISCOUNT_THRESHOLD = 50; // units
const VOLUME_DISCOUNT_RATE = 0.15; // 15%
const TAX_RATE = 0.15; // 15%
const CURRENCY_PRECISION = 2; // 2 decimal places for currency
const CALCULATION_TOLERANCE = 0.01; // ±$0.01 tolerance

/**
 * Round to specified decimal places
 * @param value Value to round
 * @param decimals Number of decimal places
 * @returns Rounded value
 */
export function roundToDecimals(value: number, decimals: number = CURRENCY_PRECISION): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Calculate volume discount amount
 * Returns 15% discount if quantity >= 50, else 0
 * @param subtotal Subtotal before discount
 * @param quantity Quantity ordered
 * @returns Discount amount
 */
export function calculateVolumeDiscount(subtotal: number, quantity: number): number {
  if (quantity >= VOLUME_DISCOUNT_THRESHOLD) {
    return roundToDecimals(subtotal * VOLUME_DISCOUNT_RATE);
  }
  return 0;
}

/**
 * Calculate tax on subtotal
 * Applies 15% tax rate
 * @param subtotal Subtotal after discount
 * @returns Tax amount
 */
export function calculateTax(subtotal: number): number {
  return roundToDecimals(subtotal * TAX_RATE);
}

/**
 * Calculate full price with discount and tax
 * Formula: (basePrice × quantity × (1 - discount)) × (1 + tax)
 * @param basePrice Base price per unit
 * @param quantity Quantity ordered
 * @returns Object with breakdown of calculation
 */
export function calculateFullPrice(
  basePrice: number,
  quantity: number
): {
  basePrice: number;
  quantity: number;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  discountedSubtotal: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
} {
  // Step 1: Calculate subtotal (basePrice × quantity)
  const subtotal = roundToDecimals(basePrice * quantity);

  // Step 2: Calculate volume discount
  const discountAmount = calculateVolumeDiscount(subtotal, quantity);
  const discountedSubtotal = roundToDecimals(subtotal - discountAmount);
  const discountPercent = quantity >= VOLUME_DISCOUNT_THRESHOLD ? VOLUME_DISCOUNT_RATE * 100 : 0;

  // Step 3: Calculate tax on discounted subtotal
  const taxAmount = calculateTax(discountedSubtotal);
  const total = roundToDecimals(discountedSubtotal + taxAmount);

  return {
    basePrice,
    quantity,
    subtotal,
    discountPercent,
    discountAmount,
    discountedSubtotal,
    taxPercent: TAX_RATE * 100,
    taxAmount,
    total,
  };
}

/**
 * Verify calculation result matches expected value within tolerance
 * @param actual Actual calculated value
 * @param expected Expected value
 * @param tolerance Tolerance margin (default ±$0.01)
 * @returns True if actual is within tolerance of expected
 */
export function isWithinTolerance(
  actual: number,
  expected: number,
  tolerance: number = CALCULATION_TOLERANCE
): boolean {
  const difference = Math.abs(actual - expected);
  return difference <= tolerance;
}

/**
 * Get tolerance error message if calculation is outside tolerance
 * @param actual Actual value
 * @param expected Expected value
 * @param tolerance Tolerance margin
 * @returns Error message or empty string if within tolerance
 */
export function getToleranceError(
  actual: number,
  expected: number,
  tolerance: number = CALCULATION_TOLERANCE
): string {
  if (!isWithinTolerance(actual, expected, tolerance)) {
    const difference = Math.abs(actual - expected);
    return `Calculation outside tolerance: expected $${expected.toFixed(2)}, got $${actual.toFixed(2)}, difference $${difference.toFixed(2)} (tolerance: ±$${tolerance.toFixed(2)})`;
  }
  return '';
}

/**
 * Validate precision (number of decimal places)
 * @param value Value to validate
 * @param expectedDecimals Expected number of decimal places
 * @returns True if value has expected precision
 */
export function validatePrecision(value: number, expectedDecimals: number = CURRENCY_PRECISION): boolean {
  const decimalPlaces = (value.toString().split('.')[1] || '').length;
  return decimalPlaces <= expectedDecimals;
}

/**
 * Get calculation error details for assertion messages
 * @param actual Actual calculated value
 * @param expected Expected value
 * @returns Error details object
 */
export function getCalculationError(actual: number, expected: number): {
  match: boolean;
  withinTolerance: boolean;
  error: string;
} {
  const match = actual === expected;
  const withinTolerance = isWithinTolerance(actual, expected);
  const error = getToleranceError(actual, expected);

  return {
    match,
    withinTolerance,
    error: error || 'No error - calculation valid',
  };
}
