"use client";

import { Calculator } from "lucide-react";
import { useMemo, useState } from "react";

export default function FinanceCalc() {
  const [principal, setPrincipal] = useState(10000);
  const [annualRate, setAnnualRate] = useState(8);
  const [years, setYears] = useState(5);

  const stats = useMemo(() => {
    const r = annualRate / 100;
    const compoundTotal = principal * Math.pow(1 + r, years);
    const compoundGain = compoundTotal - principal;

    const monthlyRate = r / 12;
    const months = Math.max(1, years * 12);
    const emi =
      monthlyRate > 0
        ? (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
          (Math.pow(1 + monthlyRate, months) - 1)
        : principal / months;
    const loanTotal = emi * months;

    return {
      compoundTotal: compoundTotal.toLocaleString(undefined, { maximumFractionDigits: 2 }),
      compoundGain: compoundGain.toLocaleString(undefined, { maximumFractionDigits: 2 }),
      emi: emi.toLocaleString(undefined, { maximumFractionDigits: 2 }),
      loanInterest: (loanTotal - principal).toLocaleString(undefined, { maximumFractionDigits: 2 }),
    };
  }, [principal, annualRate, years]);

  return (
    <div className="studio-card space-y-6 rounded-3xl p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Principal Amount", val: principal, set: setPrincipal },
          { label: "Annual Rate (%)", val: annualRate, set: setAnnualRate },
          { label: "Duration (Years)", val: years, set: setYears },
        ].map((f) => (
          <div key={f.label} className="space-y-1.5 text-xs">
            <label className="font-semibold text-[var(--text-primary)]">{f.label}</label>
            <input
              type="number"
              min={0}
              value={f.val}
              onChange={(e) => f.set(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs font-bold"
            />
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Compound Future Value", val: stats.compoundTotal },
          { label: "Compound Interest Earned", val: stats.compoundGain },
          { label: "Monthly Loan EMI", val: stats.emi },
          { label: "Total Loan Interest", val: stats.loanInterest },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
              <Calculator className="size-3.5 text-[var(--accent)]" />
              <span>{card.label}</span>
            </div>
            <p className="mt-2 font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--text-primary)]">
              {card.val}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
