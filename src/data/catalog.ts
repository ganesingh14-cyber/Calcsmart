export type CategoryId =
  | 'tax'
  | 'loans'
  | 'investments'
  | 'property'
  | 'daily'
  | 'education';

export type NavGroupId = 'tax' | 'loans' | 'investments' | 'property-daily' | 'more';

export interface ToolFaq {
  q: string;
  a: string;
}

export interface ToolDefinition {
  id: string;
  slug: string; // evergreen trailing-slash path
  title: string;
  shortTitle: string;
  category: CategoryId;
  navGroup: NavGroupId;
  description: string;
  ruleVersion: string;
  keywords: string[];
  popular?: boolean;
  spotlight?: boolean;
  iconKey: string;
  formulaTitle: string;
  formulaExpression: string;
  formulaExplanation: string;
  faqs: ToolFaq[];
  related: string[]; // tool slugs
  presetVariant?: string;
  hideInCategoryPreview?: boolean;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  description: string;
  href: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'tax', label: 'Tax & Salary', description: 'FY 2026–27 slabs, take-home pay, HRA & gains', href: '/tax/income-tax-calculator/' },
  { id: 'loans', label: 'Loans & Banking', description: 'EMI schedules, prepayments, FD & RD returns', href: '/loans/home-loan-emi-calculator/' },
  { id: 'investments', label: 'Investments & Govt.', description: 'SIP, SWP, PPF, NPS, SSY & brokerage charges', href: '/investments/sip-calculator/' },
  { id: 'property', label: 'Property & Land', description: 'State-wise stamp duty & regional land units', href: '/property/stamp-duty-calculator/' },
  { id: 'daily', label: 'Daily Utilities', description: 'Gold GST bills, electricity slabs & EV savings', href: '/daily/gold-jewellery-price-calculator/' },
  { id: 'education', label: 'Education & General', description: 'CGPA conversion, attendance, age & scientific', href: '/education/cgpa-to-percentage-calculator/' },
];

export const NAV_GROUPS: { id: NavGroupId; label: string; slugs: string[] }[] = [
  {
    id: 'tax',
    label: 'Tax & Salary',
    slugs: [
      '/tax/income-tax-calculator/',
      '/tax/ctc-to-in-hand-salary-calculator/',
      '/tax/hra-exemption-calculator/',
      '/tax/rent-receipt-generator/',
      '/tax/capital-gains-tax-calculator/',
    ],
  },
  {
    id: 'loans',
    label: 'Loans & Banking',
    slugs: [
      '/loans/home-loan-emi-calculator/',
      '/loans/car-loan-emi-calculator/',
      '/loans/personal-loan-emi-calculator/',
      '/loans/home-loan-prepayment-calculator/',
      '/loans/fd-calculator/',
      '/loans/rd-calculator/',
    ],
  },
  {
    id: 'investments',
    label: 'Investments',
    slugs: [
      '/investments/sip-calculator/',
      '/investments/step-up-sip-calculator/',
      '/investments/swp-calculator/',
      '/investments/ppf-calculator/',
      '/investments/nps-calculator/',
      '/investments/sukanya-samriddhi-calculator/',
      '/investments/stock-brokerage-calculator/',
    ],
  },
  {
    id: 'property-daily',
    label: 'Property & Daily',
    slugs: [
      '/daily/gold-jewellery-price-calculator/',
      '/property/stamp-duty-calculator/',
      '/property/land-area-converter/',
      '/daily/electricity-bill-calculator/',
      '/daily/ev-vs-petrol-cost-calculator/',
      '/daily/gst-calculator/',
    ],
  },
  {
    id: 'more',
    label: 'More Tools',
    slugs: [
      '/education/cgpa-to-percentage-calculator/',
      '/education/attendance-calculator/',
      '/daily/scientific-calculator/',
      '/more/age-date-difference-calculator/',
      '/more/wedding-budget-planner/',
      '/history/',
    ],
  },
];

export const TOOLS: ToolDefinition[] = [
  // TAX & SALARY
  {
    id: 'income-tax',
    slug: '/tax/income-tax-calculator/',
    title: 'Income Tax Calculator',
    shortTitle: 'Income Tax',
    category: 'tax',
    navGroup: 'tax',
    description: 'Compare Old vs. New regime tax liability for FY 2026–27 with rebate and cess.',
    ruleVersion: 'FY 2026–27 (AY 2027–28) · Budget slabs',
    keywords: ['income tax', 'fy 26-27', 'new regime', 'old regime', '87a', 'slab', 'itr', 'tax'],
    popular: true,
    iconKey: 'landmark',
    formulaTitle: 'Income Tax Formula (India)',
    formulaExpression: 'Total Tax = (Slab Tax − Sec 87A Rebate − Marginal Relief + Surcharge) × 1.04 Cess',
    formulaExplanation:
      'Subtract eligible deductions (₹75,000 standard deduction in New Regime, or ₹50,000 + 80C/80D/HRA in Old Regime) from gross income to get Taxable Income, apply progressive slabs, then add 4% Health & Education Cess.',
    faqs: [
      {
        q: 'What is the tax-free income limit under the New Regime for FY 2026–27?',
        a: 'Salaried taxpayers with gross income up to ₹12.75 Lakh pay zero income tax after combining the ₹75,000 standard deduction and Section 87A rebate up to ₹12 Lakh taxable income.',
      },
      {
        q: 'Which regime is better: Old or New?',
        a: 'The New Regime generally wins unless your total deductions under 80C, 80D, HRA, and Home Loan interest exceed roughly ₹3.75L–₹4.5L depending on your income bracket.',
      },
      {
        q: 'Is the 4% Health and Education Cess applied in both regimes?',
        a: 'Yes, 4% cess is added on top of income tax plus applicable surcharge under both the Old and New tax regimes.',
      },
    ],
    related: [
      '/tax/ctc-to-in-hand-salary-calculator/',
      '/tax/hra-exemption-calculator/',
      '/tax/capital-gains-tax-calculator/',
      '/investments/ppf-calculator/',
    ],
  },
  {
    id: 'ctc-in-hand',
    slug: '/tax/ctc-to-in-hand-salary-calculator/',
    title: 'CTC to In-Hand Salary Calculator',
    shortTitle: 'CTC to In-Hand',
    category: 'tax',
    navGroup: 'tax',
    description: 'Break down annual CTC into monthly take-home pay after EPF, PT, and income tax.',
    ruleVersion: 'FY 2026–27 · Monthly TDS & EPF deduction rules',
    keywords: ['ctc', 'in hand', 'take home', 'salary', 'epf', 'pf', 'tds', 'professional tax'],
    popular: true,
    iconKey: 'wallet',
    formulaTitle: 'Monthly Take-Home Formula',
    formulaExpression: 'In-Hand = (CTC − Employer PF − Gratuity) / 12 − Employee PF − Prof. Tax − Monthly TDS',
    formulaExplanation:
      'Employer contributions (EPF and gratuity) form part of CTC but are not paid in monthly cash. Subtract employee EPF, state professional tax, and estimated monthly income tax TDS to find your real bank credit.',
    faqs: [
      {
        q: 'Why is my in-hand salary lower than CTC ÷ 12?',
        a: 'Annual CTC includes employer EPF, gratuity, insurance, and variable bonus. Monthly bank credit also deducts employee EPF (12% of Basic), professional tax, and TDS.',
      },
      {
        q: 'Is employer EPF contribution taxable under the New Regime?',
        a: 'Employer EPF contribution up to 12% of Basic salary is exempt from tax (subject to the combined ₹7.5 Lakh annual cap across PF, NPS, and superannuation).',
      },
    ],
    related: [
      '/tax/income-tax-calculator/',
      '/tax/hra-exemption-calculator/',
      '/investments/sip-calculator/',
      '/loans/home-loan-emi-calculator/',
    ],
  },
  {
    id: 'hra',
    slug: '/tax/hra-exemption-calculator/',
    title: 'HRA Exemption Calculator',
    shortTitle: 'HRA Exemption',
    category: 'tax',
    navGroup: 'tax',
    description: 'Compute Section 10(13A) exempt and taxable House Rent Allowance instantly.',
    ruleVersion: 'Old Regime · Income Tax Sec 10(13A)',
    keywords: ['hra', 'rent', 'exemption', 'metro', 'salary', '10(13a)'],
    iconKey: 'home',
    formulaTitle: 'Section 10(13A) Minimum Rule',
    formulaExpression: 'Exempt HRA = min(Actual HRA, Rent Paid − 10% of Basic+DA, 50%/40% of Basic+DA)',
    formulaExplanation:
      'The tax-free portion of HRA is the lowest of three figures: actual HRA received, rent paid minus 10% of Basic+DA, and 50% of Basic+DA for metro cities (Delhi, Mumbai, Kolkata, Chennai) or 40% for non-metros.',
    faqs: [
      {
        q: 'Can I claim HRA under the New Tax Regime?',
        a: 'No, HRA exemption under Section 10(13A) is available only when opting for the Old Tax Regime.',
      },
      {
        q: 'When is landlord PAN mandatory?',
        a: 'If annual rent paid exceeds ₹1,00,000 (₹8,333/month), you must furnish your landlord’s PAN to claim full HRA exemption.',
      },
    ],
    related: [
      '/tax/rent-receipt-generator/',
      '/tax/income-tax-calculator/',
      '/tax/ctc-to-in-hand-salary-calculator/',
      '/loans/home-loan-emi-calculator/',
    ],
  },
  {
    id: 'rent-receipt',
    slug: '/tax/rent-receipt-generator/',
    title: 'Rent Receipt Generator',
    shortTitle: 'Rent Receipt',
    category: 'tax',
    navGroup: 'tax',
    description: 'Create clean, printable monthly or quarterly rent receipts for HRA tax proof.',
    ruleVersion: 'Print-ready PDF · Revenue stamp note included',
    keywords: ['rent receipt', 'hra proof', 'landlord', 'pdf', 'printable'],
    iconKey: 'file-text',
    formulaTitle: 'HRA Documentation Requirement',
    formulaExpression: 'Annual Rent > ₹1,00,000 → Landlord PAN Required | Cash > ₹5,000 → ₹1 Revenue Stamp',
    formulaExplanation:
      'Employers require signed rent receipts containing tenant name, landlord name, property address, rental period, amount paid, and payment mode to verify Section 10(13A) claims.',
    faqs: [
      {
        q: 'Is a revenue stamp needed on online rent transfers?',
        a: 'A ₹1 revenue stamp is required only for cash rent payments exceeding ₹5,000 per receipt; UPI, NEFT, or cheque transfers generally do not need one.',
      },
      {
        q: 'Can I save these receipts as PDF?',
        a: 'Yes, click Download PDF / Print to export crisp print-ready receipts straight from your browser—zero data leaves your device.',
      },
    ],
    related: [
      '/tax/hra-exemption-calculator/',
      '/tax/income-tax-calculator/',
      '/tax/ctc-to-in-hand-salary-calculator/',
    ],
  },
  {
    id: 'capital-gains',
    slug: '/tax/capital-gains-tax-calculator/',
    title: 'Capital Gains Tax Calculator',
    shortTitle: 'Capital Gains',
    category: 'tax',
    navGroup: 'tax',
    description: 'Estimate STCG and LTCG tax on Indian equity shares, mutual funds, and property.',
    ruleVersion: 'Updated Budget Rates · 12.5% LTCG / 20% STCG',
    keywords: ['capital gains', 'ltcg', 'stcg', 'equity', 'mutual fund', 'property', 'tax'],
    iconKey: 'trending-up',
    formulaTitle: 'Capital Gains Calculation',
    formulaExpression: 'Taxable Gain = Sale Value − Purchase Cost − Transfer Expenses − Exemption (₹1.25L LTCG Equity)',
    formulaExplanation:
      'Listed equity held over 12 months qualifies as LTCG taxed at 12.5% above the ₹1.25 Lakh annual exemption. Short-term listed equity gains are taxed at 20%.',
    faqs: [
      {
        q: 'What is the annual LTCG exemption on equity mutual funds?',
        a: 'Gains up to ₹1.25 Lakh per financial year on listed equity shares and equity-oriented mutual funds are completely tax-free.',
      },
      {
        q: 'Is 4% cess added to capital gains tax?',
        a: 'Yes, 4% Health and Education Cess applies on top of calculated STCG/LTCG tax and any applicable surcharge.',
      },
    ],
    related: [
      '/tax/income-tax-calculator/',
      '/investments/sip-calculator/',
      '/investments/stock-brokerage-calculator/',
      '/property/stamp-duty-calculator/',
    ],
  },

  // LOANS & BANKING
  {
    id: 'home-loan-emi',
    slug: '/loans/home-loan-emi-calculator/',
    title: 'Home Loan EMI Calculator',
    shortTitle: 'Home Loan EMI',
    category: 'loans',
    navGroup: 'loans',
    description: 'Plan housing loan EMIs with ₹ Lakhs/Crores breakdown and year-wise schedule.',
    ruleVersion: 'Reducing Balance Monthly Compounding',
    keywords: ['home loan', 'emi', 'housing loan', 'mortgage', 'amortization', 'interest'],
    popular: true,
    iconKey: 'home',
    formulaTitle: 'Standard EMI Formula',
    formulaExpression: 'EMI = [P × r × (1 + r)ⁿ] ÷ [(1 + r)ⁿ − 1]',
    formulaExplanation:
      'Where P is the loan principal, r is the monthly interest rate (Annual Rate ÷ 12 ÷ 100), and n is total tenure in months. Early EMIs go mostly toward interest; principal share rises each year.',
    faqs: [
      {
        q: 'Does a longer tenure reduce total interest paid?',
        a: 'No. A longer tenure lowers your monthly EMI, but dramatically increases the total interest paid over the life of the loan.',
      },
      {
        q: 'Are floating-rate home loan prepayments free in India?',
        a: 'Yes, per RBI guidelines, Indian banks cannot charge prepayment penalties on floating-rate home loans taken by individual borrowers.',
      },
    ],
    related: [
      '/loans/home-loan-prepayment-calculator/',
      '/property/stamp-duty-calculator/',
      '/investments/sip-calculator/',
      '/loans/car-loan-emi-calculator/',
    ],
    presetVariant: 'home',
  },
  {
    id: 'car-loan-emi',
    slug: '/loans/car-loan-emi-calculator/',
    title: 'Car Loan EMI Calculator',
    shortTitle: 'Car Loan EMI',
    category: 'loans',
    navGroup: 'loans',
    description: 'Estimate monthly auto loan EMI, total interest, and payoff timeline for new or used cars.',
    ruleVersion: 'Reducing Balance Monthly Compounding',
    keywords: ['car loan', 'auto loan', 'vehicle emi', 'emi'],
    iconKey: 'car',
    formulaTitle: 'Vehicle EMI Formula',
    formulaExpression: 'EMI = [P × r × (1 + r)ⁿ] ÷ [(1 + r)ⁿ − 1]',
    formulaExplanation:
      'Subtract your down payment from the on-road price to get financed principal P, then apply reducing-balance monthly compounding over 1–7 years.',
    faqs: [
      {
        q: 'What is a sensible car loan tenure in India?',
        a: 'Financial planners typically recommend the 20/4/10 rule: 20% down payment, 4-year max tenure, and total auto costs under 10% of monthly take-home pay.',
      },
    ],
    related: [
      '/daily/ev-vs-petrol-cost-calculator/',
      '/loans/home-loan-emi-calculator/',
      '/loans/personal-loan-emi-calculator/',
    ],
    presetVariant: 'car',
  },
  {
    id: 'personal-loan-emi',
    slug: '/loans/personal-loan-emi-calculator/',
    title: 'Personal Loan EMI Calculator',
    shortTitle: 'Personal Loan EMI',
    category: 'loans',
    navGroup: 'loans',
    description: 'Check monthly EMIs and total interest outflow for unsecured personal loans.',
    ruleVersion: 'Fixed Reducing-Balance Schedule',
    keywords: ['personal loan', 'emi', 'unsecured loan', 'interest'],
    iconKey: 'credit-card',
    formulaTitle: 'Personal Loan EMI Formula',
    formulaExpression: 'EMI = [P × r × (1 + r)ⁿ] ÷ [(1 + r)ⁿ − 1]',
    formulaExplanation:
      'Unsecured personal loans typically carry 10.5%–18% APR over 1–5 years. Compare total interest alongside processing fees before signing.',
    faqs: [
      {
        q: 'Does personal loan processing fee attract GST?',
        a: 'Yes, banks charge 18% GST on loan processing fees and prepayment charges where applicable.',
      },
    ],
    related: [
      '/loans/home-loan-emi-calculator/',
      '/loans/home-loan-prepayment-calculator/',
      '/loans/fd-calculator/',
    ],
    presetVariant: 'personal',
  },
  {
    id: 'home-loan-prepayment',
    slug: '/loans/home-loan-prepayment-calculator/',
    title: 'Home Loan Prepayment Calculator',
    shortTitle: 'Loan Prepayment',
    category: 'loans',
    navGroup: 'loans',
    description: 'See how extra monthly payments or lump sums slash years and lakhs of interest.',
    ruleVersion: 'RBI Zero-Penalty Floating-Rate Prepayment',
    keywords: ['prepayment', 'home loan', 'extra emi', 'foreclosure', 'interest saved'],
    iconKey: 'scissors',
    formulaTitle: 'Prepayment Principal Impact',
    formulaExpression: 'New Balance = Previous Balance − (EMI − Interest) − Extra Principal',
    formulaExplanation:
      'Every extra rupee goes 100% toward principal reduction, shrinking the balance on which every future month’s interest is computed.',
    faqs: [
      {
        q: 'Should I reduce EMI or reduce tenure after a lump-sum prepayment?',
        a: 'Keeping the EMI constant and reducing the tenure saves far more total interest than lowering your monthly EMI.',
      },
    ],
    related: [
      '/loans/home-loan-emi-calculator/',
      '/investments/sip-calculator/',
      '/property/stamp-duty-calculator/',
    ],
  },
  {
    id: 'fd',
    slug: '/loans/fd-calculator/',
    title: 'FD Calculator',
    shortTitle: 'FD Calculator',
    category: 'loans',
    navGroup: 'loans',
    description: 'Calculate Fixed Deposit maturity value with quarterly compounding across tenures.',
    ruleVersion: 'Quarterly Compounding (Indian Banks)',
    keywords: ['fd', 'fixed deposit', 'bank fd', 'interest', 'maturity'],
    iconKey: 'piggy-bank',
    formulaTitle: 'FD Compound Interest Formula',
    formulaExpression: 'A = P × (1 + r / n)^(n × t)   where n = 4 (quarterly)',
    formulaExplanation:
      'Indian banks compound cumulative Fixed Deposits quarterly (n = 4). Interest earned is taxable at your applicable income tax slab rate.',
    faqs: [
      {
        q: 'Is FD interest subject to TDS?',
        a: 'Banks deduct TDS when annual FD interest exceeds the statutory threshold (higher limit for senior citizens) unless Form 15G/15H is submitted.',
      },
    ],
    related: [
      '/loans/rd-calculator/',
      '/investments/ppf-calculator/',
      '/investments/sip-calculator/',
    ],
  },
  {
    id: 'rd',
    slug: '/loans/rd-calculator/',
    title: 'RD Calculator',
    shortTitle: 'RD Calculator',
    category: 'loans',
    navGroup: 'loans',
    description: 'Estimate Recurring Deposit maturity amount and interest earned with monthly savings.',
    ruleVersion: 'Quarterly Compounding per Installment',
    keywords: ['rd', 'recurring deposit', 'monthly deposit', 'bank'],
    iconKey: 'calendar-range',
    formulaTitle: 'RD Maturity Formula',
    formulaExpression: 'M = Σ R × (1 + i / 4)^(n_k / 3)',
    formulaExplanation:
      'Each monthly deposit R compounds quarterly from the month it is deposited until the end of the chosen tenure.',
    faqs: [
      {
        q: 'How is an RD different from a Mutual Fund SIP?',
        a: 'An RD offers guaranteed bank-backed returns at fixed interest, while a SIP invests in market-linked mutual funds with higher long-term return potential and volatility.',
      },
    ],
    related: [
      '/loans/fd-calculator/',
      '/investments/sip-calculator/',
      '/investments/ppf-calculator/',
    ],
  },

  // INVESTMENTS & GOVT
  {
    id: 'sip',
    slug: '/investments/sip-calculator/',
    title: 'SIP Calculator',
    shortTitle: 'SIP Calculator',
    category: 'investments',
    navGroup: 'investments',
    description: 'Project mutual fund wealth creation with monthly compounding and year-wise growth.',
    ruleVersion: 'Monthly Compounding · Equity & Debt MF',
    keywords: ['sip', 'mutual fund', 'compounding', 'wealth', 'investment', 'return'],
    popular: true,
    iconKey: 'trending-up',
    formulaTitle: 'SIP Future Value Formula',
    formulaExpression: 'FV = P × [((1 + i)ⁿ − 1) / i] × (1 + i)',
    formulaExplanation:
      'Where P is your monthly SIP amount, i is monthly expected return (Annual % ÷ 12 ÷ 100), and n is total months. The final (1 + i) accounts for investing at the start of each month.',
    faqs: [
      {
        q: 'Are mutual fund SIP returns guaranteed?',
        a: 'No. Market-linked returns fluctuate; the calculator shows an illustrative annualized projection based on your assumed rate.',
      },
      {
        q: 'How are equity SIP gains taxed when withdrawn?',
        a: 'Each SIP installment has its own holding period (FIFO). Units held over 12 months qualify for LTCG at 12.5% above the ₹1.25 Lakh annual exemption.',
      },
    ],
    related: [
      '/investments/step-up-sip-calculator/',
      '/investments/swp-calculator/',
      '/investments/ppf-calculator/',
      '/tax/capital-gains-tax-calculator/',
    ],
  },
  {
    id: 'step-up-sip',
    slug: '/investments/step-up-sip-calculator/',
    title: 'Step-Up SIP Calculator',
    shortTitle: 'Step-Up SIP',
    category: 'investments',
    navGroup: 'investments',
    description: 'Boost long-term corpus by increasing your monthly SIP automatically every year.',
    ruleVersion: 'Annual Top-Up Percentage Model',
    keywords: ['step up sip', 'top up sip', 'annual increase', 'mutual fund'],
    iconKey: 'arrow-up-right',
    formulaTitle: 'Annual Step-Up Rule',
    formulaExpression: 'SIP_year(t) = SIP_initial × (1 + s)^(t − 1)',
    formulaExplanation:
      'Raising your SIP by 5%–15% annually in line with salary appraisals substantially multiplies final wealth compared to a flat SIP.',
    faqs: [
      {
        q: 'How much difference does a 10% yearly step-up make?',
        a: 'Over 15–20 years, a 10% annual step-up typically grows your final corpus by 60%–90% compared to keeping the SIP flat.',
      },
    ],
    related: [
      '/investments/sip-calculator/',
      '/investments/swp-calculator/',
      '/tax/ctc-to-in-hand-salary-calculator/',
    ],
  },
  {
    id: 'swp',
    slug: '/investments/swp-calculator/',
    title: 'SWP Calculator',
    shortTitle: 'SWP Calculator',
    category: 'investments',
    navGroup: 'investments',
    description: 'Simulate monthly retirement income withdrawals and check how long your corpus lasts.',
    ruleVersion: 'Monthly Withdrawal after Return',
    keywords: ['swp', 'systematic withdrawal', 'retirement', 'pension', 'fire'],
    iconKey: 'repeat',
    formulaTitle: 'SWP Balance Progression',
    formulaExpression: 'Balance_m = Balance_(m−1) × (1 + r/12) − Monthly Withdrawal',
    formulaExplanation:
      'Your corpus continues compounding each month while paying out a fixed withdrawal. As long as monthly returns exceed withdrawals, principal never depletes.',
    faqs: [
      {
        q: 'What is a sustainable SWP rate in India?',
        a: 'Many retirement planners model 3.5%–5% annual withdrawal rates (inflation-adjusted) for multi-decade Indian retirement horizons.',
      },
    ],
    related: [
      '/investments/sip-calculator/',
      '/investments/nps-calculator/',
      '/investments/ppf-calculator/',
    ],
  },
  {
    id: 'ppf',
    slug: '/investments/ppf-calculator/',
    title: 'PPF Calculator',
    shortTitle: 'PPF Calculator',
    category: 'investments',
    navGroup: 'investments',
    description: 'Estimate 15-year tax-free Public Provident Fund maturity at current 7.1% p.a. rate.',
    ruleVersion: 'EEE Tax Status · 7.1% p.a. (Annual Compounding)',
    keywords: ['ppf', 'public provident fund', '80c', 'tax free', '7.1'],
    iconKey: 'shield-check',
    formulaTitle: 'PPF Annual Compounding',
    formulaExpression: 'A_t = (A_(t−1) + Annual Deposit) × (1 + 0.071)',
    formulaExplanation:
      'Deposit up to ₹1.5 Lakh per financial year for 15 years. Interest and maturity are tax-free (EEE status), with 5-year block extensions available.',
    faqs: [
      {
        q: 'What is the maximum annual deposit in PPF?',
        a: 'You can deposit between ₹500 and ₹1,50,000 per financial year in a PPF account.',
      },
    ],
    related: [
      '/investments/sukanya-samriddhi-calculator/',
      '/investments/nps-calculator/',
      '/loans/fd-calculator/',
    ],
  },
  {
    id: 'nps',
    slug: '/investments/nps-calculator/',
    title: 'NPS Calculator',
    shortTitle: 'NPS Calculator',
    category: 'investments',
    navGroup: 'investments',
    description: 'Plan National Pension System corpus, tax-free lump sum (60%), and monthly pension.',
    ruleVersion: '60% Lump Sum / 40% Annuity Rule',
    keywords: ['nps', 'pension', 'national pension system', 'retirement', '80ccd'],
    iconKey: 'briefcase',
    formulaTitle: 'NPS Retirement Split',
    formulaExpression: 'Lump Sum (60%) = 0.6 × Corpus  |  Monthly Pension = (0.4 × Corpus × Annuity%) ÷ 12',
    formulaExplanation:
      'At age 60, up to 60% of the accumulated NPS corpus can be withdrawn tax-free while at least 40% buys a regular annuity pension.',
    faqs: [
      {
        q: 'Is employer NPS contribution exempt under the New Tax Regime?',
        a: 'Yes, corporate employer contribution up to 14% of Basic salary is deductible under Section 80CCD(2) in the New Regime.',
      },
    ],
    related: [
      '/investments/ppf-calculator/',
      '/investments/swp-calculator/',
      '/tax/income-tax-calculator/',
    ],
  },
  {
    id: 'ssy',
    slug: '/investments/sukanya-samriddhi-calculator/',
    title: 'Sukanya Samriddhi Yojana (SSY)',
    shortTitle: 'SSY Calculator',
    category: 'investments',
    navGroup: 'investments',
    description: 'Calculate daughter’s 21-year maturity corpus at 8.2% p.a. with 15-year deposits.',
    ruleVersion: '8.2% p.a. · 15-yr Deposit / 21-yr Maturity',
    keywords: ['ssy', 'sukanya samriddhi', 'girl child', '8.2', 'govt scheme'],
    iconKey: 'heart',
    formulaTitle: 'SSY Growth Rule',
    formulaExpression: 'Deposit years 1–15; compound tax-free through year 21 at 8.2% p.a.',
    formulaExplanation:
      'Deposits are made for 15 years from account opening (max ₹1.5 Lakh/yr), while interest continues compounding until maturity at 21 years.',
    faqs: [
      {
        q: 'When can I open an SSY account?',
        a: 'Parents or legal guardians can open an SSY account any time from birth until the girl child turns 10 years old.',
      },
    ],
    related: [
      '/investments/ppf-calculator/',
      '/investments/sip-calculator/',
      '/education/cgpa-to-percentage-calculator/',
    ],
  },
  {
    id: 'brokerage',
    slug: '/investments/stock-brokerage-calculator/',
    title: 'Stock Brokerage & F&O Calculator',
    shortTitle: 'Stock Brokerage',
    category: 'investments',
    navGroup: 'investments',
    description: 'Compute STT, exchange charges, stamp duty, GST, breakeven, and net P&L on NSE/BSE.',
    ruleVersion: 'NSE/BSE Discount Broker Fee Structure',
    keywords: ['brokerage', 'f&o', 'stt', 'intraday', 'delivery', 'futures', 'options', 'nse'],
    iconKey: 'bar-chart-3',
    formulaTitle: 'Net Trade Profit Formula',
    formulaExpression: 'Net P&L = (Sell − Buy) × Qty − (Brokerage + STT + Exchange Txn + Stamp Duty + SEBI + 18% GST)',
    formulaExplanation:
      'GST of 18% applies to brokerage, exchange transaction charges, and SEBI turnover fees—never on STT or stamp duty.',
    faqs: [
      {
        q: 'What is the breakeven point per share?',
        a: 'Breakeven equals Total Statutory & Brokerage Charges divided by Quantity—the minimum price move needed to avoid a net loss.',
      },
    ],
    related: [
      '/tax/capital-gains-tax-calculator/',
      '/investments/sip-calculator/',
      '/daily/gst-calculator/',
    ],
  },

  // PROPERTY & LAND
  {
    id: 'stamp-duty',
    slug: '/property/stamp-duty-calculator/',
    title: 'Stamp Duty & Registration Calculator',
    shortTitle: 'Stamp Duty',
    category: 'property',
    navGroup: 'property-daily',
    description: 'State-wise Indian stamp duty and registration fee estimator with women buyer concessions.',
    ruleVersion: 'MH, TN, KA, Delhi, UP, TS, Gujarat',
    keywords: ['stamp duty', 'registration', 'property', 'maharashtra', 'tamil nadu', 'karnataka', 'delhi'],
    popular: true,
    spotlight: true,
    iconKey: 'building-2',
    formulaTitle: 'Property Registration Cost',
    formulaExpression: 'Total Govt. Cost = (Agreement Value × Stamp Duty%) + min(Agreement Value × Reg%, Cap)',
    formulaExplanation:
      'Several states offer 1%–2% stamp duty concessions for female sole buyers or joint ownership. Registration fees are capped in select states such as Maharashtra.',
    faqs: [
      {
        q: 'Are stamp duty charges deductible under Income Tax?',
        a: 'Under the Old Tax Regime, stamp duty and registration fees paid on a residential property qualify for deduction under Section 80C (within the ₹1.5 Lakh overall limit).',
      },
      {
        q: 'Do women buyers get lower stamp duty across all states?',
        a: 'Concessions vary by state—for example, Delhi offers a 2% rebate and Maharashtra offers 1% lower duty for women buyers, whereas Tamil Nadu charges uniform rates.',
      },
    ],
    related: [
      '/property/land-area-converter/',
      '/loans/home-loan-emi-calculator/',
      '/loans/home-loan-prepayment-calculator/',
      '/tax/capital-gains-tax-calculator/',
    ],
  },
  {
    id: 'stamp-duty-mh',
    slug: '/property/stamp-duty-calculator/maharashtra/',
    title: 'Maharashtra Stamp Duty Calculator',
    shortTitle: 'MH Stamp Duty',
    category: 'property',
    navGroup: 'property-daily',
    description: 'Estimate Mumbai, Pune & Maharashtra stamp duty (5%–6%) plus ₹30,000 capped registration.',
    ruleVersion: 'Maharashtra Ready Reckoner Guidelines',
    keywords: ['maharashtra stamp duty', 'mumbai', 'pune', 'registration fee'],
    iconKey: 'building-2',
    formulaTitle: 'Maharashtra Formula',
    formulaExpression: 'Stamp Duty (6% Male / 5% Female / 5.5% Joint) + min(1% Reg, ₹30,000)',
    formulaExplanation: 'Includes 1% Metro/LBT cess in urban zones; registration capped at ₹30,000 for properties priced above ₹30 Lakh.',
    faqs: [{ q: 'Is there a woman buyer rebate in Maharashtra?', a: 'Yes, sole female homebuyers receive a 1% stamp duty concession.' }],
    related: ['/property/stamp-duty-calculator/', '/property/land-area-converter/', '/loans/home-loan-emi-calculator/'],
    presetVariant: 'maharashtra',
    hideInCategoryPreview: true,
  },
  {
    id: 'stamp-duty-tn',
    slug: '/property/stamp-duty-calculator/tamil-nadu/',
    title: 'Tamil Nadu Stamp Duty Calculator',
    shortTitle: 'TN Stamp Duty',
    category: 'property',
    navGroup: 'property-daily',
    description: 'Calculate Chennai & Tamil Nadu stamp duty (7%) and registration charges (2%).',
    ruleVersion: 'TNREGINET Sale Deed Rates',
    keywords: ['tamil nadu stamp duty', 'chennai', 'tnreginet', 'registration'],
    iconKey: 'building-2',
    formulaTitle: 'Tamil Nadu Formula',
    formulaExpression: 'Total Cost = Property Value × (7% Stamp Duty + 2% Registration)',
    formulaExplanation: 'Calculated on the higher of agreement value or Tamil Nadu guideline value.',
    faqs: [{ q: 'How is stamp duty calculated in Tamil Nadu?', a: 'Standard sale deeds attract 7% stamp duty plus 2% registration fee across genders.' }],
    related: ['/property/stamp-duty-calculator/', '/property/land-area-converter/cent-to-sqft/', '/loans/home-loan-emi-calculator/'],
    presetVariant: 'tamil-nadu',
    hideInCategoryPreview: true,
  },
  {
    id: 'stamp-duty-ka',
    slug: '/property/stamp-duty-calculator/karnataka/',
    title: 'Karnataka Stamp Duty Calculator',
    shortTitle: 'KA Stamp Duty',
    category: 'property',
    navGroup: 'property-daily',
    description: 'Compute Bengaluru & Karnataka stamp duty, cess, surcharge, and registration fee.',
    ruleVersion: 'Kaveri Online Property Slabs',
    keywords: ['karnataka stamp duty', 'bengaluru', 'bangalore', 'kaveri'],
    iconKey: 'building-2',
    formulaTitle: 'Karnataka Formula',
    formulaExpression: 'Total Cost = Agreement Value × (5.6% Stamp Duty incl. cess + 1% Registration)',
    formulaExplanation: 'Properties above ₹45 Lakh incur 5% base duty plus cess and surcharge (~5.6% effective).',
    faqs: [{ q: 'Does Bengaluru include a Metro cess?', a: 'Yes, urban Karnataka registrations include statutory cess and surcharge totaling ~5.6% above ₹45L.' }],
    related: ['/property/stamp-duty-calculator/', '/property/land-area-converter/guntha-to-sqft/', '/loans/home-loan-emi-calculator/'],
    presetVariant: 'karnataka',
    hideInCategoryPreview: true,
  },
  {
    id: 'land-converter',
    slug: '/property/land-area-converter/',
    title: 'Land Area Converter (India)',
    shortTitle: 'Land Converter',
    category: 'property',
    navGroup: 'property-daily',
    description: 'Convert Bigha, Cent, Guntha, Ground, Gaj, Katha, Marla, Acre, Sq.ft & Sq.m instantly.',
    ruleVersion: 'Regional Revenue Equivalents',
    keywords: ['land converter', 'bigha', 'cent', 'guntha', 'ground', 'gaj', 'acre', 'sqft', 'katha', 'marla'],
    popular: true,
    spotlight: true,
    iconKey: 'ruler',
    formulaTitle: 'Standard Area Conversion',
    formulaExpression: 'Target Area = (Input Value × Source Unit in sq.ft) ÷ Target Unit in sq.ft',
    formulaExplanation:
      'Because regional units like Bigha vary by state, always check the exact revenue unit (e.g., 1 Pucca Bigha = 27,225 sq.ft in UP vs. 14,400 sq.ft in West Bengal).',
    faqs: [
      {
        q: 'How many square feet is 1 Cent?',
        a: '1 Cent equals exactly 435.6 sq.ft (1/100th of an acre). It is widely used in Tamil Nadu and Kerala.',
      },
      {
        q: 'How many square feet is 1 Guntha?',
        a: '1 Guntha equals 1,089 sq.ft (33 ft × 33 ft), or 1/40th of an acre, used across Maharashtra, Karnataka, Telangana, and Andhra Pradesh.',
      },
    ],
    related: [
      '/property/stamp-duty-calculator/',
      '/property/land-area-converter/cent-to-sqft/',
      '/property/land-area-converter/bigha-to-acre/',
      '/property/land-area-converter/guntha-to-sqft/',
    ],
  },
  {
    id: 'cent-to-sqft',
    slug: '/property/land-area-converter/cent-to-sqft/',
    title: 'Cent to Sq.ft Converter',
    shortTitle: 'Cent to Sq.ft',
    category: 'property',
    navGroup: 'property-daily',
    description: 'Convert Cent to Square Feet, Grounds, Acres, and Sq.meters for Tamil Nadu & Kerala plots.',
    ruleVersion: '1 Cent = 435.6 sq.ft',
    keywords: ['cent to sqft', 'tamil nadu land', 'kerala land', 'ground'],
    iconKey: 'ruler',
    formulaTitle: 'Cent to Sq.ft Formula',
    formulaExpression: 'Square Feet = Cents × 435.6',
    formulaExplanation: 'An acre contains exactly 100 cents (43,560 sq.ft), making 1 cent = 435.6 sq.ft.',
    faqs: [{ q: 'How many cents make 1 ground in Chennai?', a: '1 Ground (2,400 sq.ft) equals approximately 5.51 Cents.' }],
    related: ['/property/land-area-converter/', '/property/stamp-duty-calculator/tamil-nadu/'],
    presetVariant: 'cent-sqft',
    hideInCategoryPreview: true,
  },
  {
    id: 'bigha-to-acre',
    slug: '/property/land-area-converter/bigha-to-acre/',
    title: 'Bigha to Acre Converter',
    shortTitle: 'Bigha to Acre',
    category: 'property',
    navGroup: 'property-daily',
    description: 'Convert Pucca Bigha and West Bengal Bigha directly to Acres, Hectares, and Sq.ft.',
    ruleVersion: '1 Pucca Bigha = 27,225 sq.ft = 0.625 Acre',
    keywords: ['bigha to acre', 'pucca bigha', 'up land', 'rajasthan'],
    iconKey: 'ruler',
    formulaTitle: 'Bigha to Acre Formula',
    formulaExpression: 'Acres = Bigha × (27,225 ÷ 43,560) = Bigha × 0.625',
    formulaExplanation: 'In UP, Rajasthan, and Bihar, 1.6 Pucca Bigha equals 1 Acre. Select WB Bigha for West Bengal conversions.',
    faqs: [{ q: 'Why does Bigha vary by state?', a: 'Bigha is a traditional regional land measure whose square-footage differs historically between North, West, and East India.' }],
    related: ['/property/land-area-converter/', '/property/stamp-duty-calculator/'],
    presetVariant: 'bigha-acre',
    hideInCategoryPreview: true,
  },
  {
    id: 'guntha-to-sqft',
    slug: '/property/land-area-converter/guntha-to-sqft/',
    title: 'Guntha to Sq.ft Converter',
    shortTitle: 'Guntha to Sq.ft',
    category: 'property',
    navGroup: 'property-daily',
    description: 'Convert Guntha (Gunta) to Sq.ft, Acres, and Sq.yards for MH, KA & Telangana plots.',
    ruleVersion: '1 Guntha = 1,089 sq.ft (40 Guntha = 1 Acre)',
    keywords: ['guntha to sqft', 'gunta', 'maharashtra', 'karnataka', 'telangana'],
    iconKey: 'ruler',
    formulaTitle: 'Guntha to Sq.ft Formula',
    formulaExpression: 'Square Feet = Gunthas × 1,089',
    formulaExplanation: 'A Guntha is a 33 ft × 33 ft square (1,089 sq.ft). Exactly 40 Gunthas make 1 Acre.',
    faqs: [{ q: 'How many square yards is 1 Guntha?', a: '1 Guntha equals exactly 121 Square Yards (Gaj).' }],
    related: ['/property/land-area-converter/', '/property/stamp-duty-calculator/maharashtra/', '/property/stamp-duty-calculator/karnataka/'],
    presetVariant: 'guntha-sqft',
    hideInCategoryPreview: true,
  },

  // DAILY UTILITIES
  {
    id: 'gold-gst',
    slug: '/daily/gold-jewellery-price-calculator/',
    title: 'Gold Jewellery Price & GST Checker',
    shortTitle: 'Gold Price GST',
    category: 'daily',
    navGroup: 'property-daily',
    description: 'Verify any jeweller’s bill: 24K/22K/18K gold weight, making charges, stones, and 3% GST.',
    ruleVersion: 'India 3% Jewellery GST Rule',
    keywords: ['gold', 'jewellery', 'making charges', 'gst', '22k', '24k', 'hallmark', 'bill checker'],
    popular: true,
    spotlight: true,
    iconKey: 'gem',
    formulaTitle: 'Jewellery Invoice Formula',
    formulaExpression: 'Final Bill = (Weight × Rate + Making Charge + Stone Cost) × 1.03 GST',
    formulaExplanation:
      'Jewellers apply 3% GST uniformly on the sum of pure gold value, making/wastage charges, and diamond or stone value.',
    faqs: [
      {
        q: 'Is GST 3% or 5% on making charges?',
        a: 'When billed together as finished gold jewellery, a single 3% GST rate applies to both the gold value and the making charge.',
      },
      {
        q: 'How is 22K rate derived from 24K gold rate?',
        a: '22K gold contains 91.6% pure gold (22 ÷ 24 = 91.67%), so 22K rate is roughly 91.67% of the 24K pure bullion rate.',
      },
    ],
    related: [
      '/daily/gst-calculator/',
      '/loans/personal-loan-emi-calculator/',
      '/more/wedding-budget-planner/',
    ],
  },
  {
    id: 'gst',
    slug: '/daily/gst-calculator/',
    title: 'GST Calculator',
    shortTitle: 'GST Calculator',
    category: 'daily',
    navGroup: 'property-daily',
    description: 'Calculate Exclusive or Inclusive GST with CGST/SGST/IGST splits across all slabs.',
    ruleVersion: 'Slabs: 5% · 12% · 18% · 28%',
    keywords: ['gst', 'cgst', 'sgst', 'igst', 'exclusive', 'inclusive', 'tax invoice'],
    iconKey: 'receipt',
    formulaTitle: 'Exclusive vs. Inclusive GST',
    formulaExpression: 'Add GST: Price × (1 + r)   |   Remove GST: Base = Gross ÷ (1 + r)',
    formulaExplanation:
      'For intra-state sales, GST splits equally into CGST (50%) and SGST (50%). Inter-state sales charge 100% as IGST.',
    faqs: [
      {
        q: 'How do I extract GST from a GST-inclusive bill?',
        a: 'Divide the total amount by (1 + GST rate). For 18% GST on ₹1,180: Base = 1180 ÷ 1.18 = ₹1,000, GST = ₹180.',
      },
    ],
    related: [
      '/daily/gold-jewellery-price-calculator/',
      '/investments/stock-brokerage-calculator/',
      '/tax/income-tax-calculator/',
    ],
  },
  {
    id: 'ev-vs-petrol',
    slug: '/daily/ev-vs-petrol-cost-calculator/',
    title: 'EV vs. Petrol Car Cost Calculator',
    shortTitle: 'EV vs. Petrol',
    category: 'daily',
    navGroup: 'property-daily',
    description: 'Compare 5–10 year total ownership cost, running expense per km, and break-even year.',
    ruleVersion: 'Fuel Price vs. Home Charging Tariff',
    keywords: ['ev', 'electric car', 'petrol', 'tco', 'running cost', 'tata', 'breakeven'],
    iconKey: 'zap',
    formulaTitle: 'Running Cost Per Km',
    formulaExpression: 'EV Cost/km = Tariff ÷ Efficiency (km/kWh)  |  Petrol Cost/km = Fuel Price ÷ Mileage (km/L)',
    formulaExplanation:
      'Electric cars cost ~₹1–₹1.5/km on home electricity versus ~₹6–₹9/km on petrol. Compare total purchase premium against cumulative fuel and service savings.',
    faqs: [
      {
        q: 'How many km/year makes an EV worth the extra upfront price?',
        a: 'Typically 12,000–15,000 km/year allows fuel and service savings to recover a ₹3–₹4 Lakh price premium within 4–5 years.',
      },
    ],
    related: [
      '/daily/electricity-bill-calculator/',
      '/loans/car-loan-emi-calculator/',
      '/daily/gst-calculator/',
    ],
  },
  {
    id: 'electricity',
    slug: '/daily/electricity-bill-calculator/',
    title: 'Electricity Bill Calculator',
    shortTitle: 'Electricity Bill',
    category: 'daily',
    navGroup: 'property-daily',
    description: 'Estimate domestic electricity bills with slab-wise breakdown for TNEB, BESCOM, MSEDCL & BSES.',
    ruleVersion: 'Domestic Slab Tariff Estimator',
    keywords: ['electricity bill', 'tneb', 'bescom', 'msedcl', 'bses', 'kwh', 'units'],
    iconKey: 'bolt',
    formulaTitle: 'Telescopic Slab Calculation',
    formulaExpression: 'Total Bill = Σ (Units in Slab × Slab Rate) + Fixed Demand Charge',
    formulaExplanation:
      'Indian state utilities charge progressive slab rates per unit consumed during a billing cycle (bi-monthly for TNEB, monthly for most other boards).',
    faqs: [
      {
        q: 'Why does the TNEB bill jump sharply after 500 units?',
        a: 'Under bi-monthly telescopic slabs, crossing 500 units shifts the tariff schedule for lower consumption blocks as well, raising effective unit cost.',
      },
    ],
    related: [
      '/daily/electricity-bill-calculator/tneb/',
      '/daily/electricity-bill-calculator/bescom/',
      '/daily/ev-vs-petrol-cost-calculator/',
    ],
  },
  {
    id: 'tneb',
    slug: '/daily/electricity-bill-calculator/tneb/',
    title: 'TNEB Electricity Bill Calculator',
    shortTitle: 'TNEB Bill',
    category: 'daily',
    navGroup: 'property-daily',
    description: 'Bi-monthly Tamil Nadu domestic electricity tariff estimator with first 100 units free.',
    ruleVersion: 'TANGEDCO Domestic Bi-monthly Slabs',
    keywords: ['tneb', 'tangedco', 'tamil nadu electricity', 'bi-monthly'],
    iconKey: 'bolt',
    formulaTitle: 'TNEB Bi-Monthly Rule',
    formulaExpression: '0–100 Units: ₹0 | 101–200: ₹2.35 | 201–400: ₹4.70 | progressive above',
    formulaExplanation: 'Illustrative bi-monthly domestic slab estimate for Tamil Nadu households.',
    faqs: [{ q: 'Are the first 100 units free for all domestic meters?', a: 'Yes, domestic LT-IA connections receive a 100-unit free allowance every bi-monthly billing cycle.' }],
    related: ['/daily/electricity-bill-calculator/', '/daily/ev-vs-petrol-cost-calculator/'],
    presetVariant: 'tneb',
    hideInCategoryPreview: true,
  },
  {
    id: 'bescom',
    slug: '/daily/electricity-bill-calculator/bescom/',
    title: 'BESCOM Electricity Bill Calculator',
    shortTitle: 'BESCOM Bill',
    category: 'daily',
    navGroup: 'property-daily',
    description: 'Monthly Bengaluru & Karnataka domestic tariff estimator including fixed kW charges.',
    ruleVersion: 'BESCOM Illustrative Monthly Tariff',
    keywords: ['bescom', 'bengaluru electricity', 'karnataka', 'gruha jyothi'],
    iconKey: 'bolt',
    formulaTitle: 'BESCOM Domestic Formula',
    formulaExpression: 'Bill = (Units × ₹5.90 Energy Rate) + Fixed kW Charge',
    formulaExplanation: 'Calculates energy and fixed charges prior to Gruha Jyothi household subsidy eligibility.',
    faqs: [{ q: 'Does this include Gruha Jyothi free units?', a: 'Subsidy depends on your 12-month historical baseline consumption; this tool shows the unsubsidized gross tariff.' }],
    related: ['/daily/electricity-bill-calculator/', '/daily/ev-vs-petrol-cost-calculator/'],
    presetVariant: 'bescom',
    hideInCategoryPreview: true,
  },
  {
    id: 'scientific',
    slug: '/daily/scientific-calculator/',
    title: 'Scientific Calculator',
    shortTitle: 'Scientific',
    category: 'education',
    navGroup: 'more',
    description: 'Full trigonometry, logs, factorials, memory registers, DEG/RAD/GRAD, and exportable tape.',
    ruleVersion: 'Safe In-Browser Expression Engine',
    keywords: ['scientific', 'sin', 'cos', 'log', 'factorial', 'calculator', 'tape', 'csv'],
    popular: true,
    iconKey: 'calculator',
    formulaTitle: 'Expression Evaluation Order',
    formulaExpression: 'Parentheses → Functions / Factorial / % → Powers (^) → × ÷ mod → + −',
    formulaExplanation:
      'Type expressions directly or tap keys. Implicit multiplication (like 2π or 2sin(30)) is supported automatically, and every result logs to your CSV-exportable tape.',
    faqs: [
      {
        q: 'Can I switch between degrees and radians?',
        a: 'Yes, toggle between DEG, RAD, and GRAD directly above the keypad before evaluating trig functions.',
      },
      {
        q: 'Can I export my scientific calculation history?',
        a: 'Yes, click Export Tape CSV to download every evaluated expression, angle mode, result, and note.',
      },
    ],
    related: [
      '/education/cgpa-to-percentage-calculator/',
      '/education/attendance-calculator/',
      '/daily/gst-calculator/',
    ],
  },

  // EDUCATION & GENERAL
  {
    id: 'cgpa',
    slug: '/education/cgpa-to-percentage-calculator/',
    title: 'CGPA to Percentage Calculator',
    shortTitle: 'CGPA to %',
    category: 'education',
    navGroup: 'more',
    description: 'Convert 10-point CGPA to percentage using CBSE, Anna University, VTU, or custom formulas.',
    ruleVersion: 'CBSE (×9.5) · Anna (×10) · VTU ((x−0.75)×10)',
    keywords: ['cgpa', 'percentage', 'cbse', 'vtu', 'anna university', 'gpa', 'mumbai university'],
    spotlight: true,
    iconKey: 'graduation-cap',
    formulaTitle: 'Indian University Formulas',
    formulaExpression: 'CBSE: CGPA × 9.5  |  Anna Univ: CGPA × 10  |  VTU: (CGPA − 0.75) × 10',
    formulaExplanation:
      'Always verify the official formula printed on your university transcript—different Indian boards apply distinct conversion factors.',
    faqs: [
      {
        q: 'Why does CBSE multiply CGPA by 9.5?',
        a: 'CBSE analyzed historical top-5-subject score distributions and derived 9.5 as the standard average multiplier converting a 10-point grade point into percentage marks.',
      },
    ],
    related: [
      '/education/cgpa-to-percentage-calculator/cbse/',
      '/education/cgpa-to-percentage-calculator/anna-university/',
      '/education/cgpa-to-percentage-calculator/vtu/',
      '/education/attendance-calculator/',
    ],
  },
  {
    id: 'cgpa-cbse',
    slug: '/education/cgpa-to-percentage-calculator/cbse/',
    title: 'CBSE CGPA to Percentage Calculator',
    shortTitle: 'CBSE CGPA',
    category: 'education',
    navGroup: 'more',
    description: 'Convert CBSE Class 10 / 12 CGPA to exact percentage marks using the official ×9.5 rule.',
    ruleVersion: 'CBSE Standard Rule (CGPA × 9.5)',
    keywords: ['cbse', 'cgpa to percentage', 'class 10', '9.5'],
    iconKey: 'graduation-cap',
    formulaTitle: 'CBSE Formula',
    formulaExpression: 'Percentage = CGPA × 9.5',
    formulaExplanation: 'Multiply your 10-point CBSE CGPA by 9.5 to compute approximate aggregate percentage.',
    faqs: [{ q: 'What percentage is 9.2 CGPA in CBSE?', a: '9.2 × 9.5 = 87.4%.' }],
    related: ['/education/cgpa-to-percentage-calculator/', '/education/attendance-calculator/'],
    presetVariant: 'cbse',
    hideInCategoryPreview: true,
  },
  {
    id: 'cgpa-anna',
    slug: '/education/cgpa-to-percentage-calculator/anna-university/',
    title: 'Anna University CGPA to Percentage',
    shortTitle: 'Anna Univ CGPA',
    category: 'education',
    navGroup: 'more',
    description: 'Instant Anna University CGPA to percentage conversion for engineering graduates.',
    ruleVersion: 'Anna University Official Rule (CGPA × 10)',
    keywords: ['anna university', 'cgpa', 'tamil nadu engineering'],
    iconKey: 'graduation-cap',
    formulaTitle: 'Anna University Formula',
    formulaExpression: 'Percentage = CGPA × 10',
    formulaExplanation: 'Anna University converts a 10-point CGPA directly by multiplying by 10.',
    faqs: [{ q: 'What percentage is 8.4 CGPA in Anna University?', a: '8.4 × 10 = 84.0%.' }],
    related: ['/education/cgpa-to-percentage-calculator/', '/education/attendance-calculator/'],
    presetVariant: 'anna',
    hideInCategoryPreview: true,
  },
  {
    id: 'cgpa-vtu',
    slug: '/education/cgpa-to-percentage-calculator/vtu/',
    title: 'VTU CGPA to Percentage Calculator',
    shortTitle: 'VTU CGPA',
    category: 'education',
    navGroup: 'more',
    description: 'Convert VTU CBCS CGPA to percentage using the official (CGPA − 0.75) × 10 formula.',
    ruleVersion: 'VTU CBCS Scheme Rule',
    keywords: ['vtu', 'cbcs', 'karnataka engineering', 'cgpa'],
    iconKey: 'graduation-cap',
    formulaTitle: 'VTU CBCS Formula',
    formulaExpression: 'Percentage = (CGPA − 0.75) × 10',
    formulaExplanation: 'Used across Visvesvaraya Technological University CBCS engineering programs.',
    faqs: [{ q: 'What percentage is 8.25 CGPA in VTU?', a: '(8.25 − 0.75) × 10 = 75.0%.' }],
    related: ['/education/cgpa-to-percentage-calculator/', '/education/attendance-calculator/'],
    presetVariant: 'vtu',
    hideInCategoryPreview: true,
  },
  {
    id: 'attendance',
    slug: '/education/attendance-calculator/',
    title: 'Attendance Margin Calculator',
    shortTitle: 'Attendance',
    category: 'education',
    navGroup: 'more',
    description: 'Find how many classes you can safely skip or must attend to hit 75% (or custom target).',
    ruleVersion: 'College & University 75% Rule',
    keywords: ['attendance', 'bunk calculator', '75%', 'classes needed', 'college'],
    iconKey: 'check-square',
    formulaTitle: 'Target Attendance Formula',
    formulaExpression: 'Safe Skips = floor((Attended ÷ t) − Total)  |  Needed = ceil((t × Total − Attended) ÷ (1 − t))',
    formulaExplanation: 'Where t is your required attendance ratio (e.g., 0.75 for 75%).',
    faqs: [
      {
        q: 'How is attendance calculated for 75% eligibility?',
        a: 'Divide classes attended by total classes conducted so far, then multiply by 100.',
      },
    ],
    related: ['/education/cgpa-to-percentage-calculator/', '/daily/scientific-calculator/'],
  },
  {
    id: 'age-diff',
    slug: '/more/age-date-difference-calculator/',
    title: 'Age & Date Difference Calculator',
    shortTitle: 'Age & Date Diff',
    category: 'education',
    navGroup: 'more',
    description: 'Calculate exact age in years, months, days, or gap between two calendar dates.',
    ruleVersion: 'Exact Calendar & Leap-Year Aware',
    keywords: ['age', 'date difference', 'days between', 'birthday'],
    iconKey: 'calendar',
    formulaTitle: 'Calendar Difference',
    formulaExpression: 'Exact years, months, days + total calendar days, weeks & hours',
    formulaExplanation: 'Automatically handles variable month lengths (28–31 days) and leap years.',
    faqs: [
      {
        q: 'Does this account for leap years?',
        a: 'Yes, February 29 is counted accurately across every leap year in the selected range.',
      },
    ],
    related: ['/more/wedding-budget-planner/', '/daily/scientific-calculator/'],
  },
  {
    id: 'wedding-budget',
    slug: '/more/wedding-budget-planner/',
    title: 'Wedding Budget Planner',
    shortTitle: 'Wedding Budget',
    category: 'education',
    navGroup: 'more',
    description: 'Allocate Indian wedding spending across venue, catering, gold, photography & decor.',
    ruleVersion: 'Custom ₹ Lakhs Allocation Model',
    keywords: ['wedding budget', 'shaadi', 'indian wedding', 'gold', 'catering'],
    iconKey: 'sparkles',
    formulaTitle: 'Budget Allocation Rule',
    formulaExpression: 'Remaining = Total Budget − Σ Category Allocations (plus Contingency Buffer)',
    formulaExplanation: 'Adjust each category slider or rupee amount to match your guest count and city while keeping a 10% buffer.',
    faqs: [
      {
        q: 'How much buffer should I keep for an Indian wedding?',
        a: 'Most families reserve 8%–12% of the total budget as a contingency buffer for last-minute guest additions, taxes, or tips.',
      },
    ],
    related: ['/daily/gold-jewellery-price-calculator/', '/loans/personal-loan-emi-calculator/', '/investments/sip-calculator/'],
  },
];

export function findToolBySlug(slug: string): ToolDefinition | undefined {
  const normalized = slug === '/' ? '/' : slug.endsWith('/') ? slug : `${slug}/`;
  return TOOLS.find((t) => t.slug === normalized);
}

export function getToolsByCategory(cat: CategoryId, includeVariants = false): ToolDefinition[] {
  return TOOLS.filter((t) => t.category === cat && (includeVariants || !t.hideInCategoryPreview));
}

export function searchTools(query: string): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return TOOLS.filter((t) => t.popular);
  return TOOLS.filter((t) => {
    const hay = `${t.title} ${t.shortTitle} ${t.description} ${t.ruleVersion} ${t.keywords.join(' ')}`.toLowerCase();
    return hay.includes(q);
  }).slice(0, 10);
}
