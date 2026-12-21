export const levels = ['Low', 'Moderate', 'High', 'Critical'];
export const sequence = ['Assigned', 'Acknowledged', 'Investigating', 'In progress', 'Awaiting verification', 'Resolved', 'Closed'];

export function check(condition, message = 'Invalid input', status = 400) {
  if (!condition) throw Object.assign(new Error(message), {status});
}

export function field(value, min = 1, max = 500) {
  check(typeof value === 'string' && value.trim().length >= min && value.length <= max);
  return value.trim();
}

export function priority(row, votes, now, affected=0, hazard=null) {
  const days = Math.max(0, Math.floor((now - row.created) / 86400000));
  const support = Math.min(2, Math.floor(votes.reduce((n,v) => n + v.level + 1, 0) / 8));
  const age = Math.min(2, Math.floor(days / 7));
  const impact = affected>=5 ? 1 : 0;
  const score = hazard?3:Math.min(3, row.level + support + age + impact);
  return {priority: levels[score], reason: (hazard?'Safety flag · '+hazard+' · ':'')+'Reported ' + levels[row.level] +
    ' · verified support +' + support + ' · age +' + age + ' · affected +' + impact};
}

// One fiscal-year scheme snapshot. Amounts in whole PKR, quantities in BOQ units.
export function assess(p) {
  const amounts = ['original','approved','revised','released','committed','spent','advance'];
  for (const key of amounts) check(Number.isSafeInteger(p[key]) && p[key] >= 0, 'Invalid '+key);
  check(p.approved > 0 && p.advance <= p.spent);
  check(Array.isArray(p.items) && p.items.length && p.items.length <= 100);
  let weight = 0, physical = 0;
  const names = new Set();
  const items = p.items.map(i => {
    check(i && Number.isInteger(i.weight) && i.weight > 0 && i.target > 0 &&
      Number.isFinite(i.target) && Number.isFinite(i.verified) && i.verified >= 0 && i.verified <= i.target);
    const name = field(i.name);
    check(!names.has(name));
    names.add(name);
    weight += i.weight;
    physical += i.weight * (i.verified / i.target);
    return {name, unit:field(i.unit), record:field(i.record), weight:i.weight, target:i.target, verified:i.verified};
  });
  check(weight === 100, 'Weights must total 100');
  const alerts = [];
  if (p.spent > p.released) alerts.push('Spend exceeds releases');
  if (p.spent > p.revised) alerts.push('Spend exceeds revised budget');
  if (p.committed > p.revised-p.spent) alerts.push('Outstanding commitments exceed unspent revised provision');
  if ((p.spent - p.advance) / p.approved * 100 - physical > 15) alerts.push('Review payment schedule and measurements');
  return {...Object.fromEntries(amounts.map(k=>[k,p[k]])),items,physical,
    financial:p.spent / p.approved * 100, remaining:p.released-p.spent, alerts};
}
