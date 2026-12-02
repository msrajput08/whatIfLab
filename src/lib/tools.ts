import type { Tool, Field, InputValues, Result } from './types';
import {
  C,
  YEAR_DAYS,
  loanPayment,
  futureValue,
  strictDate,
  calendarAge,
  cricketBalls,
} from './math';
const n = (v: InputValues, k: string) => Number(v[k]);
const f = (
  key: string,
  label: string,
  value: number,
  min = 0,
  max = 1e9,
  unit = '',
  step = 0.01,
): Field => ({ key, label, value, min, max, unit, step });
const sel = (key: string, label: string, value: string, options: string[]): Field => ({
  key,
  label,
  value,
  type: 'select',
  options: options.map((x) => ({ value: x, label: x })),
});
const dt = (key: string, label: string, value: string): Field => ({
  key,
  label,
  value,
  type: 'date',
});
const metric = (label: string, value: number, unit = '', digits = 2) => ({
  label,
  value,
  unit,
  digits,
});
const res = (...metrics: Result['metrics']): Result => ({ metrics });
const money = (label: string, value: number) => metric(label, value, 'currency');
const finance = [
  {
    label: 'Investor.gov: compound interest',
    url: 'https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator',
  },
];
const science = [
  {
    label: 'BIPM: International System of Units',
    url: 'https://www.bipm.org/en/measurement-units/',
  },
];
const nasa = [
  { label: 'NASA: planetary fact sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/' },
];
function tool(
  slug: string,
  title: string,
  category: string,
  description: string,
  fields: Field[],
  method: string,
  assumptions: string,
  example: string,
  explanation: string,
  calculate: Tool['calculate'],
  kind: Tool['kind'] = 'calculation',
  sources: Tool['sources'] = [],
): Tool {
  return {
    slug,
    title,
    short: title,
    category,
    description,
    fields,
    method,
    assumptions,
    example,
    explanation,
    calculate,
    kind,
    sources,
    updated: '2026-11-30',
  };
}
const principal = f('principal', 'Starting amount', 10000, 0, 1e9, 'currency');
const annual = f('rate', 'Annual rate', 5, 0, 100, '%');
const years = f('years', 'Years', 10, 1, 100, 'years', 1);
const monthly = f('monthly', 'Monthly contribution', 200, 0, 1e7, 'currency');
const loanFields = [
  f('principal', 'Loan amount', 200000, 1, 1e9, 'currency'),
  f('rate', 'Annual interest rate', 5, 0, 100, '%'),
  f('years', 'Loan term', 25, 1, 50, 'years', 1),
];
export const tools: Tool[] = [
  tool(
    'compound-interest',
    'Compound interest',
    'Money',
    'See how regular saving and compounding change your balance over time.',
    [principal, monthly, annual, years],
    'Monthly rate = annual rate / 12. Balance = P(1+r)^n + M((1+r)^n−1)/r; at r=0, balance=P+Mn.',
    'Constant nominal rate, monthly compounding, deposits at month end. No fees, taxes or market volatility. A scenario, not a forecast.',
    '1,000 at 12% nominal annual interest for one year with no new deposits becomes 1,126.83.',
    'Contributions and growth are separate: increasing deposits changes the money you put in, while time changes how long each deposit can grow. Try a lower rate as well as your preferred scenario.',
    (v) => {
      const total = futureValue(
          n(v, 'principal'),
          n(v, 'monthly'),
          n(v, 'rate'),
          n(v, 'years') * 12,
        ),
        paid = n(v, 'principal') + n(v, 'monthly') * 12 * n(v, 'years');
      return {
        metrics: [
          money('Future balance', total),
          money('Contributed', paid),
          money('Growth', total - paid),
        ],
        series: Array.from({ length: n(v, 'years') + 1 }, (_, i) => ({
          label: `Year ${i}`,
          value: futureValue(n(v, 'principal'), n(v, 'monthly'), n(v, 'rate'), i * 12),
        })),
      };
    },
    'scenario',
    finance,
  ),
  tool(
    'inflation-calculator',
    'Inflation time machine',
    'Money',
    'Explore what a constant inflation rate would do to everyday purchasing power.',
    [
      f('amount', 'Amount today', 1000, 0, 1e9, 'currency'),
      f('rate', 'Annual inflation assumption', 3, -20, 100, '%'),
      years,
    ],
    'Future cost = amount × (1 + rate/100)^years. Remaining purchasing power = amount / (1 + rate/100)^years.',
    'A constant-rate hypothetical scenario, not historical CPI. Personal spending patterns can differ from a national inflation index.',
    'At 3% a year, a 1,000 basket costs 1,343.92 after ten years.',
    'A price increase and a loss of purchasing power are different views of the same change. The money needed to buy a basket rises, while the basket affordable with a fixed amount shrinks.',
    (v) =>
      res(
        money('Future basket cost', n(v, 'amount') * (1 + n(v, 'rate') / 100) ** n(v, 'years')),
        money(
          'Purchasing power in today’s money',
          n(v, 'amount') / (1 + n(v, 'rate') / 100) ** n(v, 'years'),
        ),
      ),
    'scenario',
  ),
  tool(
    'loan-calculator',
    'Loan & EMI calculator',
    'Money',
    'Calculate fixed monthly repayments and the total interest on an amortizing loan.',
    loanFields,
    'Payment = P × r / (1 − (1+r)^−n). For a zero rate, payment = P/n.',
    'Fixed nominal annual rate, monthly payments, no fees or irregular payment dates. Lender rounding may differ.',
    'A 12,000 loan at 0% over one year requires 1,000 a month.',
    'A longer term can reduce the monthly payment but increases the time interest accrues. Compare total interest alongside affordability rather than selecting a loan on the monthly payment alone.',
    (v) => {
      const p = loanPayment(n(v, 'principal'), n(v, 'rate'), n(v, 'years') * 12),
        total = p * n(v, 'years') * 12;
      return res(
        money('Monthly payment', p),
        money('Total interest', total - n(v, 'principal')),
        money('Total repaid', total),
      );
    },
    'scenario',
  ),
  tool(
    'mortgage-calculator',
    'Mortgage budget',
    'Money',
    'Combine principal and interest with your own tax and insurance estimates.',
    [
      ...loanFields,
      f('tax', 'Annual property tax estimate', 2400, 0, 1e7, 'currency'),
      f('insurance', 'Annual insurance estimate', 1200, 0, 1e7, 'currency'),
    ],
    'Monthly housing estimate = amortizing loan payment + annual property tax/12 + annual insurance/12.',
    'Excludes maintenance, association fees and mortgage insurance. Tax and insurance are your estimates and may change.',
    'A zero-interest 120,000 loan over ten years, plus 2,400 tax and 1,200 insurance annually, costs 1,300 monthly.',
    'Property costs extend beyond the mortgage. This budget separates debt repayment from two recurring costs; add maintenance and local charges before using it for a household decision.',
    (v) => {
      const p = loanPayment(n(v, 'principal'), n(v, 'rate'), n(v, 'years') * 12);
      return res(
        money('Monthly housing estimate', p + (n(v, 'tax') + n(v, 'insurance')) / 12),
        money('Principal & interest', p),
        money('Tax & insurance', (n(v, 'tax') + n(v, 'insurance')) / 12),
      );
    },
    'scenario',
  ),
  tool(
    'interest-rate-impact',
    'Interest rate impact',
    'Money',
    'Compare the monthly cost of the same loan at two interest rates.',
    [...loanFields, f('newRate', 'Alternative annual rate', 6, 0, 100, '%')],
    'Calculate the fixed payment at each rate with the same balance and term; subtract the original payment.',
    'Models repricing of the remaining balance over the entered remaining term. Not a prediction of a lender’s reset, fees or future policy rates.',
    'For 200,000 over 25 years, compare 5% with 6%; the higher rate increases the monthly payment.',
    'A central-bank announcement does not automatically change every loan. Fixed terms, reset dates, margins and local rules matter. Enter the rates your lender actually quotes or clearly treat them as alternatives.',
    (v) => {
      const a = loanPayment(n(v, 'principal'), n(v, 'rate'), n(v, 'years') * 12),
        b = loanPayment(n(v, 'principal'), n(v, 'newRate'), n(v, 'years') * 12);
      return {
        metrics: [
          money('Monthly change', b - a),
          money('Current payment', a),
          money('Alternative payment', b),
        ],
        series: [
          { label: 'Current rate', value: a },
          { label: 'Alternative rate', value: b },
        ],
      };
    },
    'scenario',
  ),
  tool(
    'savings-goal',
    'Savings goal',
    'Money',
    'Find the monthly contribution needed to reach a future savings target.',
    [principal, f('target', 'Target amount', 50000, 0, 1e10, 'currency'), annual, years],
    'Required deposit = max(0, (target − P(1+r)^n) / (((1+r)^n−1)/r)); use n when r=0.',
    'Month-end deposits and a constant nominal rate. Taxes, fees and inflation are excluded.',
    'Starting at zero, a 12,000 target in one year at 0% needs 1,000 monthly.',
    'A savings target is easier to assess when expressed as a regular commitment. Try more time or a smaller target if the monthly contribution is beyond your budget; do not assume a higher return is assured.',
    (v) => {
      const months = n(v, 'years') * 12,
        r = n(v, 'rate') / 1200,
        factor = r === 0 ? months : Math.expm1(months * Math.log1p(r)) / r;
      return res(
        money(
          'Required monthly saving',
          Math.max(
            0,
            (n(v, 'target') - futureValue(n(v, 'principal'), 0, n(v, 'rate'), months)) / factor,
          ),
        ),
      );
    },
    'scenario',
    finance,
  ),
  tool(
    'retirement-savings',
    'Retirement savings',
    'Money',
    'Compare a savings scenario with a simple annual withdrawal assumption.',
    [
      principal,
      monthly,
      annual,
      years,
      f('withdrawal', 'Annual withdrawal assumption', 4, 0.1, 20, '%'),
    ],
    'Project month-end savings with monthly compounding, then multiply the final balance by the withdrawal percentage.',
    'No survival probability, tax, pension, inflation or sequence-of-returns model. The withdrawal percentage is not a safe-withdrawal recommendation.',
    'A 300,000 balance with a 4% assumption corresponds to 12,000 a year before tax.',
    'An initial withdrawal estimate is not a retirement plan. Market losses, changing expenses and retirement length affect sustainability. This tool makes the relationship between a balance and a chosen percentage explicit.',
    (v) => {
      const b = futureValue(n(v, 'principal'), n(v, 'monthly'), n(v, 'rate'), n(v, 'years') * 12);
      return res(
        money('Projected balance', b),
        money('Illustrative annual withdrawal', (b * n(v, 'withdrawal')) / 100),
        money('Illustrative monthly withdrawal', (b * n(v, 'withdrawal')) / 1200),
      );
    },
    'scenario',
  ),
  tool(
    'fuel-price-impact',
    'Fuel price impact',
    'Money',
    'Measure the effect of a pump-price change on your monthly driving budget.',
    [
      f('distance', 'Monthly distance', 1000, 0, 1e6, 'km'),
      f('consumption', 'Fuel consumption', 7, 0.1, 100, 'L/100 km'),
      f('price', 'Current price per litre', 1.7, 0, 1e5, 'currency'),
      f('newPrice', 'New price per litre', 1.9, 0, 1e5, 'currency'),
    ],
    'Litres = distance × L/100 km / 100. Monthly change = litres × (new price − old price).',
    'Constant distance and fuel efficiency. Includes fuel only; prices are user-entered and not a live feed.',
    '1,000 km at 7 L/100 km uses 70 L. A 0.20 per-litre rise adds 14 per month.',
    'Fuel costs depend on both price and consumption. Traffic, weather, speed and vehicle load may change actual efficiency. Use measured consumption for a more useful household estimate.',
    (v) => {
      const l = (n(v, 'distance') * n(v, 'consumption')) / 100;
      return res(
        money('Monthly change', l * (n(v, 'newPrice') - n(v, 'price'))),
        money('New monthly fuel cost', l * n(v, 'newPrice')),
        metric('Fuel used', l, 'L'),
      );
    },
    'scenario',
  ),
  tool(
    'electricity-cost',
    'Electricity cost',
    'Money',
    'Estimate the running cost of one appliance from its power and usage.',
    [
      f('watts', 'Power', 1000, 0, 1e7, 'W'),
      f('hours', 'Use per day', 4, 0, 24, 'hours'),
      f('days', 'Number of days', 30, 1, 366, 'days', 1),
      f('price', 'Price per kWh', 0.25, 0, 1e5, 'currency'),
    ],
    'Energy (kWh) = watts/1,000 × hours/day × days. Cost = energy × price/kWh.',
    'Constant power draw. Excludes standing charges, tiered tariffs, taxes and time-of-use differences.',
    'A 1,000 W appliance used four hours daily for 30 days consumes 120 kWh.',
    'The rating on an appliance may be its maximum draw rather than its continuous average. For cycling appliances such as refrigerators, use measured kWh or an appropriate average power.',
    (v) => {
      const k = (n(v, 'watts') / 1000) * n(v, 'hours') * n(v, 'days');
      return res(
        money('Estimated energy cost', k * n(v, 'price')),
        metric('Energy consumed', k, 'kWh'),
      );
    },
    'scenario',
    science,
  ),
  tool(
    'planet-weight',
    'Your weight on other worlds',
    'Space',
    'Compare gravitational force on the Moon, Mars and other planets.',
    [
      f('mass', 'Your mass', 70, 0.1, 1e5, 'kg'),
      sel('planet', 'Destination', 'Mars', [
        'Mercury',
        'Venus',
        'Moon',
        'Mars',
        'Jupiter',
        'Saturn',
        'Uranus',
        'Neptune',
      ]),
    ],
    'Weight force = mass × local gravitational acceleration. Earth-scale equivalent = force/9.80665.',
    'Rounded representative surface gravity; gas giants use a reference atmospheric level. Mass stays the same. Location, rotation and altitude affect gravity.',
    'A 70 kg mass at Mars gravity of 3.71 m/s² experiences about 259.7 N.',
    'Mass measures how much matter you have; weight measures a force. A bathroom scale on another world would need recalibration. Giant planets do not have a solid surface on which you could stand.',
    (v) => {
      const g: Record<string, number> = {
        Mercury: 3.7,
        Venus: 8.87,
        Moon: 1.62,
        Mars: 3.71,
        Jupiter: 24.79,
        Saturn: 10.44,
        Uranus: 8.69,
        Neptune: 11.15,
      };
      return res(
        metric('Weight force', n(v, 'mass') * g[String(v.planet)], 'N'),
        metric(
          'Earth-scale equivalent',
          (n(v, 'mass') * g[String(v.planet)]) / 9.80665,
          'kg-equivalent',
        ),
        metric('Unchanged mass', n(v, 'mass'), 'kg'),
      );
    },
    'calculation',
    nasa,
  ),
  tool(
    'space-travel-time',
    'Space travel time',
    'Space',
    'Turn an astronomical distance and constant speed into a journey time.',
    [
      f('distance', 'Distance', 384400, 0, 1e16, 'km'),
      f('speed', 'Constant speed', 11, 0.001, 299792.458, 'km/s'),
    ],
    'Travel time = distance/speed. Days = seconds/86,400.',
    'Straight-line, constant-speed estimate. No acceleration, orbital trajectory, gravity assists or relativistic clock effects.',
    '384,400 km at 11 km/s takes about 9.71 hours.',
    'Real spacecraft follow trajectories shaped by gravity, fuel constraints and moving destinations. This calculation is a scale comparison, not a mission design or arrival forecast.',
    (v) =>
      res(
        metric('Travel time', n(v, 'distance') / n(v, 'speed') / 3600, 'hours'),
        metric('Travel days', n(v, 'distance') / n(v, 'speed') / 86400, 'days'),
      ),
    'scenario',
    science,
  ),
  tool(
    'light-travel-time',
    'Light travel time',
    'Space',
    'See the signal delay across a chosen distance in space.',
    [f('distance', 'Distance', 149597870.7, 0, 1e18, 'km')],
    'Seconds = kilometres × 1,000 / 299,792,458.',
    'Vacuum, stationary endpoints and a straight path. Light travels more slowly through materials.',
    'One astronomical unit, 149,597,870.7 km, corresponds to about 499.00 seconds.',
    'Looking far into space also means looking back in time. Signal delay applies in both directions: a remote conversation has at least twice the one-way travel time before a reply can return.',
    (v) =>
      res(
        metric('One-way delay', (n(v, 'distance') * 1000) / C, 'seconds'),
        metric('Round-trip delay', (2 * n(v, 'distance') * 1000) / C, 'seconds'),
        metric('One-way delay', (n(v, 'distance') * 1000) / C / 60, 'minutes'),
      ),
    'calculation',
    science,
  ),
  tool(
    'sound-travel-time',
    'Sound & light delay',
    'Science',
    'Compare sound and light arrival times for the same distance.',
    [
      f('distance', 'Distance', 1000, 0, 1e9, 'm'),
      f('speed', 'Speed of sound assumption', 343, 1, 1e5, 'm/s'),
    ],
    'Sound delay = distance/sound speed. Light delay = distance/c.',
    'Default 343 m/s is an approximation for air near 20°C. Wind, temperature, humidity and medium affect propagation.',
    'At 343 m/s, sound takes about 2.92 seconds to travel 1 km.',
    'Sound is a pressure disturbance and needs a medium. Light can cross a vacuum. This distinction explains why distant thunder follows lightning without implying either event happened later.',
    (v) =>
      res(
        metric('Sound delay', n(v, 'distance') / n(v, 'speed'), 'seconds'),
        metric('Light delay', n(v, 'distance') / C, 'seconds', 6),
      ),
    'calculation',
    science,
  ),
  tool(
    'kinetic-energy',
    'Kinetic energy',
    'Science',
    'Explore how mass and speed affect energy of motion.',
    [f('mass', 'Mass', 1000, 0, 1e12, 'kg'), f('speed', 'Speed', 20, 0, 1e6, 'm/s')],
    'Classical kinetic energy = ½mv².',
    'Classical mechanics for speeds much smaller than light speed. No estimate of injury or collision safety.',
    'A 1,000 kg object at 20 m/s has 200,000 J of kinetic energy.',
    'Doubling speed quadruples kinetic energy, while doubling mass doubles it. Energy alone does not determine stopping distance: brakes, friction, terrain and the transfer of energy also matter.',
    (v) =>
      res(
        metric('Kinetic energy', 0.5 * n(v, 'mass') * n(v, 'speed') ** 2, 'J'),
        metric('Energy', (0.5 * n(v, 'mass') * n(v, 'speed') ** 2) / 3.6e6, 'kWh'),
      ),
    'calculation',
    science,
  ),
  tool(
    'earth-rotation',
    'What if Earth stopped spinning?',
    'What If',
    'Explore present-day surface rotation speed at different latitudes.',
    [f('latitude', 'Latitude', 0, -90, 90, 'degrees')],
    'Tangential speed = 2π × 6,378,137 × cos(latitude) / 86,164.0905 seconds.',
    'Spherical equatorial-radius approximation with a sidereal rotation period. Calculates existing rotation speed only; it does not predict disasters, survival or a physically possible stop.',
    'At the equator the surface moves at roughly 465 m/s; at the poles the rotational tangential speed tends to zero.',
    'An abrupt stop is an impossible boundary condition for a simple model. Air, oceans and solid ground do not all respond as one rigid body. The useful quantity here is the rotation speed before any hypothetical change.',
    (v) => {
      const s = (2 * Math.PI * 6378137 * Math.cos((n(v, 'latitude') * Math.PI) / 180)) / 86164.0905;
      return res(
        metric('Present rotation speed', s, 'm/s'),
        metric('Present rotation speed', s * 3.6, 'km/h'),
      );
    },
    'scenario',
    [
      {
        label: 'NASA: Earth fact sheet',
        url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html',
      },
    ],
  ),
  tool(
    'screen-time',
    'Lifetime screen time',
    'Life',
    'Put a daily screen-time habit into hours and days over a chosen period.',
    [f('hours', 'Screen time per day', 4, 0, 24, 'hours'), years],
    'Hours = daily hours × 365.2425 × years. Full days = hours/24.',
    'An average Gregorian year and an unchanged daily habit. Screen use can overlap with work, learning and social time.',
    'Four hours daily for ten years is about 14,609.7 hours, or 608.74 full days.',
    'The result is a measure of time, not a judgment about its value. Distinguish useful work or connection from activities you would prefer to reduce. Overlapping activities should not be added twice.',
    (v) =>
      res(
        metric('Total time', n(v, 'hours') * YEAR_DAYS * n(v, 'years'), 'hours'),
        metric('Equivalent full days', (n(v, 'hours') * YEAR_DAYS * n(v, 'years')) / 24, 'days'),
      ),
    'scenario',
  ),
  tool(
    'life-in-weeks',
    'Your life in weeks',
    'Life',
    'Visualize elapsed and remaining weeks within a lifespan you choose.',
    [
      f('age', 'Current age', 30, 0, 120, 'years', 1),
      f('lifespan', 'Illustrative lifespan', 85, 1, 130, 'years', 1),
    ],
    'Weeks = years × 365.2425 / 7. Remaining weeks = max(0, lifespan − age) × 365.2425/7.',
    'Illustrative lifespan, not a life-expectancy or medical prediction. Uses average years, not exact birth dates.',
    '30 average years are about 1,565 weeks.',
    'A lifespan assumption can make a long period easier to picture. It cannot tell you how long you will live. Change the horizon to explore a personal project or life stage instead of treating it as a deadline.',
    (v) => {
      if (n(v, 'lifespan') < n(v, 'age'))
        throw new Error('Choose a horizon at least as large as the current age.');
      return res(
        metric('Weeks elapsed', (n(v, 'age') * YEAR_DAYS) / 7, 'weeks', 0),
        metric(
          'Weeks to chosen horizon',
          ((n(v, 'lifespan') - n(v, 'age')) * YEAR_DAYS) / 7,
          'weeks',
          0,
        ),
      );
    },
    'scenario',
  ),
  tool(
    'sleep-time',
    'Time spent sleeping',
    'Life',
    'Translate your chosen sleep schedule into a longer-term time budget.',
    [f('hours', 'Sleep per night', 8, 0, 24, 'hours'), years],
    'Sleep hours = nightly hours × 365.2425 × years. Share of time = nightly hours/24.',
    'Constant nightly schedule. This is time accounting and gives no medical recommendation.',
    'Eight hours per night occupy one-third of a 24-hour day.',
    'Sleep is an essential part of life, not lost productivity. Use this calculation to understand a schedule; appropriate sleep needs vary by age and individual circumstances.',
    (v) =>
      res(
        metric('Total sleep', n(v, 'hours') * YEAR_DAYS * n(v, 'years'), 'hours'),
        metric('Share of the period', (n(v, 'hours') / 24) * 100, '%'),
      ),
    'scenario',
  ),
  tool(
    'commute-time',
    'Commuting time',
    'Life',
    'Calculate the time a regular round-trip commute takes each year.',
    [
      f('minutes', 'One-way commute', 30, 0, 720, 'minutes'),
      f('days', 'Commuting days per week', 5, 0, 7, 'days', 1),
      f('weeks', 'Commuting weeks per year', 48, 0, 53, 'weeks'),
    ],
    'Annual hours = one-way minutes × 2 × days/week × weeks/year / 60.',
    'Round trip has equal duration each way. Excludes extra journeys and unusual delays.',
    '30 minutes each way, five days a week for 48 weeks, totals 240 hours.',
    'Remote days, a different route or a change of working hours affect the total in different ways. Compare actual commuting weeks rather than assuming every week of the year has the same routine.',
    (v) =>
      res(
        metric(
          'Annual commute',
          (n(v, 'minutes') * 2 * n(v, 'days') * n(v, 'weeks')) / 60,
          'hours',
        ),
        metric(
          'Equivalent full days',
          (n(v, 'minutes') * 2 * n(v, 'days') * n(v, 'weeks')) / 1440,
          'days',
        ),
      ),
    'scenario',
  ),
  tool(
    'reading-time',
    'Reading time',
    'Life',
    'Estimate reading duration from word count and a pace you choose.',
    [
      f('words', 'Word count', 5000, 0, 1e8, 'words', 1),
      f('pace', 'Reading pace', 200, 1, 2000, 'words/min'),
    ],
    'Minutes = words / words per minute.',
    'An estimate using a constant chosen pace. Comprehension, language and text complexity affect reading speed.',
    '5,000 words at 200 words per minute take 25 minutes.',
    'Technical material often requires pauses, rereading and notes. For scheduling, start with a measured pace from a similar passage and allow extra time for understanding.',
    (v) =>
      res(
        metric('Reading time', n(v, 'words') / n(v, 'pace'), 'minutes'),
        metric('Reading time', n(v, 'words') / n(v, 'pace') / 60, 'hours'),
      ),
  ),
  tool(
    'study-planner',
    'Study time planner',
    'Education',
    'Turn a study target and deadline into a daily time allocation.',
    [
      f('hours', 'Total study hours', 80, 0, 1e5, 'hours'),
      f('days', 'Available study days', 30, 1, 3660, 'days', 1),
    ],
    'Daily minutes = total hours × 60 / available days.',
    'Distributes effort evenly across chosen study days; it does not predict exam results.',
    '80 hours across 30 days requires 160 minutes per study day.',
    'Leave room for revision and missed sessions when choosing the number of available days. Equal time allocation is a starting point; challenging topics may need a larger share.',
    (v) => {
      const m = (n(v, 'hours') * 60) / n(v, 'days');
      return {
        ...res(metric('Daily study', m, 'minutes'), metric('Daily study', m / 60, 'hours')),
        note:
          m > 1440
            ? 'The target exceeds 24 hours per day. Increase the available days or reduce the target.'
            : undefined,
      };
    },
  ),
  tool(
    'water-use',
    'Household water use',
    'Life',
    'Estimate the water used by a regularly running tap or shower.',
    [
      f('flow', 'Flow rate', 9, 0, 1000, 'L/min'),
      f('minutes', 'Minutes per use', 8, 0, 1440, 'minutes'),
      f('uses', 'Uses per day', 2, 0, 1000, 'uses'),
      f('days', 'Number of days', 30, 1, 366, 'days', 1),
    ],
    'Litres = flow rate × minutes per use × uses per day × days.',
    'A constant measured flow. Covers only this fixture, not total household water use.',
    '9 L/min for eight minutes twice daily for 30 days uses 4,320 L.',
    'You can measure a fixture by timing how long it takes to fill a container of known volume. A measured flow is usually more useful than assuming all showers or taps use the same amount.',
    (v) =>
      res(
        metric('Water used', n(v, 'flow') * n(v, 'minutes') * n(v, 'uses') * n(v, 'days'), 'L'),
        metric(
          'Water used',
          (n(v, 'flow') * n(v, 'minutes') * n(v, 'uses') * n(v, 'days')) / 1000,
          'm³',
        ),
      ),
    'scenario',
  ),
  tool(
    'percentage',
    'Percentage calculator',
    'Utilities',
    'Find a percentage of a number, including negative values.',
    [f('value', 'Number', 250, -1e12, 1e12), f('percent', 'Percentage', 15, -10000, 10000, '%')],
    'Result = number × percentage / 100.',
    'Arithmetic only. Percentage and percentage-point changes are different concepts.',
    '15% of 250 is 37.5.',
    'A percentage describes a fraction of a specified base. Always identify that base: a 20% increase followed by a 20% decrease does not return to the starting value.',
    (v) => res(metric('Result', (n(v, 'value') * n(v, 'percent')) / 100)),
  ),
  tool(
    'percentage-change',
    'Percentage change',
    'Utilities',
    'Measure the relative change from a positive starting value.',
    [f('old', 'Starting value', 80, 0.000001, 1e12), f('new', 'New value', 100, 0, 1e12)],
    'Change (%) = (new − old) / old × 100.',
    'The starting value must be positive. Relative changes from zero or negative baselines can be misleading and are not supported.',
    'A change from 80 to 100 is a 25% increase.',
    'Percentage change measures change relative to where you started. Reversing the comparison changes the denominator: going from 100 back to 80 is a 20% decrease.',
    (v) =>
      res(
        metric('Percentage change', ((n(v, 'new') - n(v, 'old')) / n(v, 'old')) * 100, '%'),
        metric('Absolute change', n(v, 'new') - n(v, 'old')),
      ),
  ),
  tool(
    'discount',
    'Discount calculator',
    'Utilities',
    'Calculate the final price after a discount and a tax applied afterward.',
    [
      f('price', 'Original price', 100, 0, 1e12, 'currency'),
      f('discount', 'Discount', 20, 0, 100, '%'),
      f('tax', 'Tax on discounted price', 0, 0, 100, '%'),
    ],
    'Discounted price = price × (1−discount/100). Final price = discounted price × (1+tax/100).',
    'Tax is applied after the discount. Excludes shipping and local rules on taxable bases.',
    '100 with a 20% discount and 10% tax becomes 88.',
    'Some displayed prices already include tax. Enter zero tax in that case to avoid adding it twice. A large discount is meaningful only relative to a genuine original price.',
    (v) => {
      const p = n(v, 'price') * (1 - n(v, 'discount') / 100);
      return res(
        money('Final price', p * (1 + n(v, 'tax') / 100)),
        money('Discount saved', n(v, 'price') - p),
        money('Tax', (p * n(v, 'tax')) / 100),
      );
    },
    'calculation',
  ),
  tool(
    'temperature',
    'Temperature converter',
    'Utilities',
    'Convert Celsius to Fahrenheit and kelvin.',
    [f('celsius', 'Celsius', 20, -273.15, 1e9, '°C')],
    'Fahrenheit = Celsius × 9/5 + 32. Kelvin = Celsius + 273.15.',
    'Values below absolute zero are rejected. Celsius and kelvin temperature differences have the same size.',
    '20°C equals 68°F and 293.15 K.',
    'Temperature scales differ in both their zero points and degree sizes. Convert absolute temperatures with the full formulas; a temperature difference uses the scale factor alone.',
    (v) =>
      res(
        metric('Fahrenheit', (n(v, 'celsius') * 9) / 5 + 32, '°F'),
        metric('Kelvin', n(v, 'celsius') + 273.15, 'K'),
      ),
    'calculation',
    science,
  ),
  tool(
    'unit-converter',
    'Length converter',
    'Utilities',
    'Convert a distance among metres, kilometres, miles, feet and inches.',
    [
      f('value', 'Distance', 1, 0, 1e12),
      sel('unit', 'Input unit', 'km', ['m', 'km', 'mi', 'ft', 'in']),
    ],
    'Convert the input to metres using exact factors, then divide by each output factor. 1 inch = 0.0254 m; 1 mile = 1,609.344 m.',
    'International foot and statute mile. Nautical miles and historical survey feet are separate units.',
    'One mile equals exactly 1.609344 km.',
    'Choose units according to the task. The distinction between statute and nautical miles matters in travel, and older land surveys can use a different foot definition.',
    (v) => {
      const units: Record<string, number> = {
          m: 1,
          km: 1000,
          mi: 1609.344,
          ft: 0.3048,
          in: 0.0254,
        },
        m = n(v, 'value') * units[String(v.unit)];
      return res(...Object.entries(units).map(([unit, fac]) => metric(unit, m / fac, unit, 5)));
    },
    'calculation',
    science,
  ),
  tool(
    'date-difference',
    'Date difference',
    'Utilities',
    'Count elapsed calendar days between two dates without daylight-saving errors.',
    [dt('start', 'Start date', '2026-01-01'), dt('end', 'End date', '2027-01-01')],
    'Convert both dates to UTC midnight and divide their difference by 86,400,000 milliseconds.',
    'Exclusive elapsed-day difference. Time-of-day, time zones and inclusive event counting are not included. End must not precede start.',
    'From 1 January 2026 to 1 January 2027 is 365 days.',
    'An event that begins and ends on the same date has zero elapsed days in this convention. If you need inclusive dates for attendance or booking rules, add one only when that rule applies.',
    (v) => {
      const d = (+strictDate(String(v.end)) - +strictDate(String(v.start))) / 86400000;
      if (d < 0) throw new Error('End date must not precede start date.');
      return res(metric('Elapsed days', d, 'days', 0), metric('Elapsed weeks', d / 7, 'weeks'));
    },
  ),
  tool(
    'age-calculator',
    'Age calculator',
    'Utilities',
    'Find completed years and elapsed days between a birth date and a chosen date.',
    [dt('birth', 'Birth date', '1996-06-15'), dt('asof', 'Age on date', '2026-11-30')],
    'Subtract calendar years and subtract one if the birthday has not occurred in the comparison year. Elapsed days use UTC dates.',
    'For a 29 February birth, the anniversary falls on 1 March in non-leap years in this calculation. Legal definitions may differ.',
    'Someone born on 15 June 1996 is 30 completed years old on 30 November 2026.',
    'Completed years count anniversaries rather than dividing days by 365. A separate day count is useful for comparing intervals, but does not replace age rules used by a specific institution.',
    (v) => {
      const a = calendarAge(String(v.birth), String(v.asof));
      return res(
        metric('Completed age', a.years, 'years', 0),
        metric('Elapsed days', a.days, 'days', 0),
      );
    },
  ),
  tool(
    'speed-distance-time',
    'Journey duration',
    'Travel',
    'Calculate a constant-speed journey time from distance and average speed.',
    [
      f('distance', 'Distance', 300, 0, 1e9, 'km'),
      f('speed', 'Average speed', 80, 0.001, 1e6, 'km/h'),
    ],
    'Time in hours = distance in kilometres / average speed in kilometres per hour.',
    'No traffic forecast, stops, route planning or changing speed. Use a realistic trip-average speed.',
    '300 km at an average 80 km/h takes 3.75 hours.',
    'Average speed over a whole trip is total distance divided by total time. It is not generally the simple average of speeds on segments of different lengths or durations.',
    (v) =>
      res(
        metric('Travel time', n(v, 'distance') / n(v, 'speed'), 'hours'),
        metric('Travel time', (n(v, 'distance') / n(v, 'speed')) * 60, 'minutes'),
      ),
    'scenario',
  ),
  tool(
    'fuel-efficiency',
    'Fuel efficiency',
    'Travel',
    'Convert measured fuel consumption to L/100 km and US or imperial mpg.',
    [
      f('distance', 'Distance driven', 500, 0.01, 1e8, 'km'),
      f('litres', 'Fuel consumed', 35, 0.001, 1e7, 'L'),
    ],
    'L/100 km = litres/distance ×100. US mpg = 235.214583 / (L/100 km); imperial mpg = 282.480936 / (L/100 km).',
    'US and imperial gallons differ. Results use measured distance and fuel, not manufacturer test cycles.',
    '500 km on 35 L gives 7 L/100 km, about 33.60 US mpg.',
    'Measure over several fill-ups for a more representative result. A single partial refill, different pump cut-off point or changing driving conditions can distort a short sample.',
    (v) => {
      const c = (n(v, 'litres') / n(v, 'distance')) * 100;
      return res(
        metric('Consumption', c, 'L/100 km'),
        metric('US fuel economy', 235.214583 / c, 'mpg US'),
        metric('Imperial fuel economy', 282.480936 / c, 'mpg imperial'),
      );
    },
  ),
  tool(
    'rectangle-area',
    'Rectangle area & perimeter',
    'Education',
    'Calculate the area and boundary length of a rectangle.',
    [f('length', 'Length', 5, 0, 1e9, 'm'), f('width', 'Width', 3, 0, 1e9, 'm')],
    'Area = length × width. Perimeter = 2 × (length + width).',
    'Flat rectangular geometry and consistent units. Does not include allowances for cuts, waste or uneven surfaces.',
    'A rectangle 5 m long and 3 m wide has an area of 15 m² and perimeter of 16 m.',
    'Area and perimeter answer different questions. Flooring depends on area, while a border depends on perimeter. Two shapes can have the same area but different boundary lengths.',
    (v) =>
      res(
        metric('Area', n(v, 'length') * n(v, 'width'), 'm²'),
        metric('Perimeter', 2 * (n(v, 'length') + n(v, 'width')), 'm'),
      ),
  ),
  tool(
    'cylinder-volume',
    'Cylinder volume',
    'Education',
    'Calculate the internal volume of a right circular cylinder.',
    [f('radius', 'Radius', 1, 0, 1e6, 'm'), f('height', 'Height', 2, 0, 1e6, 'm')],
    'Volume = π × radius² × height. Litres = cubic metres × 1,000.',
    'Right circular cylinder. Use internal dimensions for capacity; wall thickness and headspace are excluded.',
    'A cylinder with radius 1 m and height 2 m holds 2π m³, approximately 6,283.19 litres.',
    'Radius is half the diameter. Because it is squared, doubling the radius quadruples the volume at a fixed height. Small measurement errors in radius can materially affect capacity estimates.',
    (v) => {
      const vol = Math.PI * n(v, 'radius') ** 2 * n(v, 'height');
      return res(metric('Volume', vol, 'm³'), metric('Capacity', vol * 1000, 'L'));
    },
  ),
  tool(
    'weighted-grade',
    'Weighted grade',
    'Education',
    'Combine coursework and exam scores using an explicit weighting.',
    [
      f('course', 'Coursework score', 80, 0, 100, '%'),
      f('exam', 'Exam score', 70, 0, 100, '%'),
      f('weight', 'Exam weight', 60, 0, 100, '%'),
    ],
    'Final score = coursework × (1−exam weight/100) + exam × exam weight/100.',
    'Two components on the same 0–100 scale. No institutional letter-grade or GPA equivalence is assumed.',
    '80% coursework and 70% exam with an exam weight of 60% gives 74%.',
    'Institutional policies can include minimum exam marks, rounding rules and additional components. Check those rules before interpreting the arithmetic result as a passing or final grade.',
    (v) =>
      res(
        metric(
          'Weighted result',
          n(v, 'course') * (1 - n(v, 'weight') / 100) + (n(v, 'exam') * n(v, 'weight')) / 100,
          '%',
        ),
      ),
  ),
  tool(
    'work-time',
    'Work hours & pay',
    'Life',
    'Calculate net working time and gross pay from a shift and unpaid breaks.',
    [
      f('hours', 'Shift length', 8, 0, 24, 'hours'),
      f('break', 'Unpaid break', 30, 0, 1440, 'minutes'),
      f('days', 'Number of shifts', 20, 0, 366, 'shifts', 1),
      f('rate', 'Hourly pay', 15, 0, 1e6, 'currency'),
    ],
    'Paid hours = (shift hours − unpaid break minutes/60) × shifts. Gross pay = paid hours × hourly pay.',
    'No overtime rules, taxes, benefits or labor-law interpretation. Break cannot exceed shift length.',
    'Twenty eight-hour shifts with a 30-minute unpaid break produce 150 paid hours.',
    'Gross pay is the amount before deductions. Actual payroll depends on local overtime, holiday and break rules, so treat this as a transparent arithmetic estimate for the schedule you enter.',
    (v) => {
      const h = n(v, 'hours') - n(v, 'break') / 60;
      if (h < 0) throw new Error('Unpaid break cannot exceed the shift.');
      return res(
        metric('Paid hours', h * n(v, 'days'), 'hours'),
        money('Gross pay', h * n(v, 'days') * n(v, 'rate')),
      );
    },
  ),
  tool(
    'cricket-net-run-rate',
    'Cricket net run rate',
    'Sports',
    'Calculate an aggregate run-rate difference using competition-adjusted overs.',
    [
      f('runsFor', 'Runs scored', 180, 0, 1e7, 'runs', 1),
      f('oversFor', 'Overs faced (overs.balls)', 20, 0.1, 10000, 'overs', 0.1),
      f('runsAgainst', 'Runs conceded', 160, 0, 1e7, 'runs', 1),
      f('oversAgainst', 'Overs bowled (overs.balls)', 20, 0.1, 10000, 'overs', 0.1),
    ],
    'NRR = runs scored/(balls faced/6) − runs conceded/(balls bowled/6). The decimal digit represents balls, not tenths of an over.',
    'Enter full allotted overs for an all-out innings when competition rules require it. DLS, forfeits and no-results need rule-specific adjustments before entry. Not an automatic official standings engine.',
    '180/20 overs against 160/20 overs gives +1.000. 19.3 overs means 117 balls.',
    'For a tournament aggregate, add the relevant runs and adjusted balls first. Averaging match NRRs is generally wrong. Always consult the tournament’s playing conditions for interrupted or all-out innings.',
    (v) => {
      const a = cricketBalls(n(v, 'oversFor')),
        b = cricketBalls(n(v, 'oversAgainst'));
      if (a === 0 || b === 0) throw new Error('At least one ball is required for both sides.');
      return res(
        metric(
          'Net run rate',
          n(v, 'runsFor') / (a / 6) - n(v, 'runsAgainst') / (b / 6),
          'runs/over',
          3,
        ),
        metric('Scoring rate', n(v, 'runsFor') / (a / 6), 'runs/over', 3),
        metric('Conceding rate', n(v, 'runsAgainst') / (b / 6), 'runs/over', 3),
      );
    },
  ),
];
export const bySlug = new Map(tools.map((t) => [t.slug, t]));
export function defaults(t: Tool): InputValues {
  return Object.fromEntries(t.fields.map((f) => [f.key, f.value]));
}
export function calculate(t: Tool, values: InputValues): Result {
  const parsed: InputValues = {};
  for (const field of t.fields) {
    const value = values[field.key];
    if (value === undefined || value === null || value === '')
      throw new Error(`Enter ${field.label.toLowerCase()}.`);
    if (field.type === 'date') {
      strictDate(String(value));
      parsed[field.key] = String(value);
    } else if (field.type === 'select') {
      if (!field.options?.some((x) => x.value === String(value)))
        throw new Error(`Choose a valid ${field.label.toLowerCase()}.`);
      parsed[field.key] = String(value);
    } else {
      const num = Number(value);
      if (!Number.isFinite(num) || num < (field.min ?? -Infinity) || num > (field.max ?? Infinity))
        throw new Error(`${field.label} must be between ${field.min} and ${field.max}.`);
      if (field.step === 1 && !Number.isInteger(num))
        throw new Error(`${field.label} must be a whole number.`);
      parsed[field.key] = num;
    }
  }
  const output = t.calculate(parsed);
  if (
    output.metrics.some((m) => !Number.isFinite(m.value)) ||
    output.series?.some((p) => !Number.isFinite(p.value))
  )
    throw new Error('These inputs exceed the supported numeric range.');
  return output;
}
