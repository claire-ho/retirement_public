# Retirement Strategy Planner

A sophisticated React-based application for modeling retirement cash flow, tax liabilities, and net worth projections for dual-filers (married couples).

## Features

### 1. Dual-Filer Simulation
- **Independent Inputs**: Configure Age, Retirement Age, Social Security Start Age, and Pre-Retirement Income for both spouses independently.
- **Combined Filing**: Automatically handles "Married Filing Jointly" tax calculations.

### 2. Comprehensive Tax Engine
- **Federal Taxes**: Uses progressive tax brackets (projected 2026 values).
- **California State Taxes**: Uses official **2025 Tax Brackets** (filed in 2026), including:
    - Standard Deduction ($11,412 for MFJ).
    - **Mental Health Services Tax**: 1% surcharge on taxable income exceeding $1,000,000.
- **Social Security Taxation**: customizable taxable percentage (default 85%).

### 3. Investment Strategies
- **Roth Conversions**: Strategize tax-deferred to Roth conversions by specifying annual amounts and start ages to optimize long-term tax liability.
- **Investment Sales**: Model annual sales from taxable brokerage accounts.
    - **Capital Gains**: Specify the estimated capital gain percentage for accurate tax modeling.
    - *Note: Currently, investment sale proceeds are treated as taxable events but are decoupled from cash flow (they do not offset RMDs/Expenses).*

### 4. Logic & Projections
- **RMDs**: Automatically calculates Required Minimum Distributions (RMDs) starting at age 73 using Uniform Lifetime Table factors.
- **Shortfall Analysis**: Automatically withdraws from Tax-Deferred and Roth accounts to meet living expenses if fixed income (SS + Pension) is insufficient.
- **Inflation**: Adjusts expenses and income for inflation annually.

### 5. Visualization
- **Interactive Charts**:
    - **Net Worth**: View total combined assets over time.
    - **Tax Liability**: Track annual federal and state tax obligations.
    - **RMDs**: Visualize forced distributions.
    - **Asset Breakdown**: Stacked area charts for Tax-Deferred vs. Roth balances.

## Getting Started

### Prerequisites
- Node.js (v16 or higher recommended)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/claire-ho/retirement.git
   ```
2. Navigate to the project directory:
   ```bash
   cd retirement
   ```
3. Install dependencies:
   ```bash
   npm install
   ```

### Running the App
Start the development server:
```bash
npm run dev
```
Open [http://localhost:3009](http://localhost:3009) (or the port shown in your terminal) to view the app.

## Tech Stack
- **Frontend**: React, Vite
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Icons**: Lucide React
