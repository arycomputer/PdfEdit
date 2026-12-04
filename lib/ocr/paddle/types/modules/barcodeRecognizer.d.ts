/**
 * 条码识别（QR / EAN / Code128 / ...）
 */
import type { BarcodeResult, OcrImageData } from "../typings";
import { BaseRecognizer } from "./baseRecognizer";
export declare class BarcodeRecognizer extends BaseRecognizer {
    init(): Promise<void>;
    detect(_image: OcrImageData): Promise<BarcodeResult[]>;
}
