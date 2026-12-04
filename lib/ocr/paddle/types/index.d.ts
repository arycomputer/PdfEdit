/**
 * PaddleOCR-JS 统一导出入口
 */
import { PaddleOcr } from "./paddleOcr";
export * from "./typings";
export { TextDetector } from "./modules/textDetector";
export { TextRecognizer } from "./modules/textRecognizer";
export { TableRecognizer } from "./modules/tableRecognizer";
export { LayoutAnalyzer } from "./modules/layoutAnalyzer";
export { FormulaRecognizer } from "./modules/formulaRecognizer";
export { BarcodeRecognizer } from "./modules/barcodeRecognizer";
export { ImageCache, ResultCache } from "./utils/cache";
export { ImageProcessor } from "./utils/imageProcessor";
export { loadImage } from "./utils/image";
export { ModelLoader } from "./utils/modelLoader";
export { isNode, isBrowser } from "./utils/env";
export { ResultVisualizer } from "./utils/resultVisualizer";
export { LightVisualizer } from "./utils/lightVisualizer";
export { PaddleOcrWorker } from "./utils/workerHelper";
export { StatsManager } from "./core/statsManager";
export { PaddleOcr };
export default PaddleOcr;
