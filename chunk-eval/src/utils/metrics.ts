import type { Chunk, MetricScores, QAItem } from '../types';

function getWords(text: string): Set<string> {
    const words = text.toLowerCase().match(/\b\w+\b/g) || [];
    return new Set(words);
}

export function calculateMetrics(chunks: Chunk[], qaItems: QAItem[]): MetricScores {
    if (qaItems.length === 0 || chunks.length === 0) {
        return { tokenRecall: 0, tokenPrecision: 0, tokenIoU: 0 };
    }

    let totalRecall = 0;
    let totalPrecision = 0;
    let totalIoU = 0;

    qaItems.forEach(qa => {
        const goldenWords = getWords(qa.goldenExcerpt);
        if (goldenWords.size === 0) return;

        // Find the best matching chunk for this QA item based on IoU
        let bestIoU = 0;
        let bestRecall = 0;
        let bestPrecision = 0;

        chunks.forEach(chunk => {
            const chunkWords = getWords(chunk.text);
            if (chunkWords.size === 0) return;

            let intersection = 0;
            goldenWords.forEach(word => {
                if (chunkWords.has(word)) {
                    intersection++;
                }
            });

            const union = chunkWords.size + goldenWords.size - intersection;
            const iou = intersection / union;
            const recall = intersection / goldenWords.size;
            const precision = intersection / chunkWords.size;

            if (iou > bestIoU) {
                bestIoU = iou;
                bestRecall = recall;
                bestPrecision = precision;
            }
        });

        totalIoU += bestIoU;
        totalRecall += bestRecall;
        totalPrecision += bestPrecision;
    });

    const numQA = qaItems.length;
    return {
        tokenRecall: (totalRecall / numQA) * 100,
        tokenPrecision: (totalPrecision / numQA) * 100,
        tokenIoU: (totalIoU / numQA) * 100
    };
}