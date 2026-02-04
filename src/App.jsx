import React, { useState, useEffect, useMemo } from 'react';
import { runSimulation } from './utils/calculations';
import { findOptimalStrategy } from './utils/optimizer';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, BarChart, Bar, ReferenceLine, Label } from 'recharts';
import { Settings, DollarSign, TrendingUp, Activity, Download, RotateCcw } from 'lucide-react';

const INITIAL_SHARED = {
    annualReturn: 5.0,
    inflationRate: 2.5,
    baseLivingExpenses: 120000,
    ssTaxablePercent: 0.85,
    investmentSale: 0,
    capitalGainPercentage: 0,
    initialCash: 0
};

const INITIAL_SPOUSE1 = {
    currentAge: 55,
    retirementAge: 65,
    ssStartAge: 66,
    initialTaxDeferred: 1000000,
    initialRoth: 0,
    preRetirementIncome: 0,
    pensionIncome: 0,
    ssBaseBenefit: 30000,
    rothConversionAmount: 100000,
    rothConversionStartAge: 65
};

const INITIAL_SPOUSE2 = {
    currentAge: 55,
    retirementAge: 60,
    ssStartAge: 65,
    initialTaxDeferred: 1000000,
    initialRoth: 0,
    preRetirementIncome: 0,
    pensionIncome: 0,
    ssBaseBenefit: 25000,
    rothConversionAmount: 50000,
    rothConversionStartAge: 65
};

function App() {
    // Shared Assumptions
    // Shared Assumptions
    const [shared, setShared] = useState(() => {
        const saved = localStorage.getItem('retire_shared');
        return saved ? JSON.parse(saved) : INITIAL_SHARED;
    });

    // Spouse 1
    const [spouse1, setSpouse1] = useState(() => {
        const saved = localStorage.getItem('retire_spouse1');
        return saved ? JSON.parse(saved) : INITIAL_SPOUSE1;
    });

    // Spouse 2
    const [spouse2, setSpouse2] = useState(() => {
        const saved = localStorage.getItem('retire_spouse2');
        return saved ? JSON.parse(saved) : INITIAL_SPOUSE2;
    });

    const [activeTab, setActiveTab] = useState('s1'); // 's1' | 's2' | 'shared'
    const [isOptimizerOpen, setIsOptimizerOpen] = useState(false);

    // Persist to LocalStorage
    useEffect(() => {
        localStorage.setItem('retire_shared', JSON.stringify(shared));
    }, [shared]);

    useEffect(() => {
        localStorage.setItem('retire_spouse1', JSON.stringify(spouse1));
    }, [spouse1]);

    useEffect(() => {
        localStorage.setItem('retire_spouse2', JSON.stringify(spouse2));
    }, [spouse2]);




    const handleSharedChange = (e) => {
        const { name, value } = e.target;
        setShared(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
    };

    const handleSpouse1Change = (e) => {
        const { name, value } = e.target;
        setSpouse1(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
    };

    const handleSpouse2Change = (e) => {
        const { name, value } = e.target;
        setSpouse2(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
    };

    // Run Calculations
    const results = useMemo(() => runSimulation({ spouse1, spouse2, shared }), [spouse1, spouse2, shared]);

    const handleReset = () => {
        if (confirm('Are you sure you want to reset all inputs to default values? This cannot be undone.')) {
            setShared(INITIAL_SHARED);
            setSpouse1(INITIAL_SPOUSE1);
            setSpouse2(INITIAL_SPOUSE2);
            localStorage.removeItem('retire_shared');
            localStorage.removeItem('retire_spouse1');
            localStorage.removeItem('retire_spouse2');
        }
    };

    const finalNetWorth = results.length > 0 ? results[results.length - 1].totalNetWorth : 0;
    const totalTaxesPaid = results.reduce((sum, r) => sum + r.totalTax, 0);
    const totalTaxableIncome = results.reduce((sum, r) => sum + r.taxableIncome, 0);
    const effectiveTaxRate = totalTaxableIncome > 0 ? ((totalTaxesPaid / totalTaxableIncome) * 100).toFixed(1) : "0.0";

    const handleOptimizeApply = (result) => {
        setSpouse1(result.bestSpouse1);
        setSpouse2(result.bestSpouse2);
        setIsOptimizerOpen(false); // Close modal
        setActiveTab('s1'); // Switch to inputs
    };

    return (
        <div className="min-h-screen p-8 max-w-7xl mx-auto space-y-8">
            {/* Header */}
            <header className="flex items-center justify-between pb-6 border-b border-slate-200">
                <div className="flex items-center space-x-3">
                    <div className="p-3 bg-blue-600 rounded-lg shadow-lg">
                        <TrendingUp className="w-8 h-8 text-white" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Retirement Strategy Planner</h1>
                        <p className="text-slate-500">Dual-Filer Optimization (Husband & Wife)</p>
                    </div>
                </div>
                <button
                    onClick={handleReset}
                    className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                    title="Reset all data to defaults"
                >
                    <RotateCcw size={18} />
                    <span className="font-medium">Reset Defaults</span>
                </button>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left Column: Inputs */}
                <div className="lg:col-span-4 space-y-6">

                    {/* Tabs */}
                    <div className="flex space-x-1 bg-slate-100 p-1 rounded-lg">
                        {['s1', 's2', 'shared'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${activeTab === tab ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                {tab === 's1' ? 'Husband' : tab === 's2' ? 'Wife' : 'Joint/Eco'}
                            </button>
                        ))}
                    </div>

                    {activeTab === 's1' && (
                        <SpouseInputSection
                            data={spouse1}
                            onChange={handleSpouse1Change}
                            title="Husband (Spouse 1)"
                            icon={<Activity className="w-5 h-5 text-blue-500" />}
                        />
                    )}

                    {activeTab === 's2' && (
                        <SpouseInputSection
                            data={spouse2}
                            onChange={handleSpouse2Change}
                            title="Wife (Spouse 2)"
                            icon={<Activity className="w-5 h-5 text-pink-500" />}
                        />
                    )}

                    {activeTab === 'shared' && (
                        <>
                            <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 animate-fade-in">
                                <h2 className="flex items-center text-lg font-semibold mb-4 text-slate-800">
                                    <Settings className="w-5 h-5 mr-2 text-slate-500" />
                                    Joint & Economic Assumptions
                                </h2>
                                <div className="space-y-4">
                                    <InputGroup label="Initial Cash on Hand ($)" name="initialCash" value={shared.initialCash} onChange={handleSharedChange} step={1000} />
                                    <InputGroup label="Base Living Expenses ($)" name="baseLivingExpenses" value={shared.baseLivingExpenses} onChange={handleSharedChange} step={1000} />
                                    <div className="grid grid-cols-2 gap-4">
                                        <InputGroup label="Return (%)" name="annualReturn" value={shared.annualReturn} onChange={handleSharedChange} step={0.1} />
                                        <InputGroup label="Inflation (%)" name="inflationRate" value={shared.inflationRate} onChange={handleSharedChange} step={0.1} />
                                    </div>
                                    <hr className="my-4 border-slate-100" />
                                    <div className="grid grid-cols-2 gap-4">
                                        <InputGroup label="Annual Invest. Sale ($)" name="investmentSale" value={shared.investmentSale} onChange={handleSharedChange} step={1000} description="Gross sale proceeds" />
                                        <InputGroup label="Est. Capital Gain (%)" name="capitalGainPercentage" value={shared.capitalGainPercentage} onChange={handleSharedChange} step={1} description="% of sale that is gain" />
                                    </div>
                                </div>
                                <div className="mt-6 pt-4 border-t border-slate-100">
                                    <button
                                        onClick={() => setIsOptimizerOpen(true)}
                                        className="w-full flex justify-center items-center gap-2 py-3 bg-indigo-50 text-indigo-700 font-semibold rounded-lg hover:bg-indigo-100 border border-indigo-200 transition-colors shadow-sm"
                                    >
                                        <TrendingUp size={18} />
                                        Launch Strategy Optimizer
                                    </button>
                                </div>
                            </section>

                            {/* Optimization Modal Component Rendered via Portal Logic */}
                            <OptimizationPanel
                                isOpen={isOptimizerOpen}
                                onClose={() => setIsOptimizerOpen(false)}
                                spouse1={spouse1}
                                spouse2={spouse2}
                                shared={shared}
                                onApply={handleOptimizeApply}
                            />
                        </>
                    )}

                    {/* Export Button */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 animate-fade-in">
                        <div className="flex flex-col gap-3">
                            <h2 className="flex items-center text-lg font-semibold text-slate-800">
                                <Download className="w-5 h-5 mr-2 text-slate-500" />
                                Export Data
                            </h2>
                            <p className="text-sm text-slate-500">Download the full {results.length}-year projection data for analysis.</p>
                            <button
                                onClick={() => {
                                    if (!results.length) return;

                                    const headers = [
                                        'Year', 'Age (Husband)', 'Age (Wife)',
                                        'Total Net Worth', 'Cash on Hand',
                                        'Tax Deferred Bal', 'Roth Bal',
                                        'Taxable Income', 'Total Tax',
                                        'Tax Paid (Cash)', 'Tax Paid (Roth)',
                                        'RMD Total', 'Capital Gains'
                                    ].join(',');

                                    const rows = results.map(r => [
                                        r.yearIndex,
                                        r.age,
                                        r.age2,
                                        Math.round(r.totalNetWorth),
                                        Math.round(r.cashBalance),
                                        Math.round(r.taxDeferredBalance),
                                        Math.round(r.rothBalance),
                                        Math.round(r.taxableIncome),
                                        Math.round(r.totalTax),
                                        Math.round(r.taxPaidFromCash),
                                        Math.round(r.taxPaidFromRoth),
                                        Math.round(r.rmd),
                                        Math.round(r.annualCapitalGain)
                                    ].join(','));

                                    const csvContent = [headers, ...rows].join('\n');

                                    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                                    const url = URL.createObjectURL(blob);
                                    const link = document.createElement('a');
                                    link.setAttribute('href', url);
                                    link.setAttribute('download', 'retirement_projections.csv');
                                    link.style.visibility = 'hidden';
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                }}
                                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-800 text-white font-medium rounded-lg hover:bg-slate-700 transition-colors shadow-sm"
                            >
                                <Download size={18} />
                                Download CSV Report
                            </button>
                        </div>
                    </div>

                </div>

                {/* Right Column: Visualization */}
                <div className="lg:col-span-8 space-y-6">

                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <SummaryCard title="Final Net Worth (Age 95)" value={`$${(finalNetWorth / 1000000).toFixed(2)}M`} color="text-emerald-600" />
                        <SummaryCard title="Total Tax Liability" value={`$${(totalTaxesPaid / 1000000).toFixed(2)}M`} color="text-red-500" />
                        <SummaryCard title="Effective Tax Rate" value={`${effectiveTaxRate}%`} sub="Joint Average" color="text-slate-600" />
                    </div>

                    {/* Charts */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-96">
                        <h3 className="text-lg font-semibold mb-4 text-slate-800">Asset Growth (Combined)</h3>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={results} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorRoth" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorTra" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="age" label={{ value: 'Husband Age', position: 'insideBottomRight', offset: -5 }} />
                                <YAxis tickFormatter={(val) => `$${val / 1000000}M`} />
                                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                <Tooltip formatter={(val) => `$${Math.round(val).toLocaleString()}`} labelFormatter={(age) => `Husband Age: ${age}`} />
                                <Legend />
                                <Area type="monotone" dataKey="cashBalance" stackId="1" stroke="#94a3b8" fill="#cbd5e1" name="Cash on Hand" />
                                <Area type="monotone" dataKey="taxDeferredBalance" stackId="1" stroke="#3b82f6" fill="url(#colorTra)" name="Combined Tax Deferred" />
                                <Area type="monotone" dataKey="rothBalance" stackId="1" stroke="#10b981" fill="url(#colorRoth)" name="Combined Roth" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Taxable Income Breakdown (Full Width) */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-96">
                        <h3 className="text-lg font-semibold mb-4 text-slate-800">Taxable Income Breakdown</h3>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={results}>
                                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                <XAxis dataKey="age" />
                                <YAxis tickFormatter={(val) => `$${val / 1000}k`} />
                                <Tooltip content={<CustomTaxTooltip />} />
                                <Legend />
                                <Bar dataKey="s1Taxable" stackId="a" fill="#3b82f6" name="Husband Taxable" radius={[0, 0, 0, 0]} />
                                <Bar dataKey="s2Taxable" stackId="a" fill="#ec4899" name="Wife Taxable" radius={[0, 0, 0, 0]} />
                                <Bar dataKey="annualCapitalGain" stackId="a" fill="#10b981" name="Capital Gains" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    {/* Tax Liability & RMDs */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-80">
                            <h3 className="text-lg font-semibold mb-4 text-slate-800">Annual Tax Liability</h3>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={results}>
                                    <XAxis dataKey="age" />
                                    <YAxis tickFormatter={(val) => `$${val / 1000}k`} />
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                    <Tooltip content={<CustomTaxLiabilityTooltip />} />
                                    <Legend />
                                    <Bar dataKey="taxPaidFromCash" stackId="t" fill="#ef4444" name="Tax (Cash Flow)" radius={[0, 0, 0, 0]} />
                                    <Bar dataKey="taxPaidFromRoth" stackId="t" fill="#9333ea" name="Tax (Roth Shortfall)" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>



                        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-80">
                            <h3 className="text-lg font-semibold mb-4 text-slate-800">Combined RMDs</h3>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={results}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                    <XAxis
                                        dataKey="age"
                                        height={50}
                                        tick={(props) => <CustomDualTick {...props} ageDiff={spouse2.currentAge - spouse1.currentAge} />}
                                        interval="preserveStartEnd"
                                        minTickGap={30}
                                    />
                                    <YAxis tickFormatter={(val) => `$${val / 1000}k`} />
                                    <Tooltip content={<CustomRMDTooltip ageDiff={spouse2.currentAge - spouse1.currentAge} />} />
                                    <Legend />
                                    <Bar dataKey="rmd1" stackId="r" fill="#f59e0b" name="Husband" radius={[0, 0, 0, 0]} />
                                    <Bar dataKey="rmd2" stackId="r" fill="#ec4899" name="Wife" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Total Net Worth */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-80">
                        <h3 className="text-lg font-semibold mb-4 text-slate-800">Total Net Worth</h3>
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={results}>
                                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                <XAxis dataKey="age" />
                                <YAxis tickFormatter={(val) => `$${val / 1000000}M`} />
                                <Tooltip formatter={(val) => `$${Math.round(val).toLocaleString()}`} />
                                <Legend />
                                <Line type="monotone" dataKey="totalNetWorth" stroke="#2563eb" strokeWidth={3} dot={false} name="Net Worth" />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>


                </div>
            </div>
        </div>
    );
}

function SpouseInputSection({ data, onChange, title, icon }) {
    return (
        <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 animate-fade-in">
            <h2 className="flex items-center text-lg font-semibold mb-4 text-slate-800">
                {icon}
                <span className="ml-2">{title}</span>
            </h2>
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <InputGroup label="Current Age" name="currentAge" value={data.currentAge} onChange={onChange} />
                    <InputGroup label="Retire Age" name="retirementAge" value={data.retirementAge} onChange={onChange} />
                </div>
                <InputGroup label="SS Start Age" name="ssStartAge" value={data.ssStartAge} onChange={onChange} />
                <hr className="my-4 border-slate-100" />
                <InputGroup label="Tax Deferred Bal ($)" name="initialTaxDeferred" value={data.initialTaxDeferred} onChange={onChange} step={1000} />
                <InputGroup label="Roth Balance ($)" name="initialRoth" value={data.initialRoth} onChange={onChange} step={1000} />
                <InputGroup label="Pre-Ret. Income ($)" name="preRetirementIncome" value={data.preRetirementIncome} onChange={onChange} step={1000} />
                <InputGroup label="Pension ($)" name="pensionIncome" value={data.pensionIncome} onChange={onChange} step={1000} />
                <InputGroup label="SS Benefit ($)" name="ssBaseBenefit" value={data.ssBaseBenefit} onChange={onChange} step={1000} />
                <hr className="my-4 border-slate-100" />
                <div className="grid grid-cols-[1fr_2fr] gap-4">
                    <InputGroup
                        label="Start Age"
                        name="rothConversionStartAge"
                        value={data.rothConversionStartAge}
                        onChange={onChange}
                        description="Min 60"
                        step={1}
                    />
                    <InputGroup
                        label="Annual Roth Conversion ($)"
                        name="rothConversionAmount"
                        value={data.rothConversionAmount}
                        onChange={onChange}
                        step={1000}
                        description="Amount to convert"
                    />
                </div>
            </div>
        </section>
    );
}

function InputGroup({ label, name, value, onChange, step = 1, description }) {
    return (
        <div className="flex flex-col">
            <label className="text-sm font-medium text-slate-600 mb-1">{label}</label>
            <input
                type="number"
                name={name}
                value={value}
                onChange={onChange}
                step={step}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-slate-800"
            />
            {description && <span className="text-xs text-slate-400 mt-1">{description}</span>}
        </div>
    );
}

function SummaryCard({ title, value, sub, color }) {
    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <h4 className="text-sm font-medium text-slate-500 uppercase tracking-wide">{title}</h4>
            <div className={`text-3xl font-bold mt-2 ${color}`}>{value}</div>
            {sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}
        </div>
    );
}



function CustomTaxLiabilityTooltip({ active, payload, label }) {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="bg-white p-3 border border-slate-200 shadow-lg rounded-lg opacity-95">
                <p className="font-semibold text-slate-700 mb-2">Age: {label}</p>
                <div className="space-y-1 text-xs">
                    <div className="flex justify-between gap-4 text-slate-500">
                        <span>Total Income:</span>
                        <span>${Math.round(data.totalIncomeRaw).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between gap-4 mb-2 pb-2 border-b border-slate-100 text-slate-500">
                        <span>Taxable:</span>
                        <span>${Math.round(data.taxableIncome).toLocaleString()}</span>
                    </div>

                    <div className="flex justify-between gap-4 mb-1 border-b border-slate-100 pb-1">
                        <span className="text-slate-700 font-bold">Total Tax:</span>
                        <span className="font-bold text-slate-900">${Math.round(data.totalTax).toLocaleString()}</span>
                    </div>
                    {/* Source Breakdown: Color Coded */}
                    <div className="flex justify-end gap-3 text-xs mb-2">
                        <span className="font-medium" style={{ color: '#ef4444' }}>${Math.round(data.taxPaidFromCash).toLocaleString()}</span>
                        <span className="text-slate-300">|</span>
                        <span className="font-medium" style={{ color: '#9333ea' }}>${Math.round(data.taxPaidFromRoth).toLocaleString()}</span>
                    </div>

                    <div className="flex justify-between gap-4 text-xs text-slate-400 border-t border-slate-100 pt-1">
                        <span>Fed: ${Math.round(data.fedTax).toLocaleString()}</span>
                        <span>State: ${Math.round(data.stateTax).toLocaleString()}</span>
                    </div>
                </div>
            </div>
        );
    }
    return null;
}

function CustomTaxTooltip({ active, payload, label }) {
    if (active && payload && payload.length) {
        // payload[0].payload contains the full data object for this index
        const data = payload[0].payload;
        return (
            <div className="bg-white p-3 border border-slate-200 shadow-lg rounded-lg opacity-95">
                <p className="font-semibold text-slate-700 mb-2">Age: {label}</p>
                {payload.map((entry, index) => (
                    <div key={index} className="text-sm" style={{ color: entry.color }}>
                        {entry.name}: ${Math.round(entry.value).toLocaleString()}
                    </div>
                ))}
                <div className="mt-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
                    <div className="flex justify-between gap-4">
                        <span>Total Gross Income:</span>
                        <span>${Math.round(data.taxableIncome).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between gap-4 text-slate-400">
                        <span>Std Deduction (Fed):</span>
                        <span>-${Math.round(data.standardDeductionFed).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between gap-4 font-medium text-slate-700 mb-1 border-t border-slate-100 mt-1 pt-1">
                        <span>Net Fed Taxable:</span>
                        <span>${Math.round(data.fedTaxableIncome).toLocaleString()}</span>
                    </div>

                    <div className="mt-2">Top Fed Bracket: {(data.fedMarginalRate * 100).toFixed(1)}%</div>
                    <div>Top State Bracket: {(data.stateMarginalRate * 100).toFixed(1)}%</div>
                </div>
            </div>
        );
    }
    return null;
}

const CustomRMDTooltip = ({ active, payload, label, ageDiff }) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        const total = data.rmd1 + data.rmd2;
        return (
            <div className="bg-white p-3 border border-slate-200 shadow-lg rounded-lg opacity-95">
                <p className="font-semibold text-slate-700 mb-2">
                    <span className="text-blue-600">H: {label}</span> <span className="text-slate-400">/</span> <span className="text-pink-500">W: {label + ageDiff}</span>
                </p>
                <div className="space-y-1 text-sm">
                    <div className="flex justify-between gap-4 font-bold text-amber-600 border-b border-amber-100 pb-1 mb-1">
                        <span>Total RMD:</span>
                        <span>${Math.round(total).toLocaleString()}</span>
                    </div>
                    {payload.map((entry, index) => (
                        <div key={index} className="flex justify-between gap-4" style={{ color: entry.color }}>
                            <span>{entry.name}:</span>
                            <span>${Math.round(entry.value).toLocaleString()}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    }
    return null;
};

const CustomDualTick = ({ x, y, payload, ageDiff }) => {
    const age1 = payload.value;
    const age2 = age1 + ageDiff;

    return (
        <g transform={`translate(${x},${y})`}>
            <text x={0} y={0} dy={16} textAnchor="middle" fontSize={10} fontFamily="sans-serif">
                <tspan fill="#3b82f6" fontWeight="500">{age1}</tspan>
                <tspan fill="#94a3b8" dx={2} dy={0}>/</tspan>
                <tspan fill="#ec4899" fontWeight="500" dx={2}>{age2}</tspan>
            </text>
        </g>
    );
};

const OptimizationPanel = ({ isOpen, onClose, spouse1, spouse2, shared, onApply }) => {
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [objective, setObjective] = useState('netWorth');

    // Reset when opened
    useEffect(() => {
        if (isOpen) {
            setResult(null);
            setLoading(false);
            setObjective('netWorth');
        }
    }, [isOpen]);

    const handleOptimize = async () => {
        setLoading(true);
        setResult(null);
        setTimeout(async () => {
            // Pass objective to optimizer
            const res = await findOptimalStrategy({ spouse1, spouse2, shared }, null, objective);
            setResult(res);
            setLoading(false);
        }, 100);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
                {/* Header */}
                <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-6 border-b border-indigo-100 flex justify-between items-center">
                    <div>
                        <h2 className="flex items-center text-xl font-bold text-indigo-900">
                            <TrendingUp className="w-6 h-6 mr-2 text-indigo-600" />
                            Strategy Optimizer
                        </h2>
                        <p className="text-sm text-indigo-600 mt-1">AI-driven Roth conversion analysis</p>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                <div className="p-6">
                    {/* Controls */}
                    {!loading && !result && (
                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-3">Optimization Goal</label>
                                <div className="grid grid-cols-2 gap-3 p-1 bg-slate-100 rounded-xl">
                                    <button
                                        onClick={() => setObjective('netWorth')}
                                        className={`px-4 py-3 text-sm font-semibold rounded-lg transition-all ${objective === 'netWorth' ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-700'}`}
                                    >
                                        Maximize Net Worth
                                    </button>
                                    <button
                                        onClick={() => setObjective('minTax')}
                                        className={`px-4 py-3 text-sm font-semibold rounded-lg transition-all ${objective === 'minTax' ? 'bg-white text-emerald-600 shadow-sm ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-700'}`}
                                    >
                                        Minimize Lifetime Tax
                                    </button>
                                </div>
                                <p className="text-xs text-slate-500 mt-2 ml-1">
                                    {objective === 'netWorth'
                                        ? "Finds the strategy that results in the highest possible portfolio value at age 95."
                                        : "Finds the strategy that results in the lowest total tax paid over your lifetime."}
                                </p>
                            </div>

                            <button
                                onClick={handleOptimize}
                                className="w-full flex justify-center items-center gap-2 py-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                            >
                                <Activity className="w-5 h-5" />
                                Run Optimization Analysis
                            </button>
                        </div>
                    )}

                    {loading && (
                        <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                            <div className="relative">
                                <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <Activity className="w-6 h-6 text-indigo-600 animate-pulse" />
                                </div>
                            </div>
                            <p className="text-indigo-900 font-medium">Running 500+ Simulations...</p>
                            <p className="text-sm text-slate-500">Checking every age and amount combination</p>
                        </div>
                    )}

                    {result && (
                        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                            {/* Key Metrics */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className={`p-4 rounded-xl border ${objective === 'minTax' ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-100'}`}>
                                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Tax Saved</div>
                                    <div className="text-2xl font-bold text-emerald-600 flex items-baseline gap-1">
                                        {result.taxSaved > 0 ? '+' : ''}${Math.round(result.taxSaved / 1000).toLocaleString()}k
                                    </div>
                                </div>
                                <div className={`p-4 rounded-xl border ${objective === 'netWorth' ? 'bg-blue-50 border-blue-100' : 'bg-slate-50 border-slate-100'}`}>
                                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Net Worth Gain</div>
                                    <div className="text-2xl font-bold text-blue-600 flex items-baseline gap-1">
                                        {result.gain > 0 ? '+' : ''}${Math.round(result.gain / 1000).toLocaleString()}k
                                    </div>
                                </div>
                            </div>

                            {/* Strategy Card */}
                            <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
                                <h4 className="text-sm font-semibold text-slate-800 mb-4 flex items-center">
                                    <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2"></span>
                                    Recommended Strategy
                                </h4>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-slate-600">Husband (Start Age / Amt)</span>
                                        <div className="font-mono font-medium text-slate-900 bg-white px-2 py-1 rounded border border-slate-200 shadow-sm">
                                            {result.bestSpouse1.rothConversionStartAge} yrs / ${Math.round(result.bestSpouse1.rothConversionAmount / 1000)}k
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-slate-600">Wife (Start Age / Amt)</span>
                                        <div className="font-mono font-medium text-slate-900 bg-white px-2 py-1 rounded border border-slate-200 shadow-sm">
                                            {result.bestSpouse2.rothConversionStartAge} yrs / ${Math.round(result.bestSpouse2.rothConversionAmount / 1000)}k
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={onClose}
                                    className="flex-1 py-3 px-4 bg-white border border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 hover:text-slate-900 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => onApply(result)}
                                    className="flex-1 py-3 px-4 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                                >
                                    Apply Strategy
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default App;
