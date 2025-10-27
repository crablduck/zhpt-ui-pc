/**
 * Foxit 文档编辑器组件统一导出
 */

import FoxitDocEditor from './src/FoxitDocEditor.vue';
import { FoxitOffice } from './src/utils/FoxitOffice';
import { useFoxitEditor } from './src/hooks/useFoxitEditor';
import { useFoxitBookmark } from './src/hooks/useFoxitBookmark';
import { useFoxitTaohong } from './src/hooks/useFoxitTaohong';

// 导出类型
export * from './src/types';

// 导出组件
export { FoxitDocEditor };

// 导出工具类
export { FoxitOffice };

// 导出 Hooks
export { useFoxitEditor, useFoxitBookmark, useFoxitTaohong };

// 默认导出组件
export default FoxitDocEditor;

