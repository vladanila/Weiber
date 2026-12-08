export type UnitDimensionId =
  | "length"
  | "data"
  | "css"
  | "mass"
  | "temperature"
  | "time"
  | "speed";

export interface UnitDefinition {
  id: string;
  label: string;
  symbol: string;
  toBase: (val: number, ctx: UnitContext) => number;
  fromBase: (baseVal: number, ctx: UnitContext) => number;
}

export interface UnitDimension {
  id: UnitDimensionId;
  name: string;
  defaultUnitId: string;
  defaultValue: string;
  units: UnitDefinition[];
}

export interface UnitContext {
  rootFontPx: number;
  viewportWidthPx: number;
  viewportHeightPx: number;
}

function linearUnit(
  id: string,
  label: string,
  symbol: string,
  factorToBase: number
): UnitDefinition {
  return {
    id,
    label,
    symbol,
    toBase: (v) => v * factorToBase,
    fromBase: (b) => b / factorToBase,
  };
}

export const UNIT_DIMENSIONS: UnitDimension[] = [
  {
    id: "length",
    name: "Length",
    defaultUnitId: "m",
    defaultValue: "100",
    units: [
      linearUnit("mm", "Millimeter", "mm", 0.001),
      linearUnit("cm", "Centimeter", "cm", 0.01),
      linearUnit("m", "Meter", "m", 1),
      linearUnit("km", "Kilometer", "km", 1000),
      linearUnit("in", "Inch", "in", 0.0254),
      linearUnit("ft", "Foot", "ft", 0.3048),
      linearUnit("yd", "Yard", "yd", 0.9144),
      linearUnit("mi", "Mile", "mi", 1609.344),
      linearUnit("nmi", "Nautical Mile", "nmi", 1852),
    ],
  },
  {
    id: "data",
    name: "Data & Storage",
    defaultUnitId: "MB",
    defaultValue: "25",
    units: [
      linearUnit("bit", "Bit", "bit", 0.125),
      linearUnit("B", "Byte", "B", 1),
      linearUnit("KB", "Kilobyte (SI)", "KB", 1e3),
      linearUnit("MB", "Megabyte (SI)", "MB", 1e6),
      linearUnit("GB", "Gigabyte (SI)", "GB", 1e9),
      linearUnit("TB", "Terabyte (SI)", "TB", 1e12),
      linearUnit("KiB", "Kibibyte (Binary)", "KiB", 1024),
      linearUnit("MiB", "Mebibyte (Binary)", "MiB", 1024 ** 2),
      linearUnit("GiB", "Gibibyte (Binary)", "GiB", 1024 ** 3),
      linearUnit("TiB", "Tebibyte (Binary)", "TiB", 1024 ** 4),
    ],
  },
  {
    id: "css",
    name: "CSS & Type",
    defaultUnitId: "px",
    defaultValue: "24",
    units: [
      linearUnit("px", "Pixels", "px", 1),
      {
        id: "rem",
        label: "Root EM",
        symbol: "rem",
        toBase: (v, ctx) => v * ctx.rootFontPx,
        fromBase: (b, ctx) => b / ctx.rootFontPx,
      },
      {
        id: "em",
        label: "Relative EM",
        symbol: "em",
        toBase: (v, ctx) => v * ctx.rootFontPx,
        fromBase: (b, ctx) => b / ctx.rootFontPx,
      },
      linearUnit("pt", "Print Point", "pt", 96 / 72),
      linearUnit("pc", "Pica", "pc", 16),
      {
        id: "vw",
        label: "Viewport Width",
        symbol: "vw",
        toBase: (v, ctx) => (v / 100) * ctx.viewportWidthPx,
        fromBase: (b, ctx) => (b / ctx.viewportWidthPx) * 100,
      },
      {
        id: "vh",
        label: "Viewport Height",
        symbol: "vh",
        toBase: (v, ctx) => (v / 100) * ctx.viewportHeightPx,
        fromBase: (b, ctx) => (b / ctx.viewportHeightPx) * 100,
      },
    ],
  },
  {
    id: "mass",
    name: "Mass",
    defaultUnitId: "kg",
    defaultValue: "10",
    units: [
      linearUnit("mg", "Milligram", "mg", 0.000001),
      linearUnit("g", "Gram", "g", 0.001),
      linearUnit("kg", "Kilogram", "kg", 1),
      linearUnit("t", "Metric Tonne", "t", 1000),
      linearUnit("oz", "Ounce", "oz", 0.028349523125),
      linearUnit("lb", "Pound", "lb", 0.45359237),
      linearUnit("st", "Stone", "st", 6.35029318),
    ],
  },
  {
    id: "temperature",
    name: "Temperature",
    defaultUnitId: "C",
    defaultValue: "25",
    units: [
      {
        id: "C",
        label: "Celsius",
        symbol: "°C",
        toBase: (v) => v,
        fromBase: (b) => b,
      },
      {
        id: "F",
        label: "Fahrenheit",
        symbol: "°F",
        toBase: (v) => ((v - 32) * 5) / 9,
        fromBase: (b) => (b * 9) / 5 + 32,
      },
      {
        id: "K",
        label: "Kelvin",
        symbol: "K",
        toBase: (v) => v - 273.15,
        fromBase: (b) => b + 273.15,
      },
    ],
  },
  {
    id: "time",
    name: "Time",
    defaultUnitId: "min",
    defaultValue: "90",
    units: [
      linearUnit("ms", "Millisecond", "ms", 0.001),
      linearUnit("s", "Second", "s", 1),
      linearUnit("min", "Minute", "min", 60),
      linearUnit("hr", "Hour", "hr", 3600),
      linearUnit("day", "Day", "d", 86400),
      linearUnit("wk", "Week", "wk", 604800),
    ],
  },
  {
    id: "speed",
    name: "Speed",
    defaultUnitId: "kmh",
    defaultValue: "100",
    units: [
      linearUnit("ms", "Meters / sec", "m/s", 1),
      linearUnit("kmh", "Kilometers / hr", "km/h", 1 / 3.6),
      linearUnit("mph", "Miles / hr", "mph", 0.44704),
      linearUnit("kn", "Knots", "kn", 0.5144444444),
    ],
  },
];

export function formatConvertedNumber(
  num: number,
  precision: "auto" | 2 | 4 | 6
): string {
  if (!Number.isFinite(num)) return "—";
  if (Math.abs(num) < 1e-12) return "0";
  if (precision === "auto") {
    if (Math.abs(num) >= 1e9 || Math.abs(num) < 1e-5) {
      return num.toExponential(4);
    }
    return Number(num.toPrecision(7)).toString();
  }
  return Number(num.toFixed(precision)).toString();
}
