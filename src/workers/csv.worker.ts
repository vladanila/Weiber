import { processCsvPayload, type CsvParseOptions } from "@/lib/csvEngine";

export interface CsvWorkerRequest {
  text: string;
  options: CsvParseOptions;
  includeFullJson: boolean;
}

self.onmessage = (event: MessageEvent<CsvWorkerRequest>) => {
  const { text, options } = event.data;
  const result = processCsvPayload(text, options, event.data.includeFullJson);
  self.postMessage(result);
};
