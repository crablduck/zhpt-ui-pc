# 红头模板模块 - API 接口对接说明

## 📋 概述

本文档说明红头模板模块与后端接口的对接情况，包括字段映射、接口调用和数据转换。

---

## 🔌 接口地址映射

| 功能 | HTTP方法 | 接口地址 | 说明 |
|------|---------|---------|------|
| 列表查询 | GET | `/api/oa/doc/header/list` | 分页查询红头模板列表 |
| 创建 | POST | `/api/oa/doc/header` | 创建新红头模板 |
| 详情 | GET | `/api/oa/doc/header/{id}` | 获取红头模板详情 |
| 更新 | PUT | `/api/oa/doc/header/{id}` | 更新红头模板信息 |
| 删除 | DELETE | `/api/oa/doc/header/{id}` | 删除红头模板 |

---

## 🗂️ 字段映射表

### 列表/详情字段

| 后端字段（API） | 前端字段（显示） | 类型 | 说明 | 转换规则 |
|----------------|----------------|------|------|---------|
| `id` | `id` | string | 主键ID | 直接映射 |
| `headerName` | `headerName` / `name` | string | 红头模板名称 | 直接映射 |
| `docClassType` | `docClassType` / `scope` | string | 应用范围 | 直接映射 |
| `status` | `status` / `statusText` | number / string | 状态 | **0→禁用, 1→启用** |
| `footerType` | `footerType` | string | 底纹类型 | 直接映射 |
| `creatorUserId` | `creatorUserId` / `creator` | string | 创建人ID | 直接映射 |
| `creatorTime` | `creatorTime` / `createTime` | string | 创建时间 | 直接映射 |
| `lastModifyUserId` | `lastModifyUserId` / `updater` | string | 最后修改人ID | 直接映射 |
| `lastModifyTime` | `lastModifyTime` / `updateTime` | string | 最后修改时间 | 直接映射 |

### 表单提交字段

| 表单字段 | 后端字段 | 类型 | 必填 | 说明 |
|---------|---------|------|------|------|
| `headerName` | `headerName` | string | ✅ | 红头模板名称 |
| `docClassType` | `docClassType` | string | ✅ | 应用范围 |
| `status` | `status` | number | ✅ | 状态：0-禁用, 1-启用 |
| `footerType` | `footerType` | string | ❌ | 底纹类型（可选） |

---

## 📊 数据转换规则

### 1. 状态字段转换

**后端 → 前端（显示）**
```typescript
// 后端返回数字
status: 0 // 禁用
status: 1 // 启用

// 前端显示转换
const statusText = status === 1 ? '启用' : '禁用';
const statusColor = status === 1 ? 'green' : 'red';
```

**前端 → 后端（提交）**
```typescript
// 表单选择
{ label: '启用', value: 1 }
{ label: '禁用', value: 0 }

// 提交时直接使用数字
formData.status = 1; // 或 0
```

### 2. 应用范围选项（从字典获取）

**字典编码：** `OaDocClassType`

```typescript
// 字典编码
const DOC_CLASS_TYPE_DICT_CODE = 'OaDocClassType';

// 在组件中使用
import { useBaseStore } from '/@/store/modules/base';

const baseStore = useBaseStore();
const docClassTypeOptions = ref<any[]>([]);

// 加载字典数据
async function loadDictionaryData() {
  const typeList = await baseStore.getDictionaryData(DOC_CLASS_TYPE_DICT_CODE);
  docClassTypeOptions.value = Array.isArray(typeList) ? typeList : [];
}
```

**字典数据格式：**
```typescript
[
  { id: '1', fullName: '行政', enCode: 'xingzheng' },
  { id: '2', fullName: '党委', enCode: 'dangwei' },
  { id: '3', fullName: '行政办公室', enCode: 'xingzhengbangongshi' },
  // ... 实际数据由后端字典配置决定
]
```

---

## 🔄 API 调用示例

### 1. 分页查询列表

**请求参数：**
```typescript
{
  currentPage: 1,
  pageSize: 10,
  headerName: '模板名称', // 可选
  docClassType: '行政', // 可选
  status: 1, // 可选：0-禁用, 1-启用
  lastModifyUserName: '张三', // 可选
  startTime: '2024-01-01 00:00:00', // 可选
  endTime: '2024-12-31 23:59:59', // 可选
}
```

**响应数据：**
```typescript
{
  code: 0,
  msg: "success",
  data: {
    list: [
      {
        id: "xxx",
        headerName: "行政红头模板",
        docClassType: "行政",
        status: 1,
        footerType: "底纹A",
        creatorUserId: "user1",
        creatorTime: "2024-01-01 10:00:00",
        lastModifyUserId: "user2",
        lastModifyTime: "2024-01-10 15:30:00"
      }
    ],
    pagination: {
      currentPage: 1,
      pageSize: 10,
      total: 100
    }
  }
}
```

### 2. 创建红头模板

**请求参数：**
```typescript
{
  headerName: "新红头模板",
  docClassType: "党委",
  status: 1,
  footerType: "底纹B"
}
```

**响应数据：**
```typescript
{
  code: 0,
  msg: "创建成功",
  data: {}
}
```

### 3. 更新红头模板

**请求URL：** `PUT /api/oa/doc/header/{id}`

**请求参数：**
```typescript
{
  headerName: "更新后的名称",
  docClassType: "行政办公室",
  status: 0,
  footerType: "底纹C"
}
```

### 4. 删除红头模板

**请求URL：** `DELETE /api/oa/doc/header/{id}`

---

## 📂 文件结构

```
src/views/pub/document/redTemp/
├── index.vue              # 列表页面
├── RedTempForm.vue        # 表单页面（新建/编辑/查看）
├── types.ts               # 类型定义
└── API_MAPPING.md         # 本文档

src/api/pub/document/
└── redTemp.ts             # API 接口定义
```

---

## 📖 字典使用说明

### 字典编码：OaDocClassType

**用途：** 应用范围选择

**加载方式：**

1. **列表页面（index.vue）**
```typescript
import { useBaseStore } from '/@/store/modules/base';

const baseStore = useBaseStore();
const docClassTypeOptions = ref<any[]>([]);

// 组件挂载时加载
onMounted(() => {
  loadDictionaryData();
});

async function loadDictionaryData() {
  try {
    const typeList = await baseStore.getDictionaryData('OaDocClassType');
    docClassTypeOptions.value = Array.isArray(typeList) ? typeList : [];
  } catch (error) {
    console.error('字典加载失败:', error);
  }
}
```

2. **表单页面（RedTempForm.vue）**
```typescript
// 在模态框打开时加载
const [registerModal, { setModalProps, closeModal }] = useModalInner(async (data) => {
  // 加载字典数据
  await loadDictionaryData();
  
  // ... 其他初始化逻辑
});
```

3. **在表单配置中使用**
```typescript
{
  field: 'docClassType',
  label: '应用范围',
  component: 'Select',
  componentProps: computed(() => ({
    placeholder: '请选择应用范围',
    options: docClassTypeOptions.value, // 使用动态加载的字典数据
  })),
}
```

---

## 🔧 关键代码说明

### 1. API 接口文件（src/api/pub/document/redTemp.ts）

```typescript
/**
 * 分页查询红头模板列表
 */
export function getRedTempListApi(params: DocHeaderListParams) {
  return defHttp.get({
    url: '/api/oa/doc/header/list',
    params,
  });
}

/**
 * 创建红头模板
 */
export function createRedTempApi(data: DocHeaderCrForm) {
  return defHttp.post({
    url: '/api/oa/doc/header',
    data,
  });
}

/**
 * 更新红头模板
 */
export function updateRedTempApi(id: string, data: DocHeaderUpForm) {
  return defHttp.put({
    url: `/api/oa/doc/header/${id}`,
    data,
  });
}

/**
 * 删除红头模板
 */
export function deleteRedTempApi(id: string) {
  return defHttp.delete({
    url: `/api/oa/doc/header/${id}`,
  });
}

/**
 * 切换状态
 */
export function toggleRedTempStatusApi(id: string, status: number) {
  return defHttp.put({
    url: `/api/oa/doc/header/${id}`,
    data: { status },
  });
}
```

### 2. 类型定义（src/views/pub/document/redTemp/types.ts）

```typescript
/**
 * 状态枚举
 */
export enum RedTempStatus {
  Disabled = 0, // 禁用
  Enabled = 1, // 启用
}

/**
 * 前端展示数据类型
 */
export interface RedTempRecord {
  id: string;
  headerName: string;
  docClassType: string;
  status: number; // 0-禁用, 1-启用
  footerType?: string;
  // ... 其他字段
}

/**
 * 表单数据类型
 */
export interface RedTempFormData {
  headerName: string;
  docClassType: string;
  status: number;
  footerType?: string;
}
```

### 3. 列表页面关键代码

**列配置：**
```typescript
const columns: BasicColumn[] = [
  { title: '应用范围', dataIndex: 'docClassType' },
  { title: '名称', dataIndex: 'headerName' },
  { title: '更新人', dataIndex: 'lastModifyUserId' },
  { title: '更新时间', dataIndex: 'lastModifyTime' },
  {
    title: '状态',
    dataIndex: 'status',
    customRender: ({ record }) => {
      return record.status === 1 ? '启用' : '禁用';
    },
  },
];
```

**搜索表单：**
```typescript
const searchFormSchema: FormSchema[] = [
  {
    field: 'docClassType',
    label: '应用范围',
    component: 'Select',
    componentProps: {
      options: DOC_CLASS_TYPE_OPTIONS,
    },
  },
  {
    field: 'headerName',
    label: '名称',
    component: 'Input',
  },
  {
    field: 'status',
    label: '状态',
    component: 'Select',
    componentProps: {
      options: STATUS_OPTIONS, // [{ label: '启用', value: 1 }, ...]
    },
  },
];
```

---

## ⚠️ 注意事项

### 1. 状态值类型

- **后端使用 `number` 类型**：`0` 表示禁用，`1` 表示启用
- **前端显示时转换为字符串**："禁用" 或 "启用"
- **表单提交时使用数字**：确保提交的是 `0` 或 `1`，而不是字符串

### 2. 文件上传功能

当前 API 文档中**没有文件上传相关接口**，所以：
- RedTempForm.vue 中的文件上传功能已保留但注释了验证
- 如果后端添加文件上传接口，需要：
  1. 调整 `createRedTempApi` 和 `updateRedTempApi` 使用 FormData
  2. 或者创建单独的文件上传接口
  3. 在详情接口中返回文件信息

**建议后端添加：**
```typescript
// 文件上传接口（建议）
POST /api/oa/doc/header/upload
Content-Type: multipart/form-data

// 详情接口返回文件信息（建议）
{
  id: "xxx",
  headerName: "xxx",
  // ... 其他字段
  fileUrl: "http://example.com/files/xxx.docx", // 新增
  fileName: "template.docx" // 新增
}
```

### 3. 应用范围选项（使用字典）

**字典编码：** `OaDocClassType`

应用范围的选项不再硬编码，而是从后端字典系统动态获取：

```typescript
// 列表页面（index.vue）
const docClassTypeOptions = ref<any[]>([]);

onMounted(() => {
  loadDictionaryData();
});

async function loadDictionaryData() {
  const typeList = await baseStore.getDictionaryData('OaDocClassType');
  docClassTypeOptions.value = Array.isArray(typeList) ? typeList : [];
}
```

**优点：**
- ✅ 后端字典修改后，前端自动同步
- ✅ 无需前端代码修改
- ✅ 统一管理，易于维护

**字典值的使用：**
- 提交时使用 `fullName` 或 `enCode`（根据后端要求）
- 显示时使用 `fullName`

### 4. 时间范围查询

搜索表单中的时间范围查询使用 `[startTime, endTime]` 字段：
```typescript
{
  field: '[startTime, endTime]',
  component: 'RangePicker',
}
```

提交时会自动展开为：
```typescript
{
  startTime: '2024-01-01 00:00:00',
  endTime: '2024-12-31 23:59:59',
}
```

---

## ✅ 对接完成情况

| 功能 | 状态 | 说明 |
|------|------|------|
| 列表查询 | ✅ | 已完成字段映射 |
| 创建模板 | ✅ | 已完成字段映射 |
| 编辑模板 | ✅ | 已完成字段映射 |
| 删除模板 | ✅ | 已完成 |
| 切换状态 | ✅ | 基于更新接口实现 |
| 查看详情 | ✅ | 已完成字段映射 |
| 字典集成 | ✅ | 使用 `OaDocClassType` 字典 |
| 文件上传 | ✅ | 使用通用上传接口 `/api/common/upload` |

---

## 📤 文件上传实现

### 上传流程

1. **选择文件触发上传**
```typescript
async function beforeUpload(file) {
  // 1. 验证文件类型
  const isValidType = ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/pdf'].includes(file.type);
  
  // 2. 验证文件大小（10MB）
  const isLt10M = file.size / 1024 / 1024 < 10;
  
  // 3. 调用通用上传接口
  const uploadRes = await upload(file);
  
  // 4. 保存返回的 fileId
  const { fileId, fileName } = uploadRes.data;
  uploadedFileId.value = fileId;
  
  return false; // 阻止 Upload 组件默认行为
}
```

2. **提交表单时附带 fileId**
```typescript
async function handleSubmit() {
  const formData = {
    headerName: values.headerName,
    docClassType: values.docClassType,
    status: values.status,
    footerType: values.footerType,
    fileId: uploadedFileId.value, // 附带上传的文件ID
  };
  
  await createRedTempApi(formData);
}
```

### 上传接口

**接口地址：** `POST /api/common/upload`

**请求参数：**
```typescript
FormData {
  file: File
}
```

**返回数据：**
```typescript
{
  code: 200,
  data: {
    fileId: string,          // 文件ID（重要，需保存）
    fileName: string,        // 文件名
    originalName: string,    // 原始文件名
    fileSize: number,        // 文件大小
    filePath: string,        // 文件路径
    uploadTime: string,      // 上传时间
    filetype: string,        // 文件类型
  }
}
```

### 文件验证

- **支持格式：** `.doc`、`.docx`、`.pdf`
- **文件大小：** 最大 10MB
- **MIME 类型：**
  - `application/msword` (DOC)
  - `application/vnd.openxmlformats-officedocument.wordprocessingml.document` (DOCX)
  - `application/pdf` (PDF)

---

## 🧪 测试建议

### 1. 列表查询测试

```bash
GET /api/oa/doc/header/list?currentPage=1&pageSize=10
```

### 2. 创建测试

```bash
POST /api/oa/doc/header
Content-Type: application/json

{
  "headerName": "测试红头模板",
  "docClassType": "行政",
  "status": 1,
  "footerType": "测试底纹"
}
```

### 3. 更新测试

```bash
PUT /api/oa/doc/header/{id}
Content-Type: application/json

{
  "headerName": "更新后的模板",
  "docClassType": "党委",
  "status": 0,
  "footerType": "更新底纹"
}
```

### 4. 删除测试

```bash
DELETE /api/oa/doc/header/{id}
```

---

## 📞 联系方式

如有接口对接问题，请联系：
- 前端负责人：[姓名]
- 后端负责人：[姓名]

---

**文档版本：** v1.1  
**更新时间：** 2024-10-27  
**更新内容：** 集成字典 `OaDocClassType`，应用范围选项改为动态加载  
**维护人员：** [您的名字]

