/**
 * PaddleOCR 常量配置
 * 单一事实源：去重/去死代码/去 PascalCase 命名不一致
 */
/** 模型路径 */
export declare const MODEL_PATH: {
    readonly DEFAULT: "./models";
};
/** 检测阈值 */
export declare const DETECTION_THRESHOLD: {
    readonly DEFAULT: 0.3;
    readonly MIN: 0.1;
    readonly MAX: 1;
    readonly BOX: 0.3;
    readonly UNCLIP_RATIO: 2;
};
/** 识别阈值 */
export declare const RECOGNITION_THRESHOLD: {
    readonly DEFAULT: 0.5;
    readonly MIN: 0.1;
    readonly MAX: 1;
    readonly CAND_OVERLAP_RATIO: 0.4;
    readonly BEAM_SIZE: 5;
};
/** 缓存 */
export declare const CACHE_CONFIG: {
    readonly TTL_MS: 3600000;
    readonly MAX_SIZE_MB: 100;
    readonly MAX_COUNT: 1000;
};
/** 性能 */
export declare const PERFORMANCE: {
    readonly THREADS: 4;
    readonly BATCH_SIZE: 8;
    readonly MEMORY_LIMIT_MB: 512;
    readonly TIMEOUT_MS: 30000;
};
/** 可视化默认色与样式 */
export declare const VISUAL_STYLE: {
    readonly TEXT_BOX: "rgba(0, 0, 255, 0.5)";
    readonly TABLE_BOX: "rgba(255, 0, 0, 0.5)";
    readonly LAYOUT_REGION: "rgba(0, 255, 0, 0.5)";
    readonly HIGHLIGHT: "rgba(255, 255, 0, 0.5)";
    readonly FONT_PX: 14;
    readonly LINE_WIDTH: 2;
    readonly PADDING: 5;
};
/** 主题 */
export declare const THEME: {
    readonly DEFAULT: "default";
    readonly DARK: "dark";
    readonly LIGHT: "light";
    readonly HIGH_CONTRAST: "highContrast";
    readonly ALL: readonly ["default", "dark", "light", "highContrast"];
};
/** 主题色映射 */
export declare const THEME_COLORS: Record<string, {
    boxColor: string;
    textColor: string;
    background: string;
    highlight: string;
    lineWidth?: number;
}>;
