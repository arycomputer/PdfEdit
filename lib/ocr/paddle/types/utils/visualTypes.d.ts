/**
 * 可视化共享类型与默认选项
 */
export interface VisualizerOptions {
    width?: number;
    height?: number;
    fontSize?: number;
    lineWidth?: number;
    textColor?: string;
    background?: string;
    boxColor?: string;
    highlight?: string;
    padding?: number;
    showConfidence?: boolean;
    showBoxId?: boolean;
    interactive?: boolean;
    autoResize?: boolean;
    theme?: "default" | "dark" | "light" | "highContrast";
}
export declare const DEFAULT_VISUAL: Required<VisualizerOptions>;
