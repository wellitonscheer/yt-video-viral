// Minimal asserts, no dependencies. Each suite accumulates `cases`, which the runner prints.

function j(v) {
  if (typeof v === 'string') return JSON.stringify(v);
  try { return JSON.stringify(v); } catch { return String(v); }
}

export function createSuite() {
  const cases = [];
  const t = {
    eq(actual, expected, label) {
      const ok = Object.is(actual, expected);
      cases.push({ ok, label, detail: ok ? '' : `expected ${j(expected)}, got ${j(actual)}` });
    },
    ok(cond, label) {
      cases.push({ ok: !!cond, label, detail: cond ? '' : 'expected truthy, got falsy' });
    },
  };
  return { t, cases };
}
