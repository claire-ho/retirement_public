
import { getRMDStartAge } from '../src/utils/calculations.js';

// Base Year 2026

console.log("--- Verifying RMD Start Age Logic (SECURE Act 2.0) ---");

// Test Cases
const cases = [
    { age: 78, birthYear: 1948, expected: 70.5, desc: "Born <= June 1949 (approx)" },
    { age: 76, birthYear: 1950, expected: 72, desc: "Born 1950 (Age 76)" },
    { age: 74, birthYear: 1952, expected: 73, desc: "Born 1952" },
    { age: 66, birthYear: 1960, expected: 75, desc: "Born 1960" }
];

let allPassed = true;

cases.forEach(c => {
    // Note: getRMDStartAge takes 'currentAge' and assumes base year 2026 inside
    // So if I pass Age 78 (in 2026) -> Born 1948.
    const result = getRMDStartAge(c.age);
    if (result === c.expected) {
        console.log(`[PASS] Age ${c.age} (Born ~${c.birthYear}) -> Start: ${result}`);
    } else {
        console.error(`[FAIL] Age ${c.age} (Born ~${c.birthYear}) -> Start: ${result}, Expected: ${c.expected}`);
        allPassed = false;
    }
});

if (allPassed) {
    console.log("\nSuccess: RMD Logic verified.");
} else {
    process.exit(1);
}
