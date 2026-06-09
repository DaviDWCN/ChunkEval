import { useState } from 'react';
import LeftPanel from './components/LeftPanel';
import RightPanel from './components/RightPanel';
import type { PipelineConfig, QAItem, EvaluationResult } from './types';
import { chunkText } from './utils/chunking';
import { calculateMetrics } from './utils/metrics';
import { generateQAWithGemini, evaluateChunksWithGemini } from './utils/llm';
import { LayoutDashboard } from 'lucide-react';

const DEFAULT_SOURCE_TEXT = `Apple Inc. is an American multinational technology company headquartered in Cupertino, California. As of March 2023, Apple is the world's biggest company by market capitalization, and with US$394.3 billion in revenue, it is the largest technology company by 2022 revenue. As of June 2022, Apple is the fourth-largest personal computer vendor by unit sales; the largest manufacturing company by revenue; and the second-largest mobile phone manufacturer in the world. It is one of the Big Five American information technology companies, alongside Alphabet (Google), Amazon, Meta (Facebook), and Microsoft.

Apple was founded as Apple Computer Company on April 1, 1976, by Steve Wozniak, Steve Jobs, and Ronald Wayne to develop and sell Wozniak's Apple I personal computer. It was incorporated by Jobs and Wozniak as Apple Computer, Inc. in 1977. The company's second computer, the Apple II, became a best seller and one of the first mass-produced microcomputers. Apple went public in 1980 to instant financial success. The company developed computers featuring innovative graphical user interfaces, including the 1984 original Macintosh, announced that year in a critically acclaimed advertisement. By 1985, the high cost of its products, and power struggles between executives, caused problems. Wozniak stepped back from Apple and pursued other ventures, while Jobs resigned and founded NeXT, taking some Apple employees with him.`;

const DEFAULT_QA: QAItem[] = [
  {
    id: '1',
    query: 'What was Apple\'s revenue in 2022?',
    goldenExcerpt: 'with US$394.3 billion in revenue, it is the largest technology company by 2022 revenue.'
  },
  {
    id: '2',
    query: 'Who founded Apple and when?',
    goldenExcerpt: 'Apple was founded as Apple Computer Company on April 1, 1976, by Steve Wozniak, Steve Jobs, and Ronald Wayne'
  }
];

function App() {
  const [sourceText, setSourceText] = useState(DEFAULT_SOURCE_TEXT);
  const [apiKey, setApiKey] = useState('');
  const [isGeneratingQA, setIsGeneratingQA] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const [qaItems, setQaItems] = useState<QAItem[]>(DEFAULT_QA);

  const [pipelineA, setPipelineA] = useState<PipelineConfig>({
    id: 'pipe-a',
    name: 'Token Base',
    config: {
      type: 'token',
      tokenConfig: { maxSize: 30, overlap: 5 }
    }
  });

  const [pipelineB, setPipelineB] = useState<PipelineConfig>({
    id: 'pipe-b',
    name: 'Sentence Base',
    config: {
      type: 'sentence',
      sentenceConfig: { maxCount: 2, overlap: 0 }
    }
  });

  const [evalResultsA, setEvalResultsA] = useState<EvaluationResult | null>(null);
  const [evalResultsB, setEvalResultsB] = useState<EvaluationResult | null>(null);

  const handleGenerateQA = async () => {
    if (!apiKey) return alert("Please provide a Gemini API Key first.");
    setIsGeneratingQA(true);
    try {
      const generated = await generateQAWithGemini(sourceText, apiKey);
      setQaItems(generated);
    } catch (e: any) {
      alert("Failed to generate QA: " + e.message);
    } finally {
      setIsGeneratingQA(false);
    }
  };

  const handleRunEvaluation = async () => {
    setIsEvaluating(true);

    // 1. Generate Chunks
    const chunksA = chunkText(sourceText, pipelineA.config);
    const chunksB = chunkText(sourceText, pipelineB.config);

    // 2. Calculate Deterministic Metrics (Recall, Precision, IoU)
    const baseMetricsA = calculateMetrics(chunksA, qaItems);
    const baseMetricsB = calculateMetrics(chunksB, qaItems);

    let finalMetricsA = { ...baseMetricsA };
    let finalMetricsB = { ...baseMetricsB };

    // 3. Optional LLM Evaluation for Context Rel & Semantic Ind
    if (apiKey && qaItems.length > 0) {
        try {
            const llmScoresA = await evaluateChunksWithGemini(chunksA, qaItems, apiKey);
            finalMetricsA = { ...finalMetricsA, ...llmScoresA };

            const llmScoresB = await evaluateChunksWithGemini(chunksB, qaItems, apiKey);
            finalMetricsB = { ...finalMetricsB, ...llmScoresB };
        } catch (e) {
            console.error("LLM Eval failed, using base metrics only.");
        }
    }

    setEvalResultsA({ pipelineId: pipelineA.id, chunks: chunksA, metrics: finalMetricsA });
    setEvalResultsB({ pipelineId: pipelineB.id, chunks: chunksB, metrics: finalMetricsB });

    setIsEvaluating(false);
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-white text-gray-900">

      {/* Header */}
      <header className="h-14 bg-slate-900 text-white flex items-center px-6 shadow-md z-10 flex-shrink-0">
        <LayoutDashboard className="mr-2 text-blue-400" size={24} />
        <h1 className="text-xl font-bold tracking-tight">
          ChunkEval <span className="font-normal text-slate-400 text-sm ml-2">Text Chunking Evaluation Framework</span>
        </h1>
        {isEvaluating && <span className="ml-auto text-sm animate-pulse text-amber-300 font-medium">Evaluating...</span>}
      </header>

      {/* Main Split Layout */}
      <main className="flex-1 flex overflow-hidden">

        {/* Left Panel: 35% width */}
        <div className="w-[400px] min-w-[350px] flex-shrink-0 relative z-0">
          <LeftPanel
             sourceText={sourceText}
             setSourceText={setSourceText}
             pipelineA={pipelineA}
             setPipelineA={setPipelineA}
             pipelineB={pipelineB}
             setPipelineB={setPipelineB}
             qaItems={qaItems}
             setQaItems={setQaItems}
             apiKey={apiKey}
             setApiKey={setApiKey}
             onRunEvaluation={handleRunEvaluation}
             onGenerateQA={handleGenerateQA}
             isGeneratingQA={isGeneratingQA}
          />
        </div>

        {/* Right Panel: 65% width */}
        <div className="flex-1 min-w-[600px] relative z-0">
          <RightPanel
             evalResultsA={evalResultsA}
             evalResultsB={evalResultsB}
             qaItems={qaItems}
          />
        </div>

      </main>

    </div>
  );
}

export default App;