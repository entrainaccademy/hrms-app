const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const lines = (a) => (Array.isArray(a) ? a.map((i) => [String(i.name || 'Item'), Number(i.amount) || 0]) : []);

// Turns an API payslip into what the Salary screen shows. All amounts come from the server.
export function parsePayslip(p) {
  const m = Number(p.month), y = Number(p.year);
  const lop = Number(p.lopAmount) || 0, lopDays = Number(p.lopDays) || 0;
  return {
    id: p._id,
    year: y, month: m,
    label: `${NAMES[m - 1] || m} ${y}`,
    short: `${(NAMES[m - 1] || String(m)).slice(0, 3)} ${String(y).slice(2)}`,
    earnings: lines(p.earnings),
    // The server includes loss of pay in the total deductions, so it is listed as its own row here.
    deductionItems: [...lines(p.deductions), ...(lop > 0 ? [[`Loss of pay (${lopDays} ${lopDays === 1 ? 'day' : 'days'})`, lop]] : [])],
    gross: Number(p.grossEarnings) || 0,
    deductions: Number(p.totalDeductions) || 0,
    net: Number(p.netPay) || 0,
    lopDays,
    publishedAt: p.publishedAt ? new Date(p.publishedAt) : null,
  };
}

export const sortPayslips = (list) => [...list].sort((a, b) => b.year - a.year || b.month - a.month);
