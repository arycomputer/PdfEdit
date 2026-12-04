/**
 * 公式识别
 */
import type { FormulaResult, OcrImageData } from "../typings";
import { BaseRecognizer } from "./baseRecognizer";
export declare class FormulaRecognizer extends BaseRecognizer {
    init(): Promise<void>;
    /** 占位实现（待接入真实公式模型） */
    recognize(_image: OcrImageData): Promise<FormulaResult[]>;
    toLatex(formula: FormulaResult): string;
}
