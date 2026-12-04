/**
 * 通用图像处理工具
 */
import { ImageSource, OcrImageData, Point } from "../typings";
export declare class ImageProcessor {
    /** 预处理：转 Float32 + 可选 /255 归一化 */
    static preprocess(image: OcrImageData, normalize?: boolean): {
        data: Float32Array;
        width: number;
        height: number;
    };
    /** 多边形裁剪 → RGBA 图像 */
    static cropRegion(image: OcrImageData, points: Point[]): OcrImageData;
    /** 多边形边界盒 */
    static boundingBox(points: Point[]): {
        minX: number;
        minY: number;
        maxX: number;
        maxY: number;
    };
    /** 稳定缓存键 */
    static cacheKey(source: ImageSource | string | Uint8Array, opts?: {
        width?: number;
        height?: number;
        mode?: string;
    }): string;
}
