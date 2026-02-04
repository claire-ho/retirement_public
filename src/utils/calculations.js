import { calculateTotalTax, getFederalMarginalRate, getCaliforniaMarginalRate, calculateFederalTax, calculateCaliforniaTax, calculateTaxableSS_MFJ, STANDARD_DEDUCTION_FED_2026, STANDARD_DEDUCTION_CA_2026 } from './taxEngine.js';

// RMD Uniform Lifetime Table (truncated/simplified example)
const RMD_TABLE = {
    72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0, 79: 21.1,
    80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16.0, 86: 15.2, 87: 14.4,
    88: 13.7, 89: 13.1, 90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1, 94: 9.5, 95: 8.9,
    96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4
};

// 2026 is the base year for Age inputs per Tax Engine constants
const CURRENT_YEAR_BASE = 2026;

/**
 * Calculates RMD Start Age based on Birth Year (SECURE Act 2.0).
 * Schedule:
 * - Born <= June 30, 1949: 70.5
 * - Born July 1, 1949 - 1950: 72
 * - Born 1951 - 1959: 73
 * - Born >= 1960: 75
 * 
 * Simplified for Annual Model (no dates):
 * - Born <= 1948: 70.5 (Use 71 for integer loop trigger?) -> Effectively already started for anyone currently > 78.
 * - Born 1949-1950: 72
 * - Born 1951-1959: 73
 * - Born >= 1960: 75
 */
export function getRMDStartAge(currentAge) {
    const birthYear = CURRENT_YEAR_BASE - currentAge;

    if (birthYear >= 1960) return 75;
    if (birthYear >= 1951) return 73;
    if (birthYear >= 1949) return 72;
    return 70.5; // Logic will handle float check if needed, or loops use >= int
}

export function getRMDDivisor(age) {
    return RMD_TABLE[age] || (age > 100 ? 6.0 : 0);
}

export function runSimulation(inputs) {
    const { spouse1, spouse2, shared } = inputs;
    const { annualReturn, inflationRate, baseLivingExpenses, ssTaxablePercent = 0.85, investmentSale = 0, capitalGainPercentage = 0, initialCash = 0 } = shared;

    const results = [];

    // We run until the *youngest* reaches 100 or simply for X years.
    const maxAgeS1 = 95;
    const duration = maxAgeS1 - spouse1.currentAge;

    // Initialize State
    let s1 = {
        age: spouse1.currentAge,
        traBal: spouse1.initialTaxDeferred,
        rothBal: spouse1.initialRoth
    };
    let s2 = {
        age: spouse2.currentAge,
        traBal: spouse2.initialTaxDeferred,
        rothBal: spouse2.initialRoth
    };

    // Initialize Cash Balance
    let currentCash = initialCash;

    // Loop
    for (let i = 0; i <= duration; i++) {
        // Current Ages
        const age1 = s1.age + i;
        const age2 = s2.age + i;
        const yearIndex = i;

        // 1. Inflation
        const compoundInflation = Math.pow(1 + inflationRate / 100, yearIndex);
        const annualExpenses = baseLivingExpenses * compoundInflation;

        // 2. Income Sources (Combined)
        // Spouse 1 Income
        let wage1 = 0, pension1 = 0, ss1 = 0;
        if (age1 < spouse1.retirementAge) wage1 = spouse1.preRetirementIncome * compoundInflation;
        else pension1 = spouse1.pensionIncome; // Fixed

        // SS logic change: anchored to ssStartAge (Nominal Input)
        if (age1 >= spouse1.ssStartAge) {
            const ssInflation = Math.pow(1 + inflationRate / 100, age1 - spouse1.ssStartAge);
            ss1 = spouse1.ssBaseBenefit * ssInflation;
        }

        // Spouse 2 Income
        let wage2 = 0, pension2 = 0, ss2 = 0;
        if (age2 < spouse2.retirementAge) wage2 = spouse2.preRetirementIncome * compoundInflation;
        else pension2 = spouse2.pensionIncome; // Fixed

        if (age2 >= spouse2.ssStartAge) {
            const ssInflation = Math.pow(1 + inflationRate / 100, age2 - spouse2.ssStartAge);
            ss2 = spouse2.ssBaseBenefit * ssInflation;
        }

        const totalFixedIncome = wage1 + pension1 + ss1 + wage2 + pension2 + ss2;

        // Investment Sale (Joint)
        const annualSale = investmentSale * compoundInflation;
        const annualCapitalGain = annualSale * (capitalGainPercentage / 100);

        // 3. RMDs (Separate)
        const rmdStartAge1 = getRMDStartAge(spouse1.currentAge);
        const rmdStartAge2 = getRMDStartAge(spouse2.currentAge);

        let rmd1 = 0, rmd2 = 0;
        if (age1 >= rmdStartAge1 && s1.traBal > 0) {
            const div = getRMDDivisor(Math.floor(age1)); // Ensure integer lookups
            if (div > 0) rmd1 = s1.traBal / div;
        }
        if (age2 >= rmdStartAge2 && s2.traBal > 0) {
            const div = getRMDDivisor(Math.floor(age2));
            if (div > 0) rmd2 = s2.traBal / div;
        }
        const totalRMD = rmd1 + rmd2;

        // 4. Conversions (Separate Strategy)
        // Check if balances allow
        // Conversion happens AFTER RMD is taken out of the balance conceptually.
        // Avail1 = s1.traBal - rmd1
        // Condition: Age >= rothConversionStartAge
        let conv1 = 0, conv2 = 0;

        // Spouse 1 Conversion
        if (age1 >= spouse1.rothConversionStartAge && s1.traBal - rmd1 > 0) {
            conv1 = Math.min(spouse1.rothConversionAmount, s1.traBal - rmd1);
        }

        // Spouse 2 Conversion
        if (age2 >= spouse2.rothConversionStartAge && s2.traBal - rmd2 > 0) {
            conv2 = Math.min(spouse2.rothConversionAmount, s2.traBal - rmd2);
        }

        // 5. Shortfall Calc (For Living Expenses)
        // Need = Expenses
        // Cash In = Fixed Income + RMDs (forced distribution)
        // Shortfall = Need - Cash In

        let livingShortfall = Math.max(0, annualExpenses - (totalFixedIncome + totalRMD));

        // **NEW LOGIC**: Use Liquid Cash (Annual Sale + Current Cash) to cover Living Shortfall FIRST
        // before touching Traditional IRA extra withdrawals.

        let liquidCash = currentCash + annualSale;

        if (livingShortfall > 0) {
            const usedCash = Math.min(livingShortfall, liquidCash);
            liquidCash -= usedCash;
            livingShortfall -= usedCash;
        }

        // 6. Withdrawals to cover REMAINING Living Expense Shortfall
        // Order: TaxDef1 -> TaxDef2 -> Roth1 -> Roth2

        let wTra1 = 0, wTra2 = 0, wRoth1 = 0, wRoth2 = 0;

        // Spouse 1 Tra
        if (livingShortfall > 0) {
            const avail = Math.max(0, s1.traBal - rmd1 - conv1);
            wTra1 = Math.min(livingShortfall, avail);
            livingShortfall -= wTra1;
        }
        // Spouse 2 Tra
        if (livingShortfall > 0) {
            const avail = Math.max(0, s2.traBal - rmd2 - conv2);
            wTra2 = Math.min(livingShortfall, avail);
            livingShortfall -= wTra2;
        }
        // Spouse 1 Roth
        if (livingShortfall > 0) {
            wRoth1 = Math.min(livingShortfall, s1.rothBal);
            livingShortfall -= wRoth1;
        }
        // Spouse 2 Roth
        if (livingShortfall > 0) {
            wRoth2 = Math.min(livingShortfall, s2.rothBal);
            livingShortfall -= wRoth2;
        }

        const totalTraDistributions = rmd1 + rmd2 + wTra1 + wTra2;

        // 7. Taxes
        // Calculate Total Other Income (MAGI components for SS Provisional Income)
        // Note: Includes Wages, Pension, RMDs, Withdrawals, Conversions, Capital Gains
        const totalOtherIncome = wage1 + pension1 + wage2 + pension2 + rmd1 + wTra1 + conv1 + rmd2 + wTra2 + conv2 + annualCapitalGain;
        const totalSS = ss1 + ss2;

        // Federal Taxable SS (Dynamic Provisional Income Test)
        const taxableSS_Fed_Total = calculateTaxableSS_MFJ(totalSS, totalOtherIncome);

        // Prorate for individual display (S1 vs S2) - Visual Only
        let taxableSS1_Fed = 0;
        let taxableSS2_Fed = 0;
        if (totalSS > 0) {
            taxableSS1_Fed = (ss1 / totalSS) * taxableSS_Fed_Total;
            taxableSS2_Fed = (ss2 / totalSS) * taxableSS_Fed_Total;
        }

        // Gross Taxable Incomes
        const grossTaxableIncome_Fed = totalOtherIncome + taxableSS_Fed_Total;
        const grossTaxableIncome_State = totalOtherIncome; // CA Exempts SS

        // Update individual taxable for charts (using Federal basis for consistency in general view)
        const s1Taxable = wage1 + pension1 + taxableSS1_Fed + (rmd1 + wTra1) + conv1;
        const s2Taxable = wage2 + pension2 + taxableSS2_Fed + (rmd2 + wTra2) + conv2;

        // Calculate Taxes
        const fedTax = calculateFederalTax(grossTaxableIncome_Fed);
        const stateTax = calculateCaliforniaTax(grossTaxableIncome_State);
        // Ensure total matches (though it should be sum)
        const totalTax = fedTax + stateTax;

        // 8. Tax Payment from Remaining Cash
        // We already used some 'liquidCash' for living expenses.
        // We also have 'totalTraDistributions' and 'wRoth' (living) which strictly covered the Living Shortfall (if cash ran out).
        // If they created a surplus (e.g. Fixed Income > Expenses), that surplus is NOT automatically in 'liquidCash'.
        // We need to capture that Living Surplus too.

        const incomeSurplusFromLiving = Math.max(0, (totalFixedIncome + totalRMD) - annualExpenses);

        // Total Available for Tax = LiquidCash (Remaining) + IncomeSurplus
        const availableForTax = liquidCash + incomeSurplusFromLiving;

        let payTaxRoth1 = 0, payTaxRoth2 = 0;
        let taxShortfall = Math.max(0, totalTax - availableForTax);

        if (availableForTax >= totalTax) {
            // Surplus -> Update Cash Balance
            // New Cash = (Available - Tax)
            currentCash = availableForTax - totalTax;
        } else {
            // Shortfall
            currentCash = 0; // All cash used

            // Cover remaining tax shortfall with Roth
            // (Standard Priority: Spouse 1 then Spouse 2)
            if (taxShortfall > 0) {
                payTaxRoth1 = Math.min(taxShortfall, s1.rothBal - wRoth1);
                taxShortfall -= payTaxRoth1;
            }
            if (taxShortfall > 0) {
                payTaxRoth2 = Math.min(taxShortfall, s2.rothBal - wRoth2);
                taxShortfall -= payTaxRoth2;
            }
        }

        // 9. Update Balances
        // S1
        let s1TraEnd = s1.traBal - rmd1 - conv1 - wTra1;
        let s1RothEnd = s1.rothBal + conv1 - wRoth1 - payTaxRoth1;
        // S2
        let s2TraEnd = s2.traBal - rmd2 - conv2 - wTra2;
        let s2RothEnd = s2.rothBal + conv2 - wRoth2 - payTaxRoth2;

        // Grow Balances
        s1TraEnd *= (1 + annualReturn / 100);
        s1RothEnd *= (1 + annualReturn / 100);
        s2TraEnd *= (1 + annualReturn / 100);
        s2RothEnd *= (1 + annualReturn / 100);

        // Store Results
        results.push({
            age: age1, // Display Age (Primary)
            age2: age2,
            yearIndex,
            totalNetWorth: (s1TraEnd + s1RothEnd + s2TraEnd + s2RothEnd + currentCash),
            totalTax,
            fedTax,
            stateTax,
            stateTax,
            rmd: totalRMD,
            rmd1, // New field for breakdown
            rmd2, // New field for breakdown
            taxableIncome: grossTaxableIncome_Fed,
            s1Taxable,
            s2Taxable,
            annualCapitalGain,
            totalIncomeRaw: totalFixedIncome + totalRMD + wTra1 + wTra2 + conv1 + conv2 + annualCapitalGain,
            taxPaidFromRoth: payTaxRoth1 + payTaxRoth2,
            taxPaidFromCash: totalTax - (payTaxRoth1 + payTaxRoth2),

            // Breakdowns for Charts & Tooltips
            standardDeductionFed: STANDARD_DEDUCTION_FED_2026,
            standardDeductionState: STANDARD_DEDUCTION_CA_2026,
            fedTaxableIncome: Math.max(0, grossTaxableIncome_Fed - STANDARD_DEDUCTION_FED_2026),
            stateTaxableIncome: Math.max(0, grossTaxableIncome_State - STANDARD_DEDUCTION_CA_2026),

            taxDeferredBalance: s1TraEnd + s2TraEnd,
            rothBalance: s1RothEnd + s2RothEnd,
            cashBalance: currentCash,
            fedMarginalRate: getFederalMarginalRate(grossTaxableIncome_Fed),
            stateMarginalRate: getCaliforniaMarginalRate(grossTaxableIncome_State),
            // Metadata for UI (e.g. Reference Lines)
            meta: {
                rmdStartAge1,
                rmdStartAge2
            }
        });

        // Next Loop State
        s1.traBal = Math.max(0, s1TraEnd);
        s1.rothBal = Math.max(0, s1RothEnd);
        s2.traBal = Math.max(0, s2TraEnd);
        s2.rothBal = Math.max(0, s2RothEnd);
    }
    return results;
}
