export interface Chunk {
  text: string;
  startIndex: number;
  endIndex: number;
  tokenCount: number; // mock token count, e.g. words
}

export type ChunkingStrategyType = 'token' | 'sentence' | 'semantic';

export interface TokenChunkingConfig {
  maxSize: number;
  overlap: number;
}

export interface SentenceChunkingConfig {
  maxCount: number;
  overlap: number;
}

export interface ChunkingConfig {
  type: ChunkingStrategyType;
  tokenConfig?: TokenChunkingConfig;
  sentenceConfig?: SentenceChunkingConfig;
}

export interface PipelineConfig {
  id: string;
  name: string;
  config: ChunkingConfig;
}

export interface QAItem {
  id: string;
  query: string;
  goldenExcerpt: string;
  goldenStart?: number;
  goldenEnd?: number;
}

export interface MetricScores {
  tokenRecall: number;
  tokenPrecision: number;
  tokenIoU: number;
  contextRelevance?: number;
  semanticIndependence?: number;
}

export interface EvaluationResult {
  pipelineId: string;
  chunks: Chunk[];
  metrics: MetricScores;
}
