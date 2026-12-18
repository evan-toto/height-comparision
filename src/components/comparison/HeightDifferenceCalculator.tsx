"use client";

import { useMemo, useState } from "react";
import { LENGTH_UNITS, formatFeetInches, formatLength, parseLengthInput } from "@/lib/comparison/units";
import type { LengthUnit } from "@/types/content";
import { track } from "@/lib/analytics/track";

interface FieldProps {
  id: string;
  label: string;
  value: string;
  unit: LengthUnit;
  onValue: (v: string) => void;
  onUnit: (u: LengthUnit) => void;
  placeholder: string;
}

function HeightField({ id, label, value, unit, onValue, onUnit, placeholder }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-500">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          className="field"
          inputMode="decimal"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onValue(e.target.value)}
        />
        <select
          className="field w-[92px] shrink-0"
          value={unit}
          onChange={(e) => onUnit(e.target.value as LengthUnit)}
          aria-label={`${label} unit`}
        >
          {LENGTH_UNITS.map((u) => (
            <option key={u} value={u}>{u}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function HeightDifferenceCalculator() {
  const [aValue, setAValue] = useState("180");
  const [aUnit, setAUnit] = useState<LengthUnit>("cm");
  const [bValue, setBValue] = useState("165");
  const [bUnit, setBUnit] = useState<LengthUnit>("cm");
  const [copied, setCopied] = useState(false);

  const aCm = parseLengthInput(aValue, aUnit);
  const bCm = parseLengthInput(bValue, bUnit);

  const result = useMemo(() => {
    if (aCm === null || bCm === null) return null;
    const diff = Math.abs(aCm - bCm);
    const taller = aCm >= bCm ? "A" : "B";
    const ratio = Math.max(aCm, bCm) / Math.min(aCm, bCm);
    const percent = (diff / Math.min(aCm, bCm)) * 100;
    return { diff, taller, ratio, percent };
  }, [aCm, bCm]);

  const maxCm = Math.max(aCm ?? 0, bCm ?? 0, 1);

  return (
    <div className="card p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <HeightField
          id="height-a" label="Person A" value={aValue} unit={aUnit}
          onValue={setAValue} onUnit={setAUnit} placeholder="e.g. 180"
        />
        <HeightField
          id="height-b" label="Person B" value={bValue} unit={bUnit}
          onValue={setBValue} onUnit={setBUnit} placeholder="e.g. 5 ft"
        />
      </div>

      {result && aCm && bCm ? (
        <>
          <div className="mt-6 rounded-xl bg-ink-50 p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-ink-400">Difference</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight text-ink-900">
              {formatLength(result.diff, "cm")}
              <span className="ml-2 text-base font-semibold text-ink-500">
                ({formatFeetInches(result.diff)})
              </span>
            </p>
            <p className="mt-1 text-sm text-ink-600">
              Person {result.taller} is taller. That is {result.percent.toFixed(1)}% more height, a ratio of{" "}
              {result.ratio.toFixed(2)} : 1.
            </p>
          </div>

          <div className="mt-5 space-y-3">
            {[
              { label: "Person A", cm: aCm, color: "#1d4ed8" },
              { label: "Person B", cm: bCm, color: "#0f766e" },
            ].map((row) => (
              <div key={row.label}>
                <div className="mb-1 flex items-baseline justify-between text-xs">
                  <span className="font-semibold text-ink-600">{row.label}</span>
                  <span className="text-ink-500">
                    {formatLength(row.cm, "cm")} · {formatFeetInches(row.cm)}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-ink-100">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(4, (row.cm / maxCm) * 100)}%`, backgroundColor: row.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-outline mt-5"
            onClick={async () => {
              const text = `${formatLength(result.diff, "cm")} (${formatFeetInches(result.diff)}) difference, ${result.percent.toFixed(1)}% · Person ${result.taller} taller`;
              try {
                await navigator.clipboard.writeText(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
                track("difference_calculated", {
                  diff_cm: Math.round(result.diff),
                  unit_a: aUnit,
                  unit_b: bUnit,
                });
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? "Result copied" : "Copy result"}
          </button>
        </>
      ) : (
        <p className="mt-6 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Enter a positive height in both fields. Accepted range is 1 cm to 1,000 m, in cm, m, mm, feet or inches.
        </p>
      )}
    </div>
  );
}
