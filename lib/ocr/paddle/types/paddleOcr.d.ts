/**
 * PaddleOCR 主类（精简版 - Facade Pattern）
 * 模型共享 + 进度回调 + 统计 + 缓存 + 自动 init
 */
import { PaddleOcrOptions, OcrResult, TableResult, LayoutResult, FormulaResult, BarcodeResult, ImageSource, ProcessOptions, BatchOcrResult } from "./typings";
export declare class PaddleOcr {
    private detector?;
    private recognizer?;
    private tableRecognizer?;
    private layoutAnalyzer?;
    private formulaRecognizer?;
    private barcodeRecognizer?;
    private stats;
    private imageCache?;
    private resultCache?;
    private isInitialized;
    private options;
    constructor(options?: PaddleOcrOptions);
    init(): Promise<void>;
    recognize(image: ImageSource, options?: ProcessOptions): Promise<OcrResult>;
    recognizeBatch(images: ImageSource[], options?: ProcessOptions): Promise<BatchOcrResult>;
    recognizeTable(image: ImageSource): Promise<TableResult>;
    analyzeLayout(image: ImageSource): Promise<LayoutResult>;
    recognizeFormula(image: ImageSource): Promise<FormulaResult[]>;
    detectBarcodes(image: ImageSource): Promise<BarcodeResult[]>;
    getStats(): import("./core/statsManager").OcrStats;
    resetStats(): void;
    /** 释放所有 Recognizer 与模型 */
    dispose(): Promise<void>;
    private defaultOptions;
    private loadImageData;
    private ensureInit;
    private requireReady;
    private reportProgress;
}
