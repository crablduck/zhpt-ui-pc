# 红头模板管理模块

## 📋 模块说明

红头模板管理模块用于维护公文红头模板，支持模板的创建、编辑、查看、删除和状态切换等功能。

## 🎯 功能列表

- ✅ 红头模板列表展示（分页、搜索）
- ✅ 创建红头模板
- ✅ 编辑红头模板
- ✅ 查看红头模板详情
- ✅ 删除红头模板
- ✅ 启用/禁用状态切换
- ✅ 字典集成（应用范围）
- ✅ 文件上传（使用通用上传接口）

## 📁 文件结构

```
src/views/pub/document/redTemp/
├── index.vue           # 列表页面（主页面）
├── RedTempForm.vue     # 表单页面（新建/编辑/查看）
├── types.ts            # TypeScript 类型定义
├── API_MAPPING.md      # 接口对接文档
└── README.md           # 本文件
```

## 🔧 技术要点

### 1. 字典集成

**字典编码：** `OaDocClassType`

应用范围选项使用字典动态加载，不再硬编码：

```typescript
import { useBaseStore } from '/@/store/modules/base';

const baseStore = useBaseStore();
const docClassTypeOptions = ref<any[]>([]);

// 加载字典数据
async function loadDictionaryData() {
  const typeList = await baseStore.getDictionaryData('OaDocClassType');
  docClassTypeOptions.value = Array.isArray(typeList) ? typeList : [];
}
```

### 2. 字段映射

| 后端字段 | 前端展示字段 | 说明 |
|---------|------------|------|
| `headerName` | `name` | 红头模板名称 |
| `docClassType` | `scope` | 应用范围 |
| `status` | `statusText` | 状态（0-禁用，1-启用） |
| `creatorUserId` | `creator` | 创建人 |
| `creatorTime` | `createTime` | 创建时间 |
| `lastModifyUserId` | `updater` | 最后修改人 |
| `lastModifyTime` | `updateTime` | 最后修改时间 |

### 3. 状态管理

状态使用数字类型：
- `0` - 禁用
- `1` - 启用

```typescript
export enum RedTempStatus {
  Disabled = 0,
  Enabled = 1,
}
```

## 🚀 快速开始

### 1. 配置后端字典

确保后端已配置字典 `OaDocClassType`，包含应用范围的选项：

```json
[
  { "id": "1", "fullName": "行政", "enCode": "xingzheng" },
  { "id": "2", "fullName": "党委", "enCode": "dangwei" },
  { "id": "3", "fullName": "行政办公室", "enCode": "xingzhengbangongshi" }
]
```

### 2. 路由配置

确保在路由中添加了红头模板管理的路由：

```typescript
{
  path: 'redTemp',
  name: 'RedTempManagement',
  component: () => import('/@/views/pub/document/redTemp/index.vue'),
  meta: {
    title: '红头模板管理',
  },
}
```

### 3. API 端点

确保后端提供以下 API 端点：

- `POST /api/redHeaderTemplate/getList` - 获取列表
- `POST /api/redHeaderTemplate/create` - 创建模板
- `POST /api/redHeaderTemplate/update` - 更新模板
- `DELETE /api/redHeaderTemplate/delete` - 删除模板
- `POST /api/redHeaderTemplate/toggleStatus` - 切换状态
- `POST /api/redHeaderTemplate/uploadFile` - 上传文件（可选）

## 📝 使用示例

### 列表页面

```vue
<template>
  <div class="zhpt-content-wrapper">
    <BasicTable @register="registerTable">
      <!-- 表格操作按钮 -->
      <template #toolbar>
        <Button type="primary" @click="handleCreate">
          <template #icon><Icon icon="ant-design:plus-outlined" /></template>
          新增
        </Button>
      </template>
      
      <!-- 操作列 -->
      <template #action="{ record }">
        <TableAction :actions="getTableActions(record)" />
      </template>
    </BasicTable>
  </div>
</template>
```

### 表单页面

```vue
<template>
  <BasicModal 
    v-bind="$attrs"
    @register="registerModal"
    :title="getTitle"
    :width="800"
    @ok="handleSubmit"
  >
    <BasicForm @register="registerForm" />
  </BasicModal>
</template>
```

## 🐛 已知问题

### 1. 文件上传

**状态：** ✅ 已完成

**说明：** 文件上传功能已实现，使用通用上传接口 `/api/common/upload`。

**实现细节：**
```typescript
// 1. 选择文件后自动上传
async function beforeUpload(file) {
  const uploadRes = await upload(file);
  uploadedFileId.value = uploadRes.data.fileId; // 保存文件ID
}

// 2. 提交表单时附带文件ID
const formData = {
  // ... 其他字段
  fileId: uploadedFileId.value,
};
```

**支持格式：** DOC、DOCX、PDF（最大 10MB）

### 2. 字典值的选择

**说明：** 目前使用 `fullName` 作为提交值，如果后端需要 `enCode` 或 `id`，需要调整代码。

## 📚 相关文档

- [API 对接文档](./API_MAPPING.md) - 详细的接口对接说明
- [类型定义](./types.ts) - TypeScript 类型定义

## 🤝 贡献指南

如需修改本模块，请遵循以下步骤：

1. 修改类型定义（`types.ts`）
2. 更新 API 接口（`src/api/pub/document/redTemp.ts`）
3. 修改列表页面（`index.vue`）
4. 修改表单页面（`RedTempForm.vue`）
5. 更新文档（`API_MAPPING.md`）

## 📞 联系方式

如有问题，请联系：

- 前端负责人：[姓名]
- 后端负责人：[姓名]

---

**文档版本：** v1.1  
**更新时间：** 2024-10-27  
**维护人员：** [您的名字]

