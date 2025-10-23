<template>
  <BasicModal @register="registerModal" title="选择文件夹" :width="600" :height="600" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <div class="folder-tree">
        <div class="tree-header">
          <span class="tree-title">{{ currentDeptName ? currentDeptName + '知识库' : '知识库' }}</span>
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
  import { ref } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getKnowledgeTree } from '/@/api/extend/knowledge';

  interface Props {
    deptId?: string;
    deptName?: string;
  }

  const props = defineProps<Props>();
  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 文件树数据
  const fileTreeData = ref<any[]>([]);
  const selectedFolderId = ref('');
  const selectedFolder = ref<any>(null);
  const loading = ref(false);
  const currentDeptName = ref('');

  // 定义事件
  const emit = defineEmits(['select']);

  // 打开弹窗
  async function open(deptId?: string, deptName?: string) {
    selectedFolderId.value = '';
    selectedFolder.value = null;
    currentDeptName.value = deptName || props.deptName || '';
    openModal(true);

    // 加载树形数据
    await loadKnowledgeTreeData(deptId || props.deptId || '');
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

  // 从API加载知识库树形结构
  async function loadKnowledgeTreeData(deptId: string) {
    if (!deptId) {
      // 如果没有部门ID，清空树形数据
      fileTreeData.value = [];
      createMessage.warning('请先选择科室');
      return;
    }

    try {
      loading.value = true;
      const res = await getKnowledgeTree('0', deptId);
      // 处理API返回的树形数据，直接使用返回的树形结构
      const treeData = res.data || [];
      // 转换数据格式，适配页面显示
      fileTreeData.value = treeData.map((item: any) => ({
        id: item.id,
        name: item.text, // 使用text作为显示名称
        expanded: item.isexpand || false,
        children: item.childNodes
          ? item.childNodes.map((child: any) => ({
              id: child.id,
              name: child.text,
              expanded: child.isexpand || false,
              children: child.childNodes || [],
            }))
          : [],
      }));
    } catch (error) {
      console.error('加载知识库树形数据失败:', error);
      createMessage.error('加载树形数据失败');
      fileTreeData.value = [];
    } finally {
      loading.value = false;
    }
  }

  // 暴露方法
  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .modal-content {
    padding: 20px;
    height: 480px; /* 固定高度，减去标题栏和底部按钮的高度 */
    overflow-y: auto;
    display: flex;
    flex-direction: column;
  }

  .folder-tree {
    flex: 1;
    display: flex;
    flex-direction: column;

    .tree-header {
      padding: 8px 12px;
      background: #f5f5f5;
      border-radius: 4px;
      margin-bottom: 12px;
      flex-shrink: 0;

      .tree-title {
        font-weight: 600;
        color: #333;
      }
    }

    .tree-content {
      flex: 1;
      overflow-y: auto;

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
