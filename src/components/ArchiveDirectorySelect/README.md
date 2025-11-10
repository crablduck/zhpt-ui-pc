# 归档目录选择组件

## 组件说明

`ArchiveDirectorySelectModal` 是一个用于选择归档目录的弹窗组件，参考知识库的文件夹选择功能实现。

## 功能特性

- ✅ 左右分栏布局（左侧目录树，右侧文件列表）
- ✅ 三级目录树结构
- ✅ 文件夹展开/收起
- ✅ 选中状态高亮
- ✅ 构建完整路径（面包屑）
- ✅ 文件列表展示（名称、更新时间、更新人）
- ✅ 回填已选目录

## 使用方法

### 1. 基本用法

```vue
<template>
  <div>
    <!-- 触发按钮 -->
    <a-input
      v-model:value="archiveDirectory"
      placeholder="请选择归档目录"
      readonly
      @click="handleSelectDirectory" />

    <!-- 归档目录选择弹窗 -->
    <ArchiveDirectorySelectModal 
      doc-type="DISPATCH"
      @register="registerDirectoryModal" 
      @select="handleDirectorySelect" />
  </div>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { useModal } from '/@/components/Modal';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';

  const archiveDirectory = ref('');
  const selectedDirectoryId = ref('');

  const [registerDirectoryModal, { openModal: openDirectoryModal }] = useModal();

  function handleSelectDirectory() {
    openDirectoryModal(true, {
      selectedId: selectedDirectoryId.value, // 可选：回填已选目录
    });
  }

  function handleDirectorySelect(data: any) {
    // data 包含：
    // - folder: 文件夹对象
    // - path: 完整路径字符串（如："公文归档 > 发文 > 10月份发文"）
    // - id: 文件夹ID
    // - name: 文件夹名称
    archiveDirectory.value = data.path;
    selectedDirectoryId.value = data.id;
  }
</script>
```

### 2. 在归档弹窗中的完整示例

参考 `src/views/workFlow/components/modal/ArchiveModal.vue`：

```vue
<template>
  <BasicModal @register="registerModal" title="归档">
    <a-form>
      <a-form-item label="归档目录">
        <a-input
          v-model:value="formState.archiveDirectory"
          placeholder="请选择归档目录"
          readonly
          @click="handleSelectDirectory">
          <template #suffix>
            <span class="select-icon">...</span>
          </template>
        </a-input>
      </a-form-item>
    </a-form>
  </BasicModal>

  <ArchiveDirectorySelectModal 
    :doc-type="docType"
    @register="registerDirectoryModal" 
    @select="handleDirectorySelect" />
</template>

<script lang="ts" setup>
  import { reactive, ref } from 'vue';
  import { BasicModal, useModalInner, useModal } from '/@/components/Modal';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';

  const formState = reactive({
    archiveDirectory: '',
  });

  const selectedDirectoryId = ref('');

  const [registerModal, { closeModal }] = useModalInner((data) => {
    formState.archiveDirectory = data?.archiveDirectory || '';
    selectedDirectoryId.value = data?.archiveDirectoryId || '';
  });

  const [registerDirectoryModal, { openModal: openDirectoryModal }] = useModal();

  function handleSelectDirectory() {
    openDirectoryModal(true, {
      selectedId: selectedDirectoryId.value,
    });
  }

  function handleDirectorySelect(data: any) {
    formState.archiveDirectory = data.path;
    selectedDirectoryId.value = data.id;
  }
</script>
```

## 事件

### select

选择目录后触发

## 属性

### doc-type

- 类型：`'DISPATCH' | 'RECEIVE'`
- 说明：用于指定归档目录所属的公文类型（发文/收文）。默认值为 `'DISPATCH'`，建议在使用组件时显式传递，确保加载正确的目录树。

**参数**：

```typescript
{
  folder: any;      // 完整的文件夹对象
  path: string;     // 完整路径（如："公文归档 > 发文 > 10月份发文"）
  id: string;       // 文件夹ID
  name: string;     // 文件夹名称
}
```

## 数据结构

### 目录树数据

```typescript
interface FolderNode {
  id: string;           // 文件夹ID
  name: string;         // 文件夹名称
  expanded: boolean;    // 是否展开
  children: FolderNode[]; // 子文件夹
}
```

### 文件数据

```typescript
interface FileItem {
  id: string;           // 文件ID
  name: string;         // 文件名称
  type: 'folder' | 'file'; // 文件类型
  updateTime: string;   // 更新时间
  updateUser: string;   // 更新人
}
```

## 自定义数据源

当前组件使用模拟数据，实际使用时需要：

1. **修改目录树数据源**：

```typescript
// 在 ArchiveDirectorySelectModal.vue 中
import { getArchiveTreeApi } from '/@/api/archive';

async function loadArchiveTree() {
  const res = await getArchiveTreeApi();
  fileTreeData.value = res.data;
}
```

2. **修改文件列表数据源**：

```typescript
// 在 ArchiveDirectorySelectModal.vue 中
import { getArchiveFilesApi } from '/@/api/archive';

const currentFiles = computed(async () => {
  if (!selectedFolderId.value) return [];
  const res = await getArchiveFilesApi(selectedFolderId.value);
  return res.data;
});
```

## 样式定制

组件使用 scoped 样式，可通过深度选择器自定义：

```vue
<style>
  :deep(.folder-tree) {
    /* 自定义目录树样式 */
  }

  :deep(.file-list) {
    /* 自定义文件列表样式 */
  }
</style>
```

## 注意事项

1. 组件已集成在 `/src/components/ArchiveDirectorySelect/` 目录下
2. 默认弹窗宽度 900px，高度 600px
3. 左侧目录树宽度固定 340px
4. 支持三级目录结构，可根据需要扩展
5. 目前使用模拟数据，需要根据实际 API 调整数据获取逻辑

