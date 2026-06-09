import type { Chunk, ChunkingConfig } from '../types';

function mockTokenize(text: string): { word: string, start: number, end: number }[] {
    const tokens = [];
    const regex = /\S+/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
        tokens.push({
            word: match[0],
            start: match.index,
            end: match.index + match[0].length
        });
    }
    return tokens;
}

export function chunkText(text: string, config: ChunkingConfig): Chunk[] {
    if (config.type === 'token' && config.tokenConfig) {
        return tokenBasedChunking(text, config.tokenConfig.maxSize, config.tokenConfig.overlap);
    } else if (config.type === 'sentence' && config.sentenceConfig) {
        return sentenceBasedChunking(text, config.sentenceConfig.maxCount, config.sentenceConfig.overlap);
    }
    // Semantic is a placeholder for now, fallback to token
    return tokenBasedChunking(text, 50, 10);
}

function tokenBasedChunking(text: string, maxSize: number, overlap: number): Chunk[] {
    const tokens = mockTokenize(text);
    const chunks: Chunk[] = [];

    if (tokens.length === 0) return chunks;

    let i = 0;
    while (i < tokens.length) {
        const chunkTokens = tokens.slice(i, i + maxSize);
        if (chunkTokens.length === 0) break;

        const startToken = chunkTokens[0];
        const endToken = chunkTokens[chunkTokens.length - 1];

        chunks.push({
            text: text.slice(startToken.start, endToken.end),
            startIndex: startToken.start,
            endIndex: endToken.end,
            tokenCount: chunkTokens.length
        });

        i += (maxSize - overlap);
        if (maxSize - overlap <= 0) {
            i += maxSize; // prevent infinite loop if overlap >= maxSize
        }
    }

    return chunks;
}

function sentenceBasedChunking(text: string, maxCount: number, overlap: number): Chunk[] {
     // Naive sentence split by period, exclamation, question mark
    const sentenceRegex = /[^.!?]+[.!?]+/g;
    const sentences = [];
    let match;

    // Handle case where text doesn't end with punctuation
    let lastMatchEnd = 0;
    while ((match = sentenceRegex.exec(text)) !== null) {
        sentences.push({
            text: match[0],
            start: match.index,
            end: match.index + match[0].length
        });
        lastMatchEnd = match.index + match[0].length;
    }
    if (lastMatchEnd < text.length) {
        const remaining = text.slice(lastMatchEnd).trim();
        if (remaining) {
            sentences.push({
                 text: remaining,
                 start: lastMatchEnd,
                 end: text.length
            })
        }
    }

    if (sentences.length === 0) return tokenBasedChunking(text, 50, 10); // fallback

    const chunks: Chunk[] = [];
    let i = 0;
    while (i < sentences.length) {
        const chunkSentences = sentences.slice(i, i + maxCount);
        if (chunkSentences.length === 0) break;

        const startSentence = chunkSentences[0];
        const endSentence = chunkSentences[chunkSentences.length - 1];

        chunks.push({
            text: text.slice(startSentence.start, endSentence.end),
            startIndex: startSentence.start,
            endIndex: endSentence.end,
            tokenCount: mockTokenize(text.slice(startSentence.start, endSentence.end)).length
        });

        i += (maxCount - overlap);
        if (maxCount - overlap <= 0) {
             i += maxCount;
        }
    }

    return chunks;
}