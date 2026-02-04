
// Tax Brackets for 2026 (Married Filing Jointly)
// Note: These are projected or example brackets based on typical inflation adjustments.
// In a real scenario, these would be exact to the IRS/FTB published tables.

export const FEDERAL_BRACKETS_2026 = [
    { limit: 23850, rate: 0.10 },
    { limit: 96950, rate: 0.12 },
    { limit: 206700, rate: 0.22 },
    { limit: 395350, rate: 0.24 },
    { limit: 501600, rate: 0.32 },
    { limit: 751600, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
];

export const CA_BRACKETS_2026 = [
    { limit: 22158, rate: 0.01 },
    { limit: 52528, rate: 0.02 },
    { limit: 82904, rate: 0.04 },
    { limit: 115084, rate: 0.06 },
    { limit: 145448, rate: 0.08 },
    { limit: 742958, rate: 0.093 },
    { limit: 891542, rate: 0.103 },
    { limit: 1485906, rate: 0.113 },
    { limit: Infinity, rate: 0.123 },
];

export const STANDARD_DEDUCTION_FED_2026 = 32200; // Updated projection per user (likely accounts for 2x >65 add-ons)
export const STANDARD_DEDUCTION_CA_2026 = 11412; // 2025 Tax Year (Filed 2026) MFJ

/**
 * Calculates tax liability based on taxable income and provided brackets.
 * Formula: Progressive tax calculation.
 * @param {number} taxableIncome 
 * @param {Array<{limit: number, rate: number}>} brackets 
 * @returns {number} Total tax
 */
function calculateProgressiveTax(taxableIncome, brackets) {
    let remainingIncome = taxableIncome;
    let previousLimit = 0;
    let totalTax = 0;

    for (const bracket of brackets) {
        if (remainingIncome <= 0) break;

        // Income > Previous Limit? Then tax the chunk.
        const taxChunk = Math.max(0, Math.min(taxableIncome, bracket.limit) - previousLimit);
        totalTax += taxChunk * bracket.rate;

        previousLimit = bracket.limit;
    }
    return totalTax;
}

export function calculateFederalTax(grossIncome) {
    const taxable = Math.max(0, grossIncome - STANDARD_DEDUCTION_FED_2026);
    return calculateProgressiveTax(taxable, FEDERAL_BRACKETS_2026);
}

export function calculateCaliforniaTax(grossIncome) {
    const taxable = Math.max(0, grossIncome - STANDARD_DEDUCTION_CA_2026);
    let totalTax = calculateProgressiveTax(taxable, CA_BRACKETS_2026);

    // 1% Mental Health Services Tax on Taxable Income > $1,000,000
    if (taxable > 1000000) {
        totalTax += (taxable - 1000000) * 0.01;
    }

    return totalTax;
}



export function calculateTotalTax(grossIncome) {
    return calculateFederalTax(grossIncome) + calculateCaliforniaTax(grossIncome);
}

/**
 * Determines the highest tax bracket rate reached (marginal rate).
 * @param {number} taxableIncome 
 * @param {Array<{limit: number, rate: number}>} brackets 
 * @returns {number} The marginal tax rate (e.g., 0.22 for 22%)
 */
export function getMarginalTaxRate(taxableIncome, brackets) {
    if (taxableIncome <= 0) return 0;

    // Find the last bracket where income exceeds the *previous* limit.
    // Actually, simpler: find the bracket that contains the taxableIncome.
    // Brackets are sorted by limit.

    for (const bracket of brackets) {
        if (taxableIncome <= bracket.limit) {
            return bracket.rate;
        }
    }
    // Should be caught by the last bracket having limit: Infinity, but just in case:
    return brackets[brackets.length - 1].rate;
}

export function getFederalMarginalRate(grossIncome) {
    const taxable = Math.max(0, grossIncome - STANDARD_DEDUCTION_FED_2026);
    return getMarginalTaxRate(taxable, FEDERAL_BRACKETS_2026);
}

export function getCaliforniaMarginalRate(grossIncome) {
    const taxable = Math.max(0, grossIncome - STANDARD_DEDUCTION_CA_2026);
    let rate = getMarginalTaxRate(taxable, CA_BRACKETS_2026);

    // 1% Mental Health Services Tax check (effectively bumps marginal rate by 1% if over 1M)
    if (taxable > 1000000) {
        rate += 0.01;
    }

    return rate;
}

/**
 * Calculates the federally taxable portion of Social Security benefits for MFJ.
 * Based on IRS Pub 915 Worksheet 1 (Provisional Income).
 * 
 * Formula:
 * 1. Provisional Income = Modified AGI (w/o SS) + TaxExemptInterest + 0.5 * SS
 * 2. Thresholds (MFJ):
 *    - Base Amount: $32,000
 *    - Adjusted Base: $44,000
 * 
 * Logic:
 * - If ProvInc <= 32k: 0% taxable
 * - If 32k < ProvInc <= 44k: Up to 50% taxable
 * - If ProvInc > 44k: Up to 85% taxable
 */
export function calculateTaxableSS_MFJ(totalSS, otherIncome) {
    const provisionalIncome = otherIncome + (0.5 * totalSS);

    // Case 1: Below Base Threshold
    if (provisionalIncome <= 32000) {
        return 0;
    }

    // Amount above $32,000 but subject to 50% rate
    // Note: The "Working" logic for MFJ is:
    // Taxable = Min(0.5 * SS, 0.5 * (ProvInc - 32000)) ... if ProvInc <= 44000
    // Taxable = Min(0.85 * SS, 0.85 * (ProvInc - 44000) + 6000) ... if ProvInc > 44000

    if (provisionalIncome <= 44000) {
        return Math.min(0.5 * totalSS, 0.5 * (provisionalIncome - 32000));
    } else {
        // Above 44,000
        // The 6000 is 50% of the (44000 - 32000) band.
        return Math.min(0.85 * totalSS, 0.85 * (provisionalIncome - 44000) + 6000);
    }
}
