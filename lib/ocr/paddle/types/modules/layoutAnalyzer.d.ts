/**
 * 版面分析（PP-Layout）
 * 通过 DI 共享 TextDetector/TextRecognizer/TableRecognizer
 */
import type { LayoutResult, OcrImageData, PaddleOcrOptions, TextBox, TextLine } from "../typings";
import { BaseRecognizer } from "./baseRecognizer";
export declare class LayoutAnalyzer extends BaseRecognizer {
    private textDetector?;
    private textRecognizer?;
    private tableRecognizer?;
    /** DI 共享 */
    constructor(options: PaddleOcrOptions, textDetector?: {
        detect(image: OcrImageData): Promise<TextBox[]>;
    } | undefined, textRecognizer?: {
        recognize(image: OcrImageData, boxes?: TextBox[]): Promise<TextLine[]>;
    } | undefined, tableRecognizer?: {
        recognize(image: OcrImageData): Promise<unknown>;
    } | undefined);
    init(): Promise<void>;
    analyze(image: OcrImageData): Promise<LayoutResult>;
    private processRegion;
    private isTextType;
}
