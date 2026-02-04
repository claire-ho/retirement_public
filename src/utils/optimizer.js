
import { runSimulation } from './calculations.js';

// Optimization Parameters
const AGE_RANGE = { min: 60, max: 72, step: 1 };
const AMOUNT_RANGE = { min: 0, max: 250000, step: 25000 };

/**
 * Runs a grid search optimization to find the best Roth conversion strategy.
 * Uses Coordinate Descent (optimizes S1, then S2, then S1 again).
 * 
 * @param {Object} currentInputs - { spouse1, spouse2, shared }
 * @param {Function} onProgress - Callback(percent, statusMessage)
 * @param {String} objective - 'netWorth' | 'minTax'
 * @returns {Object} - { bestSpouse1: {...}, bestSpouse2: {...}, maxNetWorth, gain, lowestTax, taxSaved }
 */
export async function findOptimalStrategy(currentInputs, onProgress, objective = 'netWorth') {
    let bestS1 = { ...currentInputs.spouse1 };
    let bestS2 = { ...currentInputs.spouse2 };

    // Baseline Calculation
    const baselineResults = runSimulation({
        spouse1: currentInputs.spouse1,
        spouse2: currentInputs.spouse2,
        shared: currentInputs.shared
    });
    const initialNetWorth = baselineResults[baselineResults.length - 1].totalNetWorth;
    // Sum totalTax from all years
    const initialTotalTax = baselineResults.reduce((sum, r) => sum + (r.totalTax || 0), 0);

    // Initialize Best Metrics
    // If objective is netWorth, we want to maximize it. Start low.
    // If objective is minTax, we want to minimize it. Start high.
    let bestMetricValue = objective === 'netWorth' ? -1 : Number.MAX_SAFE_INTEGER;

    // Also track the actual values for final return (so we don't lose the other metric)
    // We'll update these whenever we find a new 'bestMetricValue'
    let bestNetWorthFound = -1;
    let bestTotalTaxFound = -1;

    // Helper to evaluate a specific config
    const evaluate = (s1, s2) => {
        const res = runSimulation({ spouse1: s1, spouse2: s2, shared: currentInputs.shared });
        const netWorth = res[res.length - 1].totalNetWorth;
        const totalTax = res.reduce((sum, r) => sum + (r.totalTax || 0), 0);
        return { netWorth, totalTax };
    };

    const isBetter = (newVal, currentBest) => {
        return objective === 'netWorth' ? newVal > currentBest : newVal < currentBest;
    };

    // Initialize 'Best' with the baseline state so we at least return that if nothing improves
    if (objective === 'netWorth') {
        bestMetricValue = initialNetWorth;
        bestNetWorthFound = initialNetWorth;
        bestTotalTaxFound = initialTotalTax;
    } else {
        bestMetricValue = initialTotalTax;
        bestNetWorthFound = initialNetWorth;
        bestTotalTaxFound = initialTotalTax;
    }

    let stepsDone = 0;

    // PASS 1: Optimize Spouse 1
    for (let age = AGE_RANGE.min; age <= AGE_RANGE.max; age += AGE_RANGE.step) {
        for (let amt = AMOUNT_RANGE.min; amt <= AMOUNT_RANGE.max; amt += AMOUNT_RANGE.step) {
            const candidateS1 = { ...bestS1, rothConversionStartAge: age, rothConversionAmount: amt };
            const { netWorth, totalTax } = evaluate(candidateS1, bestS2);

            const metric = objective === 'netWorth' ? netWorth : totalTax;

            if (isBetter(metric, bestMetricValue)) {
                bestMetricValue = metric;
                bestS1 = candidateS1;
                bestNetWorthFound = netWorth;
                bestTotalTaxFound = totalTax;
            }
            stepsDone++;
            if (stepsDone % 20 === 0 && onProgress) await new Promise(r => setTimeout(r, 0));
        }
    }

    // PASS 2: Optimize Spouse 2
    for (let age = AGE_RANGE.min; age <= AGE_RANGE.max; age += AGE_RANGE.step) {
        for (let amt = AMOUNT_RANGE.min; amt <= AMOUNT_RANGE.max; amt += AMOUNT_RANGE.step) {
            const candidateS2 = { ...bestS2, rothConversionStartAge: age, rothConversionAmount: amt };
            const { netWorth, totalTax } = evaluate(bestS1, candidateS2);

            const metric = objective === 'netWorth' ? netWorth : totalTax;

            if (isBetter(metric, bestMetricValue)) {
                bestMetricValue = metric;
                bestS2 = candidateS2;
                bestNetWorthFound = netWorth;
                bestTotalTaxFound = totalTax;
            }
            stepsDone++;
            if (stepsDone % 20 === 0 && onProgress) await new Promise(r => setTimeout(r, 0));
        }
    }

    // PASS 3: Refine Spouse 1
    for (let age = AGE_RANGE.min; age <= AGE_RANGE.max; age += AGE_RANGE.step) {
        for (let amt = AMOUNT_RANGE.min; amt <= AMOUNT_RANGE.max; amt += AMOUNT_RANGE.step) {
            const candidateS1 = { ...bestS1, rothConversionStartAge: age, rothConversionAmount: amt };
            const { netWorth, totalTax } = evaluate(candidateS1, bestS2);

            const metric = objective === 'netWorth' ? netWorth : totalTax;

            if (isBetter(metric, bestMetricValue)) {
                bestMetricValue = metric;
                bestS1 = candidateS1;
                bestNetWorthFound = netWorth;
                bestTotalTaxFound = totalTax;
            }
            stepsDone++;
            if (stepsDone % 20 === 0 && onProgress) await new Promise(r => setTimeout(r, 0));
        }
    }

    return {
        bestSpouse1: bestS1,
        bestSpouse2: bestS2,
        maxNetWorth: bestNetWorthFound,
        gain: bestNetWorthFound - initialNetWorth,
        totalTax: bestTotalTaxFound,
        taxSaved: initialTotalTax - bestTotalTaxFound
    };
}
