"use client";

import { Odometer } from "@/components/MotionControls";

import { Minus, Plus } from "lucide-react";
import type { ComponentProps, CSSProperties } from "react";

// Keep the native input and its keyboard, bounds, focus, and form semantics.
type StepProps = Omit<ComponentProps<"input">, "value" | "onChange" | "type" | "min" | "max"> & {
  label: string; value: number; min: number; max: number; update: (next: number) => void;
};

export function DimensionField({ label, value, min, max, update, ...props }: StepProps) {
  return <div className="wb-stepper">
    <input {...props} type="number" min={min} max={max} value={value}
      onChange={event => update(Number(event.target.value) || min)} />
    <button type="button" aria-label={"Decrease " + label} disabled={value <= min || props.disabled}
      onClick={() => update(Math.max(min, value - 1))}><Minus size={15}/></button>
    <button type="button" aria-label={"Increase " + label} disabled={value >= max || props.disabled}
      onClick={() => update(Math.min(max, value + 1))}><Plus size={15}/></button>
  </div>;
}

export function Level({ value, min = 0, max = 100, style, ...props }: ComponentProps<"input">) {
  const span = Number(max) - Number(min);
  const ratio = span > 0 && Number.isFinite(Number(value)) ? Math.max(0, Math.min(1, (Number(value) - Number(min)) / span)) : 0;
  return <input {...props} type="range" value={value} min={min} max={max}
    style={{ ...style, "--filled": ratio * 100 + "%" } as CSSProperties} />;
}

export function Metric({ value }: { value: number }) {
  return <span className="wb-metric"><Odometer value={value} /></span>;
}
