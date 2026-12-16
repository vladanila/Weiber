import { analyzeJson, type JsonAnalysisRequest } from "@/lib/jsonTools";

self.onmessage = ({ data }: MessageEvent<JsonAnalysisRequest>) => {
  self.postMessage(analyzeJson(data));
};
