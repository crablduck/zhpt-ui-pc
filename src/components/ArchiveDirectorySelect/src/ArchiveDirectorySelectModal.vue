<template>
  <BasicModal @register="registerModal" title="请选择归档路径" :width="900" :height="600" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <div class="folder-tree">
        <div class="tree-content">
          <div v-for="item in fileTreeData" :key="item.id" class="tree-root">
            <!-- 一级文件夹 -->
            <div class="tree-item" :class="{ active: selectedFolderId === item.id }" @click="selectFolder(item)">
              <Icon
                v-if="item.children && item.children.length > 0"
                :icon="item.expanded ? 'ant-design:caret-down-filled' : 'ant-design:caret-right-filled'"
                class="tree-expand-icon"
                @click.stop="toggleExpand(item)" />
              <Icon :icon="item.expanded ? 'ant-design:folder-open-filled' : 'ant-design:folder-filled'" class="tree-folder-icon" />
              <span class="tree-item-name">{{ item.name }}</span>
            </div>
            
            <!-- 二级文件夹 -->
            <div v-if="item.expanded && item.children && item.children.length" class="tree-children level-1">
              <div v-for="child in item.children" :key="child.id" class="tree-child-group">
                <div class="tree-item tree-child" :class="{ active: selectedFolderId === child.id }" @click="selectFolder(child)">
                  <Icon
                    v-if="child.children && child.children.length > 0"
                    :icon="child.expanded ? 'ant-design:caret-down-filled' : 'ant-design:caret-right-filled'"
                    class="tree-expand-icon"
                    @click.stop="toggleExpand(child)" />
                  <Icon :icon="child.expanded ? 'ant-design:folder-open-filled' : 'ant-design:folder-filled'" class="tree-folder-icon" />
                  <span class="tree-item-name">{{ child.name }}</span>
                </div>
                
                <!-- 三级文件夹 -->
                <div v-if="child.expanded && child.children && child.children.length" class="tree-children level-2">
                  <div
                    v-for="grandChild in child.children"
                    :key="grandChild.id"
                    class="tree-item tree-child"
                    :class="{ active: selectedFolderId === grandChild.id }"
                    @click="selectFolder(grandChild)">
                    <Icon :icon="'ant-design:folder-filled'" class="tree-folder-icon tree-folder-icon-leaf" />
                    <span class="tree-item-name">{{ grandChild.name }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧文件列表 -->
      <div class="file-list">
        <div class="list-header">
          <span class="header-item">名称</span>
          <span class="header-item">更新时间</span>
          <span class="header-item">更新人</span>
        </div>
        <div class="list-content">
          <div v-if="currentFiles.length === 0" class="empty-state">
            <a-empty description="暂无文件" />
          </div>
          <div v-else v-for="file in currentFiles" :key="file.id" class="file-item">
            <div class="file-info">
              <Icon :icon="getFileIcon(file)" class="file-icon" />
              <span class="file-name">{{ file.name }}</span>
            </div>
            <span class="file-time">{{ file.updateTime }}</span>
            <span class="file-user">{{ file.updateUser }}</span>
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
  import { ref, computed } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';

  const { createMessage } = useMessage();

  const emit = defineEmits(['register', 'select']);

  // 文件树数据（模拟数据，实际应从API获取）
  const fileTreeData = ref<any[]>([
    {
      id: '1',
      name: '公文归档',
      expanded: false,
      children: [
        {
          id: '1-1',
          name: '发文',
          expanded: false,
          children: [
            { id: '1-1-1', name: '10月份发文', expanded: false, children: [] },
            { id: '1-1-2', name: '11月份发文', expanded: false, children: [] },
          ],
        },
        {
          id: '1-2',
          name: '收文',
          expanded: false,
          children: [
            { id: '1-2-1', name: '10月份收文', expanded: false, children: [] },
            { id: '1-2-2', name: '11月份收文', expanded: false, children: [] },
          ],
        },
      ],
    },
    {
      id: '2',
      name: '会议纪要',
      expanded: false,
      children: [
        {
          id: '2-1',
          name: '2025年',
          expanded: false,
          children: [
            { id: '2-1-1', name: '第一季度', expanded: false, children: [] },
            { id: '2-1-2', name: '第二季度', expanded: false, children: [] },
          ],
        },
      ],
    },
  ]);

  // 模拟文件数据
  const mockFiles: Record<string, any[]> = {
    '1-1-1': [
      { id: 'f1', name: 'XXXX文件夹', type: 'folder', updateTime: '2025-08-11 17:35:32', updateUser: '' },
      { id: 'f2', name: 'XXXX公文1', type: 'file', updateTime: '2025-08-11 17:35:32', updateUser: 'XXX' },
      { id: 'f3', name: 'XXXX公文2', type: 'file', updateTime: '2025-08-10 12:00:00', updateUser: 'XXX' },
      { id: 'f4', name: 'XXXX公文3', type: 'file', updateTime: '2025-08-10 12:00:00', updateUser: 'XXX' },
    ],
  };

  const selectedFolderId = ref('');
  const selectedFolder = ref<any>(null);

  const [registerModal, { closeModal }] = useModalInner((data) => {
    // 重置状态
    selectedFolderId.value = '';
    selectedFolder.value = null;

    // 如果有初始数据，可以在这里处理
    if (data) {
      // 可以传入当前选中的文件夹ID
      if (data.selectedId) {
        selectedFolderId.value = data.selectedId;
        // 找到对应的文件夹对象
        findAndSelectFolder(fileTreeData.value, data.selectedId);
      }
    }
  });

  // 递归查找并选中文件夹
  function findAndSelectFolder(items: any[], targetId: string): boolean {
    for (const item of items) {
      if (item.id === targetId) {
        selectedFolder.value = item;
        return true;
      }
      if (item.children && item.children.length > 0) {
        if (findAndSelectFolder(item.children, targetId)) {
          return true;
        }
      }
    }
    return false;
  }

  // 当前选中文件夹的文件列表
  const currentFiles = computed(() => {
    if (!selectedFolderId.value) return [];
    return mockFiles[selectedFolderId.value] || [];
  });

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

  // 获取文件图标
  function getFileIcon(file: any) {
    if (file.type === 'folder') {
      return 'ant-design:folder-filled';
    }
    return 'ant-design:file-text-filled';
  }

  // 确认选择
  function handleConfirm() {
    if (!selectedFolder.value) {
      createMessage.warning('请选择一个归档目录');
      return;
    }

    const path = buildFolderPath(selectedFolder.value);
    emit('select', {
      folder: selectedFolder.value,
      path: path,
      id: selectedFolder.value.id,
      name: selectedFolder.value.name,
    });
    closeModal();
  }

  // 取消
  function handleCancel() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  .modal-content {
    display: flex;
    height: 480px;
    gap: 1px;
    background: #f0f0f0;
  }

  .folder-tree {
    flex: 0 0 340px;
    background: #fff;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    .tree-content {
      flex: 1;
      overflow-y: auto;
      padding: 8px;

      .tree-root {
        margin-bottom: 4px;
      }

      .tree-item {
        display: flex;
        align-items: center;
        padding: 6px 8px;
        cursor: pointer;
        border-radius: 4px;
        transition: all 0.2s;
        user-select: none;

        &:hover {
          background: #f5f5f5;
        }

        &.active {
          background: #e6f7ff;
          color: #1890ff;

          .tree-folder-icon {
            color: #1890ff;
          }
        }

        .tree-expand-icon {
          margin-right: 4px;
          font-size: 12px;
          color: #999;
          flex-shrink: 0;
        }

        .tree-folder-icon {
          margin-right: 8px;
          font-size: 16px;
          color: #faad14;
          flex-shrink: 0;

          &.tree-folder-icon-leaf {
            font-size: 14px;
            color: #faad14;
            opacity: 0.8;
          }
        }

        .tree-item-name {
          flex: 1;
          font-size: 14px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      }

      .tree-children {
        &.level-1 {
          margin-left: 16px;
        }

        &.level-2 {
          margin-left: 20px;
        }
      }
    }
  }

  .file-list {
    flex: 1;
    background: #fff;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    .list-header {
      display: flex;
      align-items: center;
      padding: 12px 16px;
      background: #fafafa;
      border-bottom: 1px solid #f0f0f0;
      font-weight: 500;
      color: #666;
      font-size: 14px;

      .header-item {
        &:nth-child(1) {
          flex: 1;
        }
        &:nth-child(2) {
          width: 180px;
          text-align: center;
        }
        &:nth-child(3) {
          width: 120px;
          text-align: center;
        }
      }
    }

    .list-content {
      flex: 1;
      overflow-y: auto;
      padding: 8px;

      .empty-state {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100%;
      }

      .file-item {
        display: flex;
        align-items: center;
        padding: 10px 16px;
        border-radius: 4px;
        transition: all 0.2s;
        cursor: pointer;

        &:hover {
          background: #f5f5f5;
        }

        .file-info {
          flex: 1;
          display: flex;
          align-items: center;
          overflow: hidden;

          .file-icon {
            margin-right: 8px;
            font-size: 18px;
            flex-shrink: 0;

            &.anticon-folder-filled {
              color: #faad14;
            }

            &.anticon-file-text-filled {
              color: #1890ff;
            }
          }

          .file-name {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
        }

        .file-time {
          width: 180px;
          text-align: center;
          color: #666;
          font-size: 13px;
        }

        .file-user {
          width: 120px;
          text-align: center;
          color: #666;
          font-size: 13px;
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

