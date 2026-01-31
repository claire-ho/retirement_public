# Retirement Calculator Product Requirements Document (PRD)

## 1. Overview
The **Retirement Calculator** is a web-based simulation tool designed to help users plan their financial future, specifically focusing on the optimization of tax liabilities through strategic **Roth Conversions**. The application will mirror and enhance the logic found in the prototype spreadsheet, providing a user-friendly interface for inputting assumptions and analyzing year-by-year financial projections.

## 2. Goals & Objectives
- **Accurate Simulation:** Replicate the financial logic of the provided Google Sheet, including tax progressive brackets and investments growth.
- **Tax Optimization:** Highlight the impact of "Roth Conversions" on long-term net worth and total taxes paid.
- **Interactive Planning:** Allow users to tweak inputs (e.g., retirement age, conversion amounts) and instantly see the impact on their plan.
- **Visual Insights:** Provide clear charts and data tables to visualize the trajectory of assets and cash flow.

## 3. User Experience (UX)

### 3.1 Input Dashboard ("Assumptions")
The user will start by entering key assumptions. The UI should group these logically:

**Demographics**
- Current Age
- Retirement Age (Expense Start Age)
- Social Security Start Age

**Current Portfolio**
- Tax-Deferred Balance (Traditional IRA, 401k)
- Roth Balance (Roth IRA, 401k)

**Economic Assumptions**
- Annual Investment Return (%)
- Annual Inflation Rate (%)

**Income Sources**
- Pre-Retirement Taxable Income (Annual)
- Pension Income (at Retirement)
- Social Security Base Benefit

**Expenses**
- Base Living Expenses (Post-Retirement, present value)

**Strategy & Taxes**
- Annual Roth Conversion Amount ($)
- Social Security Taxable % (Default: 85%)
- Pre-Retirement Annual Contributions (IRA/Roth)

### 3.2 Output Dashboard
Real-time results updated as inputs change.

**Summary Metrics**
- **Final Net Worth:** Total assets at end of simulation (e.g., Age 95).
- **Total Taxes Paid:** Cumulative tax liability over the period.
- **Peak Tax Rate:** Highest effective tax rate hit during the years.

**Visualizations**
- **Asset Growth Chart:** Stacked Area chart showing Tax-Deferred, Roth, and Taxable balances over time.
- **Cash Flow Chart:** Bar chart showing Expenses covered by Income sources vs. Withdrawals.
- **Tax Burden:** Line chart showing annual tax payments.

**Detailed Table (Projected Cash Flow)**
A table view similar to the "Retirement_Plan" tab, showing for each Year/Age:
- Beginning Balances
- Growth/Returns
- Distributions (RMDs, Expense Withdrawals)
- Roth Conversions
- Taxable Income & Taxes
- Ending Balances

## 4. Functional Requirements

### 4.1 Calculation Engine
The core logic must simulate financial activity year-over-year.

**Key Logic Steps (Annual Loop):**
1.  **Inflation:** Adjust 'Base Living Expenses' and 'Social Security Benefit' by the *Inflation Rate*.
2.  **Growth:** Apply *Investment Return* to beginning balances.
3.  **Income Determination:**
    - If `Age < Retirement Age`: Use `Working Income`.
    - If `Age >= Retirement Age`: Use `Pension`.
    - If `Age >= SS Start Age`: Use `Social Security` (adjusted).
4.  **Expense Gap:** Calculate `Net Need = Expenses - Fixed Income`.
5.  **Withdrawals:**
    - Calculate **RMDs** (Required Minimum Distributions) if `Age >= RMD Start Age` (use standard IRS Uniform Lifetime Table).
    - If *Net Need* > 0, withdraw funds. Order of operations:
        1. RMDs (forced).
        2. Taxable Accounts (if any).
        3. Tax-Deferred Accounts (fills the gap).
        4. Roth Accounts (last resort).
6.  **Roth Conversion:**
    - Move specified `Roth Conversion Amount` from *Tax-Deferred* to *Roth*.
    - Stop conversion if Tax-Deferred balance is depleted.
7.  **Tax Calculation:**
    - `Gross Taxable Income` = (Working Income) + (Pension) + (Taxable SS portion) + (Tax-Deferred Withdrawals & RMDs) + (Roth Conversions).
    - `Tax Liability` = Apply 2026 Fed + CA Married Filing Jointly Tax Tables.
    - Subtract Tax Liability from avail cash or withdraw further to pay taxes.
8.  **End of Year Update:** Update all balances for the next iteration.

### 4.2 Tax Engine
- **Tables:** Must implement the 2026 Federal and California Tax Rate Schedules for "Married Filing Jointly" as seen in the "TT" tab.
    - Support progressive tax brackets.
    - Support standard deduction (if implied by logic).

## 5. Technical Recommendations
- **Frontend:** React with TypeScript for type safety on financial calculations.
- **Styling:** Tailwind CSS for a clean, modern "FinTech" aesthetic.
- **State Management:** React Context or simple State for handling the assumption set.
- **Performance:** Calculations should happen client-side (in-browser) for immediate responsiveness and privacy (financial data stays on device).
- **Charts:** Recharts or Chart.js for data visualization.

## 6. Future Scope (Non-MVP)
- Support for Single filers.
- Configurable tax brackets (future years).
- Monte Carlo simulations (variable returns).
- PDF Report Export.
