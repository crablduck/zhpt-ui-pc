<template>
  <BasicModal @register="registerModal" title="选择文件夹" :width="500" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <div class="folder-tree">
        <div class="tree-header">
          <span class="tree-title">医务部知识库</span>
        </div>
        <div class="tree-content">
          <div v-for="item in fileTreeData" :key="item.id">
            <div class="tree-item" :class="{ active: selectedFolderId === item.id }" @click="selectFolder(item)">
              <Icon :icon="item.expanded ? 'ant-design:folder-open-filled' : 'ant-design:folder-filled'" class="tree-folder-icon" />
              <span class="tree-item-name">{{ item.name }}</span>
              <Icon
                v-if="item.children && item.children.length > 0"
                :icon="item.expanded ? 'ant-design:down-outlined' : 'ant-design:right-outlined'"
                class="tree-expand-icon"
                @click.stop="toggleExpand(item)" />
            </div>
            <!-- 子文件夹（独立渲染） -->
            <div v-if="item.expanded && item.children && item.children.length" class="tree-children">
              <div
                v-for="child in item.children"
                :key="child.id"
                class="tree-item tree-child"
                :class="{ active: selectedFolderId === child.id }"
                @click="selectFolder(child)">
                <Icon :icon="child.expanded ? 'ant-design:folder-open-filled' : 'ant-design:folder-filled'" class="tree-folder-icon" />
                <span class="tree-item-name">{{ child.name }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="modal-footer">
        <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
        <a-button type="primary" @click="handleConfirm" class="confirm-btn" :disabled="!selectedFolder">确定</a-button>
      </div>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';

  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 文件树数据
  const fileTreeData = ref<any[]>([]);
  const selectedFolderId = ref('');
  const selectedFolder = ref<any>(null);

  // 定义事件
  const emit = defineEmits(['select']);

  // 打开弹窗
  function open() {
    selectedFolderId.value = '';
    selectedFolder.value = null;
    openModal(true);
  }

  // 选择文件夹
  function selectFolder(folder: any) {
    selectedFolderId.value = folder.id;
    selectedFolder.value = folder;
  }

  // 切换文件夹展开/收起
  function toggleExpand(folder: any) {
    folder.expanded = !folder.expanded;
  }

  // 构建文件夹路径
  function buildFolderPath(folder: any): string {
    const path: string[] = [];

    function findPath(items: any[], targetId: string, currentPath: string[] = []): boolean {
      for (const item of items) {
        const newPath = [...currentPath, item.name];
        if (item.id === targetId) {
          path.push(...newPath);
          return true;
        }
        if (item.children && item.children.length > 0) {
          if (findPath(item.children, targetId, newPath)) {
            return true;
          }
        }
      }
      return false;
    }

    findPath(fileTreeData.value, folder.id);
    return path.join(' > ');
  }

  // 确认选择
  function handleConfirm() {
    if (!selectedFolder.value) {
      createMessage.warning('请选择一个文件夹');
      return;
    }

    const path = buildFolderPath(selectedFolder.value);
    emit('select', selectedFolder.value, path);
    closeModal();
  }

  // 取消
  function handleCancel() {
    closeModal();
  }

  // 从测试数据加载文件树
  async function loadTreeFromTestData() {
    try {
      const res = await fetch('/src/views/system/knowledge/testData.JSON');
      const json = await res.json();
      // 构建树：将扁平的tree按parentId组织
      const byId: Record<string, any> = {};
      json.tree.forEach((n: any) => {
        byId[n.id] = { ...n, children: [], expanded: n.parentId == null };
      });
      const roots: any[] = [];
      json.tree.forEach((n: any) => {
        if (n.parentId == null) roots.push(byId[n.id]);
        else byId[n.parentId]?.children.push(byId[n.id]);
      });
      fileTreeData.value = roots;
    } catch (error) {
      console.error('加载文件树失败:', error);
    }
  }

  // 初始化
  onMounted(() => {
    loadTreeFromTestData();
  });

  // 暴露方法
  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .modal-content {
    padding: 20px;
    max-height: 400px;
    overflow-y: auto;
  }

  .folder-tree {
    .tree-header {
      padding: 8px 12px;
      background: #f5f5f5;
      border-radius: 4px;
      margin-bottom: 12px;

      .tree-title {
        font-weight: 600;
        color: #333;
      }
    }

    .tree-content {
      .tree-item {
        display: flex;
        align-items: center;
        padding: 8px 12px;
        cursor: pointer;
        border-radius: 4px;
        transition: all 0.3s;

        &:hover {
          background: #f0f8ff;
        }

        &.active {
          background: #e6f7ff;
          color: #1890ff;
        }

        .tree-folder-icon {
          margin-right: 8px;
          font-size: 16px;
          color: #faad14;
        }

        .tree-item-name {
          flex: 1;
          font-size: 14px;
        }

        .tree-expand-icon {
          font-size: 12px;
          color: #999;
          cursor: pointer;
          padding: 2px;
          border-radius: 2px;

          &:hover {
            background: #e6f7ff;
            color: #1890ff;
          }
        }
      }

      .tree-children {
        margin-left: 20px;

        .tree-child {
          padding-left: 20px;
        }
      }
    }
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 24px;
    border-top: 1px solid #f0f0f0;

    .cancel-btn {
      background: #fff;
      border-color: #d9d9d9;
      color: #666;
    }

    .confirm-btn {
      background: #1890ff;
      border-color: #1890ff;
      color: #fff;

      &:disabled {
        background: #f5f5f5;
        border-color: #d9d9d9;
        color: #bfbfbf;
        cursor: not-allowed;
      }
    }
  }
</style>
