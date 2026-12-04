/**
 * 轻量级可视化（移动端优化版）
 * 继承 VisualizerBase 共享 canvas / 多边形 / 生命周期
 */
import type { OcrResult, TableResult, LayoutResult } from "../typings";
import { VisualizerBase } from "../visualizerBase";
export interface LightVisualizerOptions {
    width?: number;
    height?: number;
    color: string;
    bgColor: string;
    textColor: string;
    fontSize: number;
    lineWidth: number;
    renderMode: "simple" | "list";
    onSelect?: (id: number, item: unknown) => void;
}
export declare class LightVisualizer extends VisualizerBase {
    private options;
    private result;
    private mode;
    private selectedId;
    constructor(container: string | HTMLElement, options?: Partial<LightVisualizerOptions>);
    setMode(mode: "text" | "table" | "layout"): void;
    setResult(result: OcrResult | TableResult | LayoutResult): void;
    render(): void;
    /** 转 dataURL */
    toDataURL(type?: string, quality?: number): string;
    private renderText;
    private renderTable;
    private renderLayout;
    private onClick;
}
