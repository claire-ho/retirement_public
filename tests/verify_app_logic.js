
import { runSimulation } from '../src/utils/calculations.js';

// I'll reconstruct inputs manually since importing from App.jsx fails in Node (JSX).

const mockShared = {
    initialCash: 0,
    baseLivingExpenses: 50000,
    annualReturn: 5.0,
    inflationRate: 2.5,
    investmentSale: 0,
    capitalGainPercentage: 15,
    ssTaxablePercent: 0.85 // Still in inputs, but logic should ignore/override it now
};

const mockSpouse1 = {
    currentAge: 65,
    retirementAge: 65,
    ssStartAge: 65,
    initialTaxDeferred: 0,
    initialRoth: 2000000,
    preRetirementIncome: 0,
    pensionIncome: 0,
    ssBaseBenefit: 36000,
    rothConversionStartAge: 70,
    rothConversionAmount: 0
};

const mockSpouse2 = {
    currentAge: 65,
    retirementAge: 65,
    ssStartAge: 65,
    initialTaxDeferred: 0,
    initialRoth: 0,
    preRetirementIncome: 0,
    pensionIncome: 0,
    ssBaseBenefit: 0,
    rothConversionStartAge: 70,
    rothConversionAmount: 0
};

console.log("--- Verifying App Logic for Low Income Scenario ---");
try {
    const inputs = { shared: mockShared, spouse1: mockSpouse1, spouse2: mockSpouse2 };
    const results = runSimulation(inputs);
    const year0 = results[0];

    console.log(`Year 0 Age: ${year0.age}`);
    console.log(`Net Worth: $${year0.totalNetWorth}`);
    console.log(`Total Tax: $${year0.totalTax}`);
    console.log(`Fed Tax: $${year0.fedTax}`);
    console.log(`State Tax: $${year0.stateTax}`);

    console.log(`Fed Taxable Income: $${year0.fedTaxableIncome}`);
    console.log(`State Taxable Income: $${year0.stateTaxableIncome}`);

    // Assertions
    let passed = true;
    if (year0.fedTax > 0) {
        console.error("FAIL: Federal Tax should be 0");
        passed = false;
    }
    if (year0.stateTax > 0) {
        console.error("FAIL: State Tax should be 0 (CA exempts SS)");
        passed = false;
    }

    if (passed) {
        console.log("SUCCESS: Logic verified correctly.");
    } else {
        process.exit(1);
    }

} catch (e) {
    console.error("Error executing calculation:", e);
    process.exit(1);
}
