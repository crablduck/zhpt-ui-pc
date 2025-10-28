# FileManager - 统一文件管理组件

## 📦 功能特性

- ✅ **统一的文件上传接口**：支持拖拽、点击上传
- ✅ **智能文件预览**：根据文件类型自动选择预览方式
  - 图片：使用图片预览组件
  - Office 文档（doc、docx、xls、xlsx、ppt、pptx）：使用 Foxit 文档编辑器
  - PDF：支持 Foxit 预览或浏览器原生预览
- ✅ **文件下载**：支持单个文件下载和批量打包下载
- ✅ **文件管理**：显示文件列表、删除文件
- ✅ **文件类型检测**：自动识别文件类型并显示对应图标
- ✅ **文件大小限制**：可配置单个文件大小和文件数量限制

## 🚀 快速开始

### 基础用法

```vue
<template>
  <FileManager v-model="fileList" />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { FileManager } from '/@/components/FileManager';
import type { FileItem } from '/@/components/FileManager';

const fileList = ref<FileItem[]>([]);
</script>
```

### 表单中使用

```vue
<template>
  <BasicForm @register="registerForm" />
</template>

<script setup lang="ts">
import { BasicForm, useForm } from '/@/components/Form';
import { FileManager } from '/@/components/FileManager';

const [registerForm] = useForm({
  schemas: [
    {
      field: 'attachments',
      label: '附件',
      component: 'FileManager',
      componentProps: {
        type: 'annex',
        limit: 5,
        maxSize: 10,
        buttonText: '上传附件',
        tipText: '支持 doc、docx、xlsx、pdf 等格式，单个文件不超过 10MB',
      },
    },
  ],
});
</script>
```

## 📋 Props 配置

| 参数 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` / `v-model` | 文件列表 | `FileItem[]` | `[]` |
| `type` | 业务类型（用于上传接口） | `string` | `'annex'` |
| `limit` | 文件数量限制，0 表示不限制 | `number` | `0` |
| `accept` | 允许上传的文件类型 | `string` | - |
| `maxSize` | 单个文件大小限制（MB） | `number` | `10` |
| `buttonText` | 上传按钮文字 | `string` | `'上传文件'` |
| `tipText` | 提示文本 | `string` | - |
| `showUploadButton` | 是否显示上传按钮 | `boolean` | `true` |
| `showFileList` | 是否显示文件列表 | `boolean` | `true` |
| `showPreview` | 是否显示预览按钮 | `boolean` | `true` |
| `showDownload` | 是否显示下载按钮 | `boolean` | `true` |
| `showDelete` | 是否显示删除按钮 | `boolean` | `true` |
| `showFileSize` | 是否显示文件大小 | `boolean` | `true` |
| `previewMode` | 预览模式 | `'inline' \| 'modal' \| 'newTab'` | `'modal'` |
| `enableOfficePreview` | 是否启用 Office 文档预览 | `boolean` | `true` |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `simple` | 简洁模式（点击文件名直接预览） | `boolean` | `false` |

## 🎯 Events

| 事件名 | 说明 | 回调参数 |
|--------|------|----------|
| `change` | 文件列表变化时触发 | `(fileList: FileItem[]) => void` |
| `preview` | 预览文件时触发 | `(file: FileItem) => void` |
| `download` | 下载文件时触发 | `(file: FileItem) => void` |
| `delete` | 删除文件时触发 | `(file: FileItem) => void` |

## 📝 FileItem 类型

```typescript
interface FileItem {
  fileId: string;           // 文件ID
  name: string;             // 文件名
  fileName?: string;        // 文件名（备用字段）
  fileExtension?: string;   // 文件扩展名
  fileSize?: number;        // 文件大小（字节）
  url?: string;             // 文件URL
  filePath?: string;        // 文件路径
  uploadTime?: string;      // 上传时间
}
```

## 🎨 高级用法

### 限制文件类型

```vue
<FileManager
  v-model="fileList"
  accept=".doc,.docx,.xls,.xlsx,.pdf"
  tipText="仅支持 Word、Excel、PDF 格式"
/>
```

### 禁用预览

```vue
<FileManager
  v-model="fileList"
  :showPreview="false"
  :enableOfficePreview="false"
/>
```

### 简洁模式

```vue
<FileManager
  v-model="fileList"
  simple
  :showUploadButton="false"
/>
```

### 监听事件

```vue
<template>
  <FileManager
    v-model="fileList"
    @preview="handlePreview"
    @download="handleDownload"
    @delete="handleDelete"
  />
</template>

<script setup lang="ts">
const handlePreview = (file: FileItem) => {
  console.log('预览文件:', file);
};

const handleDownload = (file: FileItem) => {
  console.log('下载文件:', file);
};

const handleDelete = (file: FileItem) => {
  console.log('删除文件:', file);
};
</script>
```

### 编程式上传

```vue
<template>
  <a-button @click="triggerUpload">手动上传</a-button>
  <FileManager ref="fileManagerRef" v-model="fileList" :showUploadButton="false" />
</template>

<script setup lang="ts">
const fileManagerRef = ref();

const triggerUpload = () => {
  fileManagerRef.value?.upload();
};
</script>
```

## 🔧 实例方法

| 方法名 | 说明 | 参数 | 返回值 |
|--------|------|------|--------|
| `upload` | 触发文件上传 | - | - |
| `getFileList` | 获取当前文件列表 | - | `FileItem[]` |

## 📄 支持的文件类型

### 可预览

- **图片**：png, jpg, jpeg, gif, bmp, webp, svg
- **Office 文档**：doc, docx, xls, xlsx, ppt, pptx（需要启用 `enableOfficePreview`）
- **PDF**：pdf

### 不可预览（仅支持下载）

- **视频**：mp4, avi, wmv, mpg, mpeg, mov, flv, mkv
- **音频**：mp3, wma, wav, flac
- **压缩包**：zip, rar, 7z, tar, gz
- **其他**：txt, json, xml 等

## 💡 使用建议

1. **在表单中使用**：推荐在 `BasicForm` 的 schema 中配置，可以自动处理表单验证和数据绑定
2. **文件类型限制**：使用 `accept` 属性限制上传文件类型，提高用户体验
3. **文件大小限制**：根据实际业务需求设置 `maxSize`，避免上传过大文件
4. **Office 文档预览**：如果不需要 Office 文档预览功能，可以设置 `enableOfficePreview: false` 以减少资源占用
5. **简洁模式**：在只读场景下，推荐使用 `simple` 模式，提供更简洁的文件列表展示

## 🔗 相关组件

- [FoxitDocEditor](../FoxitDocEditor/使用指引.txt) - Office 文档编辑和预览组件
- [Preview](../Preview/) - 图片预览组件
- [BasicForm](../Form/) - 表单组件

## 📞 问题反馈

如有问题或建议，请联系开发团队。

