import React, { useState } from 'react';
import type { EvaluationResult, QAItem, Chunk } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';

interface RightPanelProps {
  evalResultsA: EvaluationResult | null;
  evalResultsB: EvaluationResult | null;
  qaItems: QAItem[];
}

const RightPanel: React.FC<RightPanelProps> = ({ evalResultsA, evalResultsB, qaItems }) => {
  const [selectedQAId, setSelectedQAId] = useState<string | null>(null);
  const [hoveredChunkA, setHoveredChunkA] = useState<Chunk | null>(null);
  const [hoveredChunkB, setHoveredChunkB] = useState<Chunk | null>(null);

  const renderDashboard = () => {
    if (!evalResultsA && !evalResultsB) {
      return (
        <div className="h-48 flex items-center justify-center text-gray-400 bg-gray-50 rounded-lg border border-dashed border-gray-200">
          Run evaluation to see metrics dashboard
        </div>
      );
    }

    const data = [
      {
        name: 'Token Recall',
        PipeA: evalResultsA?.metrics.tokenRecall ? Math.round(evalResultsA.metrics.tokenRecall) : 0,
        PipeB: evalResultsB?.metrics.tokenRecall ? Math.round(evalResultsB.metrics.tokenRecall) : 0,
      },
      {
        name: 'Token Precision',
        PipeA: evalResultsA?.metrics.tokenPrecision ? Math.round(evalResultsA.metrics.tokenPrecision) : 0,
        PipeB: evalResultsB?.metrics.tokenPrecision ? Math.round(evalResultsB.metrics.tokenPrecision) : 0,
      },
      {
        name: 'Token IoU',
        PipeA: evalResultsA?.metrics.tokenIoU ? Math.round(evalResultsA.metrics.tokenIoU) : 0,
        PipeB: evalResultsB?.metrics.tokenIoU ? Math.round(evalResultsB.metrics.tokenIoU) : 0,
      },
      {
        name: 'Context Rel.',
        PipeA: evalResultsA?.metrics.contextRelevance ? Math.round(evalResultsA.metrics.contextRelevance * 20) : 0, // scale 0-5 to 0-100
        PipeB: evalResultsB?.metrics.contextRelevance ? Math.round(evalResultsB.metrics.contextRelevance * 20) : 0,
      },
      {
        name: 'Semantic Ind.',
        PipeA: evalResultsA?.metrics.semanticIndependence ? Math.round(evalResultsA.metrics.semanticIndependence * 20) : 0,
        PipeB: evalResultsB?.metrics.semanticIndependence ? Math.round(evalResultsB.metrics.semanticIndependence * 20) : 0,
      }
    ];

    return (
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6 h-72">
        <h2 className="text-lg font-bold text-gray-800 mb-4">Overall Performance Dashboard</h2>
        <ResponsiveContainer width="100%" height="85%">
          <BarChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB"/>
            <XAxis dataKey="name" tick={{fontSize: 12, fill: '#6B7280'}} axisLine={false} tickLine={false} />
            <YAxis tick={{fontSize: 12, fill: '#6B7280'}} axisLine={false} tickLine={false} domain={[0, 100]}/>
            <RechartsTooltip cursor={{fill: '#F3F4F6'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}/>
            <Legend wrapperStyle={{fontSize: '14px', paddingTop: '10px'}}/>
            <Bar dataKey="PipeA" name="Pipeline A" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={30}/>
            <Bar dataKey="PipeB" name="Pipeline B" fill="#10B981" radius={[4, 4, 0, 0]} barSize={30}/>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  const renderChunkVisualizer = (pipelineName: string, chunks: Chunk[] | undefined, hoveredChunk: Chunk | null, setHoveredChunk: (c: Chunk | null) => void, isPipeA: boolean) => {

    // Find golden excerpt text to highlight if a QA is selected
    const selectedQA = qaItems.find(qa => qa.id === selectedQAId);
    const goldenText = selectedQA?.goldenExcerpt || '';

    return (
      <div className="flex-1 bg-white border border-gray-200 rounded-lg shadow-sm flex flex-col overflow-hidden">
        <div className={`p-3 font-semibold text-white ${isPipeA ? 'bg-blue-600' : 'bg-emerald-600'} flex justify-between items-center`}>
           <span>{pipelineName}</span>
           <span className="text-xs font-normal opacity-80">{chunks?.length || 0} Chunks</span>
        </div>
        <div className="flex-1 overflow-y-auto p-4 text-sm leading-relaxed relative">
           {!chunks || chunks.length === 0 ? (
             <div className="text-gray-400 italic text-center mt-10">No chunks generated</div>
           ) : (
             chunks.map((chunk, idx) => {
                // Alternate background colors (light blue/green vs very light blue/green)
                const isEven = idx % 2 === 0;
                let bgClass = isEven
                  ? (isPipeA ? 'bg-blue-50' : 'bg-emerald-50')
                  : (isPipeA ? 'bg-blue-100' : 'bg-emerald-100');

                // If hovered, intensify color
                const isHovered = hoveredChunk === chunk;
                if (isHovered) {
                  bgClass = isPipeA ? 'bg-blue-200 ring-2 ring-blue-400 z-10 relative' : 'bg-emerald-200 ring-2 ring-emerald-400 z-10 relative';
                }

                // Simple string inclusion to highlight golden text
                // A robust app would use char indices, but string replace is fine for this prototype
                let content: React.ReactNode = chunk.text;
                if (goldenText && chunk.text.includes(goldenText)) {
                    const parts = chunk.text.split(goldenText);
                    content = (
                        <>
                          {parts[0]}
                          <span className="bg-amber-300 font-medium px-1 rounded mx-0.5 shadow-sm animate-pulse">{goldenText}</span>
                          {parts[1]}
                        </>
                    );
                } else if (goldenText) {
                    // Partial overlaps handling (crude approach for visualizer)
                    // If chunk contains > 50% of golden words, lightly highlight
                    const gWords = goldenText.toLowerCase().split(' ');
                    const cWords = chunk.text.toLowerCase().split(' ');
                    const intersection = gWords.filter(w => cWords.includes(w)).length;
                    if (gWords.length > 0 && intersection / gWords.length > 0.5) {
                        content = <span className="bg-amber-100 px-1 rounded">{chunk.text}</span>;
                    }
                }

                return (
                  <span
                    key={idx}
                    className={`inline px-1 py-0.5 rounded cursor-pointer transition-colors duration-200 ${bgClass}`}
                    onMouseEnter={() => setHoveredChunk(chunk)}
                    onMouseLeave={() => setHoveredChunk(null)}
                    title={`Chunk ${idx+1} | Length: ${chunk.text.length} chars | Tokens: ~${chunk.tokenCount} | Recall: (Calculated over dataset)`}
                  >
                    {content}{' '}
                  </span>
                )
             })
           )}
        </div>
        {/* Tooltip bar at bottom */}
        <div className="h-10 bg-gray-50 border-t border-gray-200 px-4 flex items-center text-xs text-gray-600">
           {hoveredChunk ? (
              <div className="flex gap-4">
                 <span><strong className="text-gray-800">Index:</strong> [{hoveredChunk.startIndex}, {hoveredChunk.endIndex}]</span>
                 <span><strong className="text-gray-800">Tokens:</strong> ~{hoveredChunk.tokenCount}</span>
                 <span><strong className="text-gray-800">Chars:</strong> {hoveredChunk.text.length}</span>
              </div>
           ) : (
              <span className="text-gray-400 italic">Hover over a chunk to see details</span>
           )}
        </div>
      </div>
    );
  };


  return (
    <div className="h-full flex flex-col bg-gray-100 p-6 overflow-y-auto">

      {renderDashboard()}

      <div className="flex-1 flex flex-col">
        <div className="flex justify-between items-end mb-3">
           <h2 className="text-lg font-bold text-gray-800">Physical Cut Visualizer</h2>

           <div className="flex items-center gap-2">
             <label className="text-sm font-medium text-gray-600">Highlight Test QA:</label>
             <select
               className="p-1 border border-gray-300 rounded text-sm bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none min-w-[200px]"
               value={selectedQAId || ''}
               onChange={(e) => setSelectedQAId(e.target.value || null)}
             >
               <option value="">-- None --</option>
               {qaItems.map((qa, i) => (
                 <option key={qa.id} value={qa.id}>Q{i+1}: {qa.query.substring(0, 20)}...</option>
               ))}
             </select>
           </div>
        </div>

        <div className="flex-1 flex gap-6">
           {renderChunkVisualizer('Pipeline A', evalResultsA?.chunks, hoveredChunkA, setHoveredChunkA, true)}
           {renderChunkVisualizer('Pipeline B', evalResultsB?.chunks, hoveredChunkB, setHoveredChunkB, false)}
        </div>
      </div>

    </div>
  );
};

export default RightPanel;