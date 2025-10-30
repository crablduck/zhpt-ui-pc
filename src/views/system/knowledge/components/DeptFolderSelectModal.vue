<template>
  <BasicModal @register="registerModal" :title="modalTitle" :width="modalWidth" :height="600" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <div class="select-container" :class="{ 'topic-mode': currentDocType === 'TOPIC' }">
        <!-- 左侧：科室选择 -->
        <div v-if="currentDocType !== 'TOPIC'" class="dept-section">
          <div class="section-header">
            <h3>选择科室</h3>
            <span class="section-subtitle">选择科室后可直接确定或继续选择具体文件夹</span>
          </div>
          <div class="dept-tree-container">
            <KnowledgeOrgTree title="组织机构" @select="handleDeptSelect" />
          </div>
        </div>

        <!-- 右侧：文件夹选择 -->
        <div class="folder-section" :class="{ 'full-width': currentDocType === 'TOPIC' }">
          <div class="section-header">
            <h3>{{ currentDocType === 'TOPIC' ? '选择文件夹（可选）' : '选择文件夹（可选）' }}</h3>
            <span class="section-subtitle" v-if="currentDocType === 'TOPIC'">专题信息库的文件夹，不选择则默认迁移到根目录</span>
            <span class="section-subtitle" v-else-if="selectedDept">{{ selectedDept.fullName }} 的文件夹，不选择则默认迁移到根目录</span>
            <span class="section-subtitle" v-else>请先选择科室</span>
          </div>
          <div class="folder-tree-container">
            <div v-if="!selectedDept && currentDocType !== 'TOPIC'" class="empty-state">
              <Icon icon="ant-design:folder-open-outlined" class="empty-icon" />
              <p>请先选择左侧的科室</p>
            </div>
            <div v-else-if="folderTreeData.length === 0 && !loading" class="empty-state">
              <Icon icon="ant-design:info-circle-outlined" class="empty-icon" style="color: #1890ff" />
              <p>{{ currentDocType === 'TOPIC' ? '专题信息库暂无文件夹' : '该科室暂无文件夹' }}</p>
              <p style="font-size: 12px; color: #999; margin-top: 8px">{{
                currentDocType === 'TOPIC' ? '可直接点击确定迁移到专题信息库根目录' : '可直接点击确定迁移到科室根目录'
              }}</p>
            </div>
            <div v-else class="folder-tree">
              <div class="tree-header">
                <span class="tree-title">{{ currentDocType === 'TOPIC' ? '专题信息库' : selectedDept.fullName + '知识库' }}</span>
              </div>
              <div class="tree-content">
                <div v-for="item in folderTreeData" :key="item.id">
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
        </div>
      </div>
    </div>

    <template #footer>
      <div class="modal-footer">
        <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
        <a-button type="primary" @click="handleConfirm" class="confirm-btn" :disabled="!canConfirm">确定</a-button>
      </div>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import KnowledgeOrgTree from '/@/components/Zhpt/Organize/src/KnowledgeOrgTree.vue';
  import { getKnowledgeTree } from '/@/api/extend/knowledge';

  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 定义事件
  const emit = defineEmits(['select']);

  // 选中的科室
  const selectedDept = ref<any>(null);
  const selectedFolderId = ref('');
  const selectedFolder = ref<any>(null);
  const folderTreeData = ref<any[]>([]);
  const loading = ref(false);
  const currentDocType = ref<string>('DEPT');

  // 计算属性：是否可以确认
  const canConfirm = computed(() => {
    if (currentDocType.value === 'TOPIC') {
      // TOPIC 模式下，不需要选择科室，直接可以确认
      return true;
    }
    // DEPT 模式下，需要选择科室
    return !!selectedDept.value;
  });

  // 计算属性：弹窗标题
  const modalTitle = computed(() => {
    return currentDocType.value === 'TOPIC' ? '选择目标专题信息库（可选择具体文件夹）' : '选择目标科室（可选择具体文件夹）';
  });

  // 计算属性：弹窗宽度
  const modalWidth = computed(() => {
    return currentDocType.value === 'TOPIC' ? 600 : 800;
  });

  // 打开弹窗
  async function open(docType?: string) {
    // 重置状态
    selectedFolder.value = null;
    selectedFolderId.value = '';
    folderTreeData.value = [];
    currentDocType.value = docType || 'DEPT';

    // 如果是 TOPIC 模式，直接加载专题信息库的文件夹
    if (currentDocType.value === 'TOPIC') {
      // TOPIC 模式下设置一个虚拟的科室对象，避免模板渲染错误
      selectedDept.value = {
        id: '0',
        fullName: '专题信息库',
      };
      await loadTopicFolderData();
    } else {
      // DEPT 模式下重置科室选择
      selectedDept.value = null;
    }

    openModal(true);
  }

  // 处理科室选择
  async function handleDeptSelect(selectedKeys: string[], node: any) {
    if (selectedKeys.length > 0 && node) {
      selectedDept.value = node;
      selectedFolderId.value = '';
      selectedFolder.value = null;

      // 加载该科室的文件夹树
      await loadFolderTreeData(node.id);
    }
  }

  // 加载专题信息库文件夹数据
  async function loadTopicFolderData() {
    try {
      loading.value = true;
      // 专题信息库不传递 deptId 参数
      const res = await getKnowledgeTree('0', '', currentDocType.value);
      const treeData = res.data || [];

      // 转换数据格式，适配页面显示
      folderTreeData.value = treeData.map((item: any) => ({
        id: item.id,
        name: item.text,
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
      console.error('加载专题信息库文件夹数据失败:', error);
      createMessage.error('加载文件夹数据失败');
      folderTreeData.value = [];
    } finally {
      loading.value = false;
    }
  }

  // 加载文件夹树数据
  async function loadFolderTreeData(deptId: string) {
    if (!deptId) {
      folderTreeData.value = [];
      return;
    }

    try {
      loading.value = true;
      const res = await getKnowledgeTree('0', deptId, currentDocType.value);
      const treeData = res.data || [];

      // 转换数据格式，适配页面显示
      folderTreeData.value = treeData.map((item: any) => ({
        id: item.id,
        name: item.text,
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
      console.error('加载文件夹树形数据失败:', error);
      createMessage.error('加载文件夹数据失败');
      folderTreeData.value = [];
    } finally {
      loading.value = false;
    }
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

  // 构建完整路径
  function buildFullPath(): string {
    if (currentDocType.value === 'TOPIC') {
      // TOPIC 模式下，不需要科室名称
      if (!selectedFolder.value) {
        return '专题信息库';
      }
      const folderPath = buildFolderPath(selectedFolder.value);
      return `专题信息库 > ${folderPath}`;
    }

    if (!selectedDept.value) return '';

    const deptName = selectedDept.value.fullName;

    // 如果没有选择文件夹，只显示科室名称
    if (!selectedFolder.value) {
      return `${deptName}`;
    }

    const folderPath = buildFolderPath(selectedFolder.value);
    return `${deptName} > ${folderPath}`;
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

    findPath(folderTreeData.value, folder.id);
    return path.join(' > ');
  }

  // 确认选择
  function handleConfirm() {
    if (!canConfirm.value) {
      createMessage.warning(currentDocType.value === 'TOPIC' ? '请选择文件夹' : '请选择科室');
      return;
    }

    const fullPath = buildFullPath();

    if (currentDocType.value === 'TOPIC') {
      // TOPIC 模式下，没有科室概念
      const targetFolder = selectedFolder.value || {
        id: '0',
        name: '专题信息库',
      };

      emit('select', {
        dept: null,
        folder: targetFolder,
        path: fullPath,
      });
    } else {
      // DEPT 模式下，如果没有选择文件夹，使用科室ID作为目标ID
      const targetFolder = selectedFolder.value || {
        id: selectedDept.value.id,
        name: selectedDept.value.fullName + '知识库',
      };

      emit('select', {
        dept: selectedDept.value,
        folder: targetFolder,
        path: fullPath,
      });
    }

    closeModal();
  }

  // 取消
  function handleCancel() {
    closeModal();
  }

  // 暴露方法
  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .modal-content {
    padding: 20px;
    height: 520px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .select-container {
    display: flex;
    height: 100%;
    gap: 20px;

    &.topic-mode {
      .folder-section {
        width: 100%;

        &.full-width {
          width: 100%;
        }
      }
    }

    .dept-section {
      width: 300px;
      border-right: 1px solid #f0f0f0;
      padding-right: 20px;
      display: flex;
      flex-direction: column;

      .section-header {
        margin-bottom: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid #f0f0f0;

        h3 {
          margin: 0 0 4px;
          font-size: 16px;
          font-weight: 600;
          color: #333;
        }

        .section-subtitle {
          font-size: 12px;
          color: #666;
        }
      }

      .dept-tree-container {
        flex: 1;
        overflow-y: auto;
      }
    }

    .folder-section {
      flex: 1;
      display: flex;
      flex-direction: column;

      .section-header {
        margin-bottom: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid #f0f0f0;

        h3 {
          margin: 0 0 4px;
          font-size: 16px;
          font-weight: 600;
          color: #333;
        }

        .section-subtitle {
          font-size: 12px;
          color: #666;
        }
      }

      .folder-tree-container {
        flex: 1;
        overflow-y: auto;

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: #999;

          .empty-icon {
            font-size: 48px;
            margin-bottom: 16px;
            color: #d9d9d9;
          }

          p {
            margin: 0;
            font-size: 14px;
          }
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
