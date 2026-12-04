/**
 * 完整结果可视化（桌面端，支持主题/无障碍/键盘）
 */
import type { OcrResult, TableResult, LayoutResult } from "../typings";
import { VisualizerBase } from "../visualizerBase";
import { VisualizerOptions } from "./visualTypes";
export declare class ResultVisualizer extends VisualizerBase {
    private options;
    private result;
    private mode;
    private highlightIndex;
    private listeners;
    constructor(container: string | HTMLElement, options?: Partial<VisualizerOptions>);
    setMode(mode: "text" | "table" | "layout"): void;
    setResult(result: OcrResult | TableResult | LayoutResult): void;
    addEventListener(event: string, listener: (e: {
        detail: unknown;
    }) => void): void;
    render(): void;
    /** 导出头图 */
    exportImage(format?: "png" | "jpeg" | "webp", quality?: number): string;
    /** 无障碍文本 */
    exportAccessibleText(): string;
    private applyTheme;
    private renderText;
    private renderTable;
    private renderLayout;
    private onMouseMove;
    private onClick;
    private onKeyDown;
    private move;
    private findIndex;
    private lengthOfResult;
    private emit;
    dispose(): void;
}
