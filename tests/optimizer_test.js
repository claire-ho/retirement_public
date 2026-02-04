
import { findOptimalStrategy } from '../src/utils/optimizer.js';
import { runSimulation } from '../src/utils/calculations.js';

// Mock Inputs
const mockSpouse1 = {
    currentAge: 60,
    retirementAge: 65,
    ssStartAge: 70,
    ssBaseBenefit: 3000,
    preRetirementIncome: 0,
    pensionIncome: 0,
    initialTaxDeferred: 500000,
    initialRoth: 50000,
    rothConversionStartAge: 72,
    rothConversionAmount: 0
};

const mockSpouse2 = {
    currentAge: 58,
    retirementAge: 62,
    ssStartAge: 67,
    ssBaseBenefit: 2000,
    preRetirementIncome: 0,
    pensionIncome: 0,
    initialTaxDeferred: 400000,
    initialRoth: 40000,
    rothConversionStartAge: 72,
    rothConversionAmount: 0
};

const mockShared = {
    initialCash: 100000,
    baseLivingExpenses: 80000,
    annualReturn: 5.0,
    inflationRate: 2.5,
    investmentSale: 0,
    capitalGainPercentage: 0
};

console.log("Starting Optimization Test...");

// Run Baseline
const baselineRes = runSimulation({
    spouse1: mockSpouse1,
    spouse2: mockSpouse2,
    shared: mockShared
});
const baselineNW = baselineRes[baselineRes.length - 1].totalNetWorth;
console.log(`Baseline Net Worth: $${Math.round(baselineNW).toLocaleString()}`);

// Run Optimizer: Net Worth
console.log("\n--- OPTIMIZATION: MAX NET WORTH ---");
findOptimalStrategy({
    spouse1: mockSpouse1,
    spouse2: mockSpouse2,
    shared: mockShared
}, null, 'netWorth').then(resNW => {
    console.log(`NW Strategy: S1 Age ${resNW.bestSpouse1.rothConversionStartAge}, Amt ${resNW.bestSpouse1.rothConversionAmount}`);
    console.log(`Final NW: $${Math.round(resNW.maxNetWorth).toLocaleString()}`);
    console.log(`Total Tax: $${Math.round(resNW.totalTax).toLocaleString()}`);

    // Run Optimizer: Min Tax
    console.log("\n--- OPTIMIZATION: MIN TAX ---");
    findOptimalStrategy({
        spouse1: mockSpouse1,
        spouse2: mockSpouse2,
        shared: mockShared
    }, null, 'minTax').then(resTax => {
        console.log(`Tax Strategy: S1 Age ${resTax.bestSpouse1.rothConversionStartAge}, Amt ${resTax.bestSpouse1.rothConversionAmount}`);
        console.log(`Final NW: $${Math.round(resTax.maxNetWorth).toLocaleString()}`);
        console.log(`Total Tax: $${Math.round(resTax.totalTax).toLocaleString()}`);

        // Verification Logic
        // 1. MinTax should have equal or lower tax than NetWorth strategy
        // 2. NetWorth should have equal or higher NW than MinTax strategy
        if (resTax.totalTax <= resNW.totalTax) {
            console.log("\nPASS: MinTax strategy resulted in equal or lower tax than NetWorth strategy.");
        } else {
            console.error("\nFAIL: MinTax strategy did NOT minimize tax better than NetWorth.");
            console.log("MinTax Value:", resTax.totalTax);
            console.log("NetWorth Value:", resNW.totalTax);
            process.exit(1);
        }
    });
});
