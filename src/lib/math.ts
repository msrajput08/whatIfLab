export const C = 299792458;
export const YEAR_DAYS = 365.2425;
export function loanPayment(principal: number, annualPercent: number, months: number) {
  const r = annualPercent / 1200;
  return r === 0 ? principal / months : (principal * r) / -Math.expm1(-months * Math.log1p(r));
}
export function futureValue(
  principal: number,
  monthly: number,
  annualPercent: number,
  months: number,
) {
  const r = annualPercent / 1200;
  return r === 0
    ? principal + monthly * months
    : principal * (1 + r) ** months + (monthly * Math.expm1(months * Math.log1p(r))) / r;
}
export function strictDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Enter a valid calendar date.');
  const d = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== value)
    throw new Error('Enter a valid calendar date.');
  return d;
}
export function cricketBalls(value: number) {
  const overs = Math.floor(value),
    balls = Math.round((value - overs) * 10);
  if (balls > 5 || Math.abs(value * 10 - Math.round(value * 10)) > 1e-8)
    throw new Error('Use overs.ball notation: the digit after the decimal must be 0–5.');
  return overs * 6 + balls;
}
export function calendarAge(start: string, end: string) {
  const a = strictDate(start),
    b = strictDate(end);
  if (b < a) throw new Error('The comparison date must be on or after the birth date.');
  let years = b.getUTCFullYear() - a.getUTCFullYear();
  if (
    b.getUTCMonth() < a.getUTCMonth() ||
    (b.getUTCMonth() === a.getUTCMonth() && b.getUTCDate() < a.getUTCDate())
  )
    years--;
  return { years, days: (+b - +a) / 86400000 };
}
export function escapeHtml(s: unknown) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}
