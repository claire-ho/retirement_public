
import { calculateFederalTax, calculateCaliforniaTax, STANDARD_DEDUCTION_FED_2026, STANDARD_DEDUCTION_CA_2026 } from '../src/utils/taxEngine.js';

// Mock specific scenario
const scenario = {
    ssBenefit: 36000,
    otherIncome: 0,
    filingStatus: 'MFJ'
};

console.log("--- Test Case: Low Income SS Only ---");
console.log(`SS Benefit: $${scenario.ssBenefit}`);
console.log(`Other Income: $${scenario.otherIncome}`);

// --- CURRENT LOGIC SIMULATION (Fixed 85%) ---
const fixedFactor = 0.85;
const currentTaxableSS = scenario.ssBenefit * fixedFactor;
const currentFedTaxable = Math.max(0, currentTaxableSS + scenario.otherIncome - STANDARD_DEDUCTION_FED_2026);
const currentFedTax = calculateFederalTax(currentTaxableSS + scenario.otherIncome);

console.log(`\n[Current App Logic]`);
console.log(`Taxable SS (85% fixed): $${currentTaxableSS}`);
console.log(`Fed Taxable Income (after $${STANDARD_DEDUCTION_FED_2026} ded): $${currentFedTaxable}`);
console.log(`Fed Tax: $${currentFedTax}`);

// CA Tax (Current: Includes SS)
const currentCaTaxable = Math.max(0, currentTaxableSS + scenario.otherIncome - STANDARD_DEDUCTION_CA_2026);
const currentCaTax = calculateCaliforniaTax(currentTaxableSS + scenario.otherIncome);
console.log(`CA Taxable Income (after $${STANDARD_DEDUCTION_CA_2026} ded): $${currentCaTaxable}`);
console.log(`CA Tax: $${currentCaTax}`);


// --- NEW LOGIC VERIFICATION (Target) ---
// Combined Income = Other + 0.5 * SS
const combinedIncome = scenario.otherIncome + 0.5 * scenario.ssBenefit;
console.log(`\n[Real World Logic Target]`);
console.log(`Provisional Income: $${combinedIncome}`);
console.log(`Thresholds (MFJ): $32,000 / $44,000`);

let targetTaxableSS = 0;
// Simple check for this case
if (combinedIncome < 32000) {
    targetTaxableSS = 0;
}
console.log(`Expected Taxable SS: $${targetTaxableSS}`);

const targetFedTaxable = Math.max(0, targetTaxableSS + scenario.otherIncome - STANDARD_DEDUCTION_FED_2026);
const targetFedTax = calculateFederalTax(targetTaxableSS + scenario.otherIncome);
console.log(`Expected Fed Tax: $${targetFedTax}`);

// CA Tax (Target: Exclude SS)
const targetCaIncomeGross = scenario.otherIncome; // SS is 0% taxed
const targetCaTaxable = Math.max(0, targetCaIncomeGross - STANDARD_DEDUCTION_CA_2026);
const targetCaTax = calculateCaliforniaTax(targetCaIncomeGross);
console.log(`Expected CA Tax: $${targetCaTax}`);

if (currentCaTax > 0 && targetCaTax === 0) {
    console.log("\nCONCLUSION: Current logic overestimates State Tax.");
}
