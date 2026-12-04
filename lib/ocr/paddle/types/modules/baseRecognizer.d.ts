/**
 * 识别器基类：统一 dispose / 资源管理
 */
import type { PaddleOcrOptions, OcrImageData } from "../typings";
import { ModelLoader, LoadedModel } from "../utils/modelLoader";
export declare abstract class BaseRecognizer {
    isInitialized: boolean;
    protected options: PaddleOcrOptions;
    protected modelLoader: ModelLoader;
    constructor(options: PaddleOcrOptions);
    abstract init(): Promise<void>;
    /** 释放资源（包括 ModelLoader 缓存的模型） */
    dispose(): Promise<void>;
    protected ensureReady(): void;
    /** 取预处理后的张量（NCHW float32 通道置后） */
    protected preprocess(image: OcrImageData): {
        data: Float32Array;
        width: number;
        height: number;
    };
}
/** 用模型做推理并自动释放输入张量 */
export declare function runInference(model: LoadedModel, data: Float32Array, h: number, w: number): Promise<unknown>;
