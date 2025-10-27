# 红头模板文件上传实现说明

## 📋 实现概述

红头模板模块的文件上传功能已完成，使用通用上传接口 `/api/common/upload`。用户选择文件后自动上传，获取 `fileId`，在提交表单时将 `fileId` 发送给后端。

---

## 🔧 技术实现

### 1. 导入通用上传接口

```typescript
import { upload } from '/@/api/common';
```

**接口定义：** `src/api/common/index.ts`

```typescript
export function upload(file) {
  const formData = new FormData();
  formData.append('file', file);
  return defHttp.post({
    url: '/api/common/upload/',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
}
```

### 2. 状态管理

```typescript
const uploadedFileId = ref<string>(''); // 保存上传后的文件ID
const uploading = ref(false);           // 上传状态
```

### 3. 文件上传逻辑

```typescript
async function beforeUpload(file) {
  // 1. 验证文件类型
  const isValidType = [
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/pdf'
  ].includes(file.type);
  
  if (!isValidType) {
    createMessage.error('只能上传 DOC/DOCX/PDF 格式的文件！');
    return false;
  }
  
  // 2. 验证文件大小
  const isLt10M = file.size / 1024 / 1024 < 10;
  if (!isLt10M) {
    createMessage.error('文件大小不能超过 10MB！');
    return false;
  }
  
  // 3. 开始上传
  uploading.value = true;
  try {
    const uploadRes = await upload(file);
    
    if (!uploadRes.data) {
      throw new Error('文件上传失败');
    }
    
    // 4. 保存文件ID
    const { fileId, fileName } = uploadRes.data;
    uploadedFileId.value = fileId;
    
    createMessage.success(`文件 ${fileName || file.name} 上传成功`);
    console.log('文件上传成功，fileId:', fileId);
    
  } catch (error) {
    console.error('文件上传失败:', error);
    createMessage.error('文件上传失败，请重试');
    fileList.value = [];
    return Upload.LIST_IGNORE;
  } finally {
    uploading.value = false;
  }
  
  return false; // 阻止 Upload 组件默认上传行为
}
```

### 4. 文件移除处理

```typescript
function handleRemove() {
  fileList.value = [];
  uploadedFileId.value = ''; // 清空文件ID
}
```

### 5. 表单提交

```typescript
async function handleSubmit() {
  const values = await validate();
  
  // 验证文件是否已上传（新建时必须）
  if (!isEdit.value && !uploadedFileId.value) {
    createMessage.warning('请先上传红头模板文件');
    return;
  }

  // 构建提交数据
  const formData: any = {
    headerName: values.headerName,
    docClassType: values.docClassType,
    status: values.status,
    footerType: values.footerType,
  };
  
  // 添加文件ID（如果有上传文件）
  if (uploadedFileId.value) {
    formData.fileId = uploadedFileId.value;
  }

  // 提交到后端
  if (isEdit.value) {
    await updateRedTempApi(currentRecord.value.id, formData);
  } else {
    await createRedTempApi(formData);
  }
}
```

### 6. UI 组件

```vue
<Upload
  v-model:file-list="fileList"
  :before-upload="beforeUpload"
  @remove="handleRemove"
  :accept="'.doc,.docx,.pdf'"
  :max-count="1"
  :disabled="uploading"
>
  <Button 
    type="primary" 
    preIcon="ant-design:upload-outlined"
    :loading="uploading"
  >
    {{ uploading ? '上传中...' : '文件上传' }}
  </Button>
</Upload>
```

---

## 📤 上传接口详情

### 请求

**接口地址：** `POST /api/common/upload/`

**请求头：**
```
Content-Type: multipart/form-data
Authorization: Bearer <token>
```

**请求体：**
```
FormData {
  file: File
}
```

### 响应

**成功响应：**
```json
{
  "code": 200,
  "data": {
    "fileId": "123456789",
    "fileName": "template.docx",
    "originalName": "红头模板.docx",
    "fileSize": 1024000,
    "filePath": "uploads/2024/10/template.docx",
    "uploadTime": "2024-10-27 15:30:00",
    "filetype": "docx"
  }
}
```

**重要字段说明：**
- `fileId`: 文件唯一标识，需要保存并在创建红头模板时提交
- `fileName`: 服务器存储的文件名
- `originalName`: 用户上传的原始文件名
- `filePath`: 文件在服务器上的存储路径

---

## ✅ 文件验证规则

### 1. 文件类型验证

**支持格式：**
- `.doc` - Microsoft Word 文档（旧版）
- `.docx` - Microsoft Word 文档（新版）
- `.pdf` - PDF 文档

**MIME 类型：**
- `application/msword` (DOC)
- `application/vnd.openxmlformats-officedocument.wordprocessingml.document` (DOCX)
- `application/pdf` (PDF)

### 2. 文件大小验证

**最大限制：** 10MB

**验证代码：**
```typescript
const isLt10M = file.size / 1024 / 1024 < 10;
```

---

## 🔄 上传流程图

```
用户选择文件
     ↓
验证文件类型
     ↓
验证文件大小
     ↓
调用 upload(file)
     ↓
上传到服务器
     ↓
获取返回的 fileId
     ↓
保存 fileId 到 uploadedFileId
     ↓
文件显示在列表中
     ↓
用户填写其他表单字段
     ↓
点击提交
     ↓
将 fileId 附加到表单数据
     ↓
调用创建/更新接口
     ↓
完成
```

---

## 🎯 用户体验优化

### 1. 加载状态

- ✅ 上传按钮显示 loading 状态
- ✅ 上传中禁用上传按钮
- ✅ 按钮文字变为"上传中..."

```typescript
const uploading = ref(false);

// UI
:loading="uploading"
:disabled="uploading"
{{ uploading ? '上传中...' : '文件上传' }}
```

### 2. 错误提示

- ✅ 文件类型错误提示
- ✅ 文件大小超限提示
- ✅ 上传失败提示
- ✅ 未上传文件提交时提示

### 3. 成功提示

- ✅ 文件上传成功提示（显示文件名）
- ✅ 控制台日志记录 fileId

---

## 🧪 测试用例

### 测试场景 1：正常上传

1. 点击"新增"按钮
2. 选择一个 `.docx` 文件（< 10MB）
3. 等待上传完成
4. 填写其他必填字段
5. 点击"确定"提交

**预期结果：** 
- 文件上传成功提示
- 表单提交成功
- fileId 已包含在请求数据中

### 测试场景 2：文件类型错误

1. 点击"新增"按钮
2. 选择一个 `.txt` 文件
3. 查看错误提示

**预期结果：** 
- 显示"只能上传 DOC/DOCX/PDF 格式的文件！"
- 文件不会添加到列表

### 测试场景 3：文件过大

1. 点击"新增"按钮
2. 选择一个 > 10MB 的文件
3. 查看错误提示

**预期结果：** 
- 显示"文件大小不能超过 10MB！"
- 文件不会添加到列表

### 测试场景 4：未上传文件直接提交

1. 点击"新增"按钮
2. 不上传文件，直接填写其他字段
3. 点击"确定"

**预期结果：** 
- 显示"请先上传红头模板文件"
- 表单不会提交

### 测试场景 5：删除已上传的文件

1. 上传一个文件
2. 点击文件列表中的删除按钮
3. 再次提交表单

**预期结果：** 
- 文件从列表中移除
- uploadedFileId 被清空
- 提交时提示需要上传文件

---

## 📝 相关文件

| 文件路径 | 说明 |
|---------|------|
| `src/views/pub/document/redTemp/RedTempForm.vue` | 表单组件，包含文件上传逻辑 |
| `src/api/common/index.ts` | 通用上传接口定义 |
| `src/api/pub/document/redTemp.ts` | 红头模板 API 接口 |
| `src/views/pub/document/redTemp/types.ts` | 类型定义 |

---

## 🔍 调试技巧

### 1. 查看上传的 fileId

```typescript
console.log('文件上传成功，fileId:', fileId);
```

### 2. 查看提交的表单数据

```typescript
console.log('提交的表单数据:', formData);
```

### 3. 检查网络请求

在浏览器开发者工具的 Network 标签中：
- 查找 `/api/common/upload/` 请求
- 检查请求的 FormData
- 查看响应中的 `fileId`

---

## 🚀 后续优化建议

1. **文件预览：** 添加已上传文件的预览功能
2. **进度条：** 显示文件上传进度
3. **断点续传：** 支持大文件的断点续传
4. **文件管理：** 编辑时支持查看和替换已上传的文件
5. **批量上传：** 支持一次上传多个红头模板

---

**文档版本：** v1.0  
**更新时间：** 2024-10-27  
**维护人员：** [您的名字]

