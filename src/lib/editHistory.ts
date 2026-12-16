export type HistoryState<T> = {
  past: T[]; current: T; future: T[]; group?: string; at?: number;
};

export function startHistory<T>(current: T): HistoryState<T> {
  return { past: [], current, future: [] };
}

export function recordEdit<T>(state: HistoryState<T>, next: T, group?: string, at = 0): HistoryState<T> {
  if (Object.is(next, state.current)) return state;
  const combine = group && group === state.group && at - (state.at ?? 0) < 600;
  const past = combine ? state.past : [...state.past.slice(-39), state.current];
  return { past, current: next, future: [], group, at };
}

export function undoEdit<T>(state: HistoryState<T>): HistoryState<T> {
  if (!state.past.length) return state;
  return {
    current: state.past[state.past.length - 1],
    past: state.past.slice(0, -1),
    future: [state.current, ...state.future],
  };
}

export function redoEdit<T>(state: HistoryState<T>): HistoryState<T> {
  if (!state.future.length) return state;
  return {
    current: state.future[0],
    past: [...state.past, state.current],
    future: state.future.slice(1),
  };
}
