/**
 * Web Worker 助手：把长耗时识别放到后台线程
 * 协议：out {type, id, data}；in {id, type, data}（type 以 :success/:error 结尾）
 */
import type { PaddleOcrOptions, OcrResult, TableResult, LayoutResult, ProcessOptions } from "../typings";
export declare class PaddleOcrWorker {
    private worker;
    private pending;
    private workerUrl;
    private options;
    isInitialized: boolean;
    constructor(options: PaddleOcrOptions, workerUrl?: string);
    init(): Promise<void>;
    recognize(image: ImageData | HTMLCanvasElement | HTMLImageElement, options?: ProcessOptions): Promise<OcrResult>;
    recognizeTable(image: ImageData | HTMLCanvasElement | HTMLImageElement, options?: ProcessOptions): Promise<TableResult>;
    analyzeLayout(image: ImageData | HTMLCanvasElement | HTMLImageElement, options?: ProcessOptions): Promise<LayoutResult>;
    updateOptions(options: Partial<PaddleOcrOptions>): Promise<void>;
    dispose(): void;
    private call;
    private onMessage;
}
