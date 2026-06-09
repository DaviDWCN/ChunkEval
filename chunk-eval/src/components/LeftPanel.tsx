import React from 'react';
import { Settings, Database, Wand2 } from 'lucide-react';
import type { PipelineConfig, QAItem } from '../types';

interface LeftPanelProps {
  sourceText: string;
  setSourceText: (text: string) => void;
  pipelineA: PipelineConfig;
  setPipelineA: React.Dispatch<React.SetStateAction<PipelineConfig>>;
  pipelineB: PipelineConfig;
  setPipelineB: React.Dispatch<React.SetStateAction<PipelineConfig>>;
  qaItems: QAItem[];
  setQaItems: React.Dispatch<React.SetStateAction<QAItem[]>>;
  apiKey: string;
  setApiKey: (key: string) => void;
  onRunEvaluation: () => void;
  onGenerateQA: () => void;
  isGeneratingQA: boolean;
}

const LeftPanel: React.FC<LeftPanelProps> = ({
  sourceText,
  setSourceText,
  pipelineA,
  setPipelineA,
  pipelineB,
  setPipelineB,
  qaItems,
  setQaItems,
  apiKey,
  setApiKey,
  onRunEvaluation,
  onGenerateQA,
  isGeneratingQA
}) => {

  const handleConfigChange = (pipeline: 'A' | 'B', type: 'token' | 'sentence' | 'semantic') => {
    const setter = pipeline === 'A' ? setPipelineA : setPipelineB;
    setter(prev => ({
      ...prev,
      config: { ...prev.config, type }
    }));
  };

  const handleParamChange = (pipeline: 'A' | 'B', strategy: 'token' | 'sentence', param: 'maxSize' | 'overlap' | 'maxCount', value: number) => {
    const setter = pipeline === 'A' ? setPipelineA : setPipelineB;
    setter(prev => {
       const newConfig = { ...prev.config };
       if (strategy === 'token') {
           newConfig.tokenConfig = { ...newConfig.tokenConfig!, [param]: value };
       } else if (strategy === 'sentence') {
           newConfig.sentenceConfig = { ...newConfig.sentenceConfig!, [param]: value };
       }
       return { ...prev, config: newConfig };
    });
  };


  const renderPipelineConfig = (pipeline: PipelineConfig, letter: 'A' | 'B') => {
    const { config } = pipeline;
    return (
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 mb-4">
        <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
           <Settings size={18} /> Pipeline {letter}: {pipeline.name}
        </h3>
        <select
            className="w-full p-2 mb-3 border border-gray-200 rounded text-sm bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            value={config.type}
            onChange={(e) => handleConfigChange(letter, e.target.value as any)}
        >
          <option value="token">Token-based</option>
          <option value="sentence">Sentence-based</option>
        </select>

        {config.type === 'token' && config.tokenConfig && (
          <div className="space-y-3 text-sm text-gray-600">
            <div>
              <label className="flex justify-between">Max Token Size <span>{config.tokenConfig.maxSize}</span></label>
              <input type="range" min="10" max="500" value={config.tokenConfig.maxSize} onChange={(e) => handleParamChange(letter, 'token', 'maxSize', parseInt(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div>
              <label className="flex justify-between">Overlap <span>{config.tokenConfig.overlap}</span></label>
              <input type="range" min="0" max="100" value={config.tokenConfig.overlap} onChange={(e) => handleParamChange(letter, 'token', 'overlap', parseInt(e.target.value))} className="w-full accent-blue-600" />
            </div>
          </div>
        )}

        {config.type === 'sentence' && config.sentenceConfig && (
          <div className="space-y-3 text-sm text-gray-600">
             <div>
              <label className="flex justify-between">Max Sentence Count <span>{config.sentenceConfig.maxCount}</span></label>
              <input type="range" min="1" max="10" value={config.sentenceConfig.maxCount} onChange={(e) => handleParamChange(letter, 'sentence', 'maxCount', parseInt(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div>
              <label className="flex justify-between">Overlap <span>{config.sentenceConfig.overlap}</span></label>
              <input type="range" min="0" max="5" value={config.sentenceConfig.overlap} onChange={(e) => handleParamChange(letter, 'sentence', 'overlap', parseInt(e.target.value))} className="w-full accent-blue-600" />
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-gray-50 border-r border-gray-200 overflow-y-auto p-4 space-y-6">

      {/* Source Text Area */}
      <section>
        <h2 className="text-lg font-bold text-gray-800 mb-2">1. Source Document</h2>
        <textarea
          className="w-full h-40 p-3 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none resize-y text-sm"
          placeholder="Paste your source text here..."
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
        />
      </section>

      {/* Pipeline Configs */}
      <section>
         <h2 className="text-lg font-bold text-gray-800 mb-2">2. Chunking Pipelines</h2>
         {renderPipelineConfig(pipelineA, 'A')}
         {renderPipelineConfig(pipelineB, 'B')}
      </section>

      {/* Ground Truth QA */}
      <section>
        <div className="flex justify-between items-center mb-2">
            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Database size={20}/> Ground Truth QA
            </h2>
            <button
               onClick={onGenerateQA}
               disabled={isGeneratingQA || !apiKey || !sourceText}
               className="flex items-center gap-1 text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded hover:bg-purple-200 disabled:opacity-50 transition-colors"
               title={!apiKey ? "Requires Gemini API Key" : ""}
            >
                <Wand2 size={14}/> {isGeneratingQA ? 'Generating...' : 'Auto Generate'}
            </button>
        </div>
        <div className="space-y-3">
          {qaItems.map((qa, index) => (
             <div key={qa.id} className="bg-white p-3 rounded border border-gray-200 shadow-sm text-sm">
                <div className="font-semibold text-gray-700 mb-1">Q{index + 1}: {qa.query}</div>
                <div className="text-gray-500 text-xs mt-1 border-t border-gray-100 pt-1">
                    <span className="font-medium text-amber-600">Golden Excerpt:</span> "{qa.goldenExcerpt.length > 60 ? qa.goldenExcerpt.substring(0,60) + '...' : qa.goldenExcerpt}"
                </div>
             </div>
          ))}
          <button
             className="w-full py-2 border-2 border-dashed border-gray-300 rounded text-gray-500 hover:text-gray-700 hover:border-gray-400 transition-colors text-sm font-medium"
             onClick={() => {
                const newId = Date.now().toString();
                setQaItems([...qaItems, { id: newId, query: 'New Query?', goldenExcerpt: 'New Golden Excerpt' }]);
             }}
          >
             + Add Custom QA
          </button>
        </div>
      </section>

      {/* Global Settings & Run Action */}
      <section className="mt-auto pt-6 border-t border-gray-200">
         <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Gemini API Key (Optional)</label>
            <input
                type="password"
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
                placeholder="AI Studio API Key for LLM Judge"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
            />
         </div>
         <button
            className="w-full py-3 bg-blue-600 text-white font-bold rounded-lg shadow-md hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            onClick={onRunEvaluation}
            disabled={!sourceText || qaItems.length === 0}
         >
            ▶️ Run Evaluation
         </button>
      </section>

    </div>
  );
};

export default LeftPanel;