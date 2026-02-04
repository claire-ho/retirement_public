
import { runSimulation } from '../src/utils/calculations.js';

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

const results = runSimulation({
    spouse1: mockSpouse1,
    spouse2: mockSpouse2,
    shared: mockShared
});

console.log("Result Count:", results.length);
if (results.length > 0) {
    console.log("Year 1 Result:", JSON.stringify(results[0], null, 2));
    console.log("Final Result:", JSON.stringify(results[results.length - 1], null, 2));
}

// Check for NaNs
results.forEach((r, i) => {
    if (Number.isNaN(r.totalTax)) {
        console.error(`NaN found at Year ${i}`, r);
        process.exit(1);
    }
});
