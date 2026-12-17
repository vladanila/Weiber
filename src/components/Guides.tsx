"use client";

export function snapPercent(value: number) {
  const bounded = Math.min(100, Math.max(0, value));
  return [0, 100 / 3, 50, 200 / 3, 100].find(mark => Math.abs(mark - bounded) < 1.4) ?? bounded;
}

// Positions are percentages of the preview, independent of export coordinates.
export function Guides({ point, setPoint, snap, setSnap }: {
  point: number[];
  setPoint: (point: number[]) => void;
  snap: boolean;
  setSnap: (snap: boolean) => void;
}) {
  return <div className="wb-guides">
    <div className="wb-ticks" aria-hidden="true"><span>0</span><span>25</span><span>50</span><span>75</span><span>100%</span></div>
    <i style={{ left: point[0] + "%" }}/><i style={{ top: point[1] + "%" }}/>
    <button type="button" aria-label="Move guides with arrow keys, double click to centre"
      style={{ left: point[0] + "%", top: point[1] + "%" }}
      onDoubleClick={() => setPoint([50, 50])}
      onPointerDown={event => {
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const rect = event.currentTarget.parentElement!.getBoundingClientRect();
        const coords = [(event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height];
        setPoint(coords.map(n => snap ? snapPercent(n * 100) : Math.min(100, Math.max(0, n * 100))));
      }}
      onKeyDown={event => {
        if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home"].includes(event.key)) return;
        event.preventDefault();
        if (event.key === "Home") return setPoint([50, 50]);
        const axis = event.key === "ArrowUp" || event.key === "ArrowDown" ? 1 : 0;
        const step = (event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1) * (event.shiftKey ? 10 : 1);
        setPoint(point.map((n, i) => i === axis ? Math.min(100, Math.max(0, n + step)) : n));
      }}>+</button>
    <button type="button" aria-pressed={snap} onPointerDown={event => event.stopPropagation()}
      onClick={() => setSnap(!snap)}>Snap {snap ? "on" : "off"} · {Math.round(point[0])}%, {Math.round(point[1])}%</button>
  </div>;
}
