
import { calculateTaxableSS_MFJ, calculateFederalTax, STANDARD_DEDUCTION_FED_2026 } from '../src/utils/taxEngine.js';

const SS_BENEFIT = 360000;
const OTHER_INCOME = 0;

console.log(`\n--- Test Case: High SS ($${SS_BENEFIT}) Only ---`);

// 1. Calculate Taxable SS
const taxableSS = calculateTaxableSS_MFJ(SS_BENEFIT, OTHER_INCOME);
console.log(`Taxable SS: $${taxableSS}`);
console.log(`% of Benefit: ${(taxableSS / SS_BENEFIT * 100).toFixed(2)}%`);

// 2. Calculate Tax
const grossTaxable = taxableSS + OTHER_INCOME;
const netTaxable = Math.max(0, grossTaxable - STANDARD_DEDUCTION_FED_2026);
const fedTax = calculateFederalTax(grossTaxable);

console.log(`Gross Taxable Income: $${grossTaxable}`);
console.log(`Net Taxable Income (after $${STANDARD_DEDUCTION_FED_2026}): $${netTaxable}`);
console.log(`Federal Tax: $${fedTax}`);

// Check against User Expectation (~55k-57k)
if (fedTax >= 55000 && fedTax <= 58000) {
    console.log("MATCHES User Expectation.");
} else {
    console.log("MISMATCH with User Expectation.");
}

// Debug Calculation
const provInc = OTHER_INCOME + 0.5 * SS_BENEFIT;
console.log(`\nDebug:`);
console.log(`Provisional Income: $${provInc}`);
console.log(`Formula Check: 0.85 * (${provInc} - 44000) + 6000 = ${0.85 * (provInc - 44000) + 6000}`);
