/**
 * OCR 统计信息
 */
export interface OcrStats {
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    averageDuration: number;
    cacheHits: number;
    cacheMisses: number;
}
export declare class StatsManager {
    private totalDuration;
    stats: OcrStats;
    incrementTotalRequests(): void;
    incrementSuccessfulRequests(): void;
    incrementFailedRequests(): void;
    updateAverageDuration(durationMs: number): void;
    getStats(): OcrStats;
    reset(): void;
}
