import { computeTextDiff, type DiffOptions } from "@/lib/diffEngine";

export interface DiffWorkerRequest {
  left: string;
  right: string;
  options: DiffOptions;
}

self.onmessage = (event: MessageEvent<DiffWorkerRequest>) => {
  const { left, right, options } = event.data;
  const result = computeTextDiff(left, right, options);
  self.postMessage(result);
};
