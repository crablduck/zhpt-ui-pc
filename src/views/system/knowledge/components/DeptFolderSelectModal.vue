<template>
  <BasicModal @register="registerModal" :title="modalTitle" :width="modalWidth" :height="600" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <div class="select-container" :class="{ 'topic-mode': isNonDeptMode }">
        <!-- 左侧：科室选择 -->
        <div v-if="currentDocType === 'DEPT'" class="dept-section">
          <div class="section-header">
            <h3>选择科室</h3>
            <span class="section-subtitle">选择科室后可直接确定或继续选择具体文件夹</span>
          </div>
          <div class="dept-tree-container">
            <KnowledgeOrgTree title="组织机构" @select="handleDeptSelect" />
          </div>
        </div>

        <!-- 右侧：文件夹选择 -->
        <div class="folder-section" :class="{ 'full-width': isNonDeptMode }">
          <div class="section-header">
            <h3>选择文件夹（可选）</h3>
            <span class="section-subtitle" v-if="currentDocType === 'TOPIC'">专题信息库的文件夹，不选择则默认迁移到根目录</span>
            <span class="section-subtitle" v-else-if="currentDocType === 'PRIVATE'">个人知识库的文件夹，不选择则默认迁移到根目录</span>
            <span class="section-subtitle" v-else-if="selectedDept">{{ selectedDept.fullName }} 的文件夹，不选择则默认迁移到根目录</span>
            <span class="section-subtitle" v-else>请先选择科室</span>
          </div>
          <div class="folder-tree-container">
            <div v-if="!selectedDept && currentDocType === 'DEPT'" class="empty-state">
              <Icon icon="ant-design:folder-open-outlined" class="empty-icon" />
              <p>请先选择左侧的科室</p>
            </div>
            <div v-else-if="folderTreeData.length === 0 && !loading" class="empty-state">
              <Icon icon="ant-design:info-circle-outlined" class="empty-icon" style="color: #1890ff" />
              <p>{{ libraryName }}暂无文件夹</p>
              <p style="font-size: 12px; color: #999; margin-top: 8px">可直接点击确定迁移到{{ libraryName }}根目录</p>
            </div>
            <div v-else class="folder-tree">
              <div class="tree-header">
                <span class="tree-title">{{ treeTitle }}</span>
              </div>
              <div class="tree-content">
                <TreeNode v-for="item in folderTreeData" :key="item.id" :node="item" :level="0" />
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
  import { ref, computed, defineComponent, h } from 'vue';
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

  // 计算属性：是否为非科室模式（专题信息库或个人知识库）
  const isNonDeptMode = computed(() => {
    return currentDocType.value === 'TOPIC' || currentDocType.value === 'PRIVATE';
  });

  // 计算属性：知识库名称
  const libraryName = computed(() => {
    if (currentDocType.value === 'TOPIC') return '专题信息库';
    if (currentDocType.value === 'PRIVATE') return '个人知识库';
    return '该科室';
  });

  // 计算属性：树标题
  const treeTitle = computed(() => {
    if (currentDocType.value === 'TOPIC') return '专题信息库';
    if (currentDocType.value === 'PRIVATE') return '个人知识库';
    return selectedDept.value ? selectedDept.value.fullName + '知识库' : '知识库';
  });

  // 计算属性：是否可以确认
  const canConfirm = computed(() => {
    if (isNonDeptMode.value) {
      // 非科室模式下，不需要选择科室，直接可以确认
      return true;
    }
    // DEPT 模式下，需要选择科室
    return !!selectedDept.value;
  });

  // 计算属性：弹窗标题
  const modalTitle = computed(() => {
    if (currentDocType.value === 'TOPIC') return '选择目标专题信息库（可选择具体文件夹）';
    if (currentDocType.value === 'PRIVATE') return '选择目标个人知识库（可选择具体文件夹）';
    return '选择目标科室（可选择具体文件夹）';
  });

  // 计算属性：弹窗宽度
  const modalWidth = computed(() => {
    return isNonDeptMode.value ? 600 : 800;
  });

  // 打开弹窗
  async function open(docType?: string, isDept?: string) {
    // 重置状态
    selectedFolder.value = null;
    selectedFolderId.value = '';
    folderTreeData.value = [];
    currentDocType.value = docType || 'DEPT';

    // 如果是非科室模式（专题信息库或个人知识库），直接加载文件夹
    if (isNonDeptMode.value) {
      // 设置一个虚拟的科室对象，避免模板渲染错误
      const libraryNameText = currentDocType.value === 'PRIVATE' ? '个人知识库' : '专题信息库';
      selectedDept.value = {
        id: '0',
        fullName: libraryNameText,
      };
      await loadNonDeptFolderData();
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

  // 递归转换树节点数据（支持无限层级）
  function convertTreeNode(node: any): any {
    return {
      id: node.id,
      name: node.text,
      expanded: node.isexpand || false,
      children: node.childNodes && node.childNodes.length > 0 ? node.childNodes.map((child: any) => convertTreeNode(child)) : [],
    };
  }

  // 加载非科室模式（专题信息库或个人知识库）文件夹数据
  async function loadNonDeptFolderData() {
    try {
      loading.value = true;
      // 专题信息库和个人知识库不传递 deptId 参数
      const res = await getKnowledgeTree('0', '', currentDocType.value);
      const treeData = res.data || [];

      // 递归转换数据格式，支持无限层级
      folderTreeData.value = treeData.map((item: any) => convertTreeNode(item));
    } catch (error) {
      const libraryNameText = currentDocType.value === 'PRIVATE' ? '个人知识库' : '专题信息库';
      console.error(`加载${libraryNameText}文件夹数据失败:`, error);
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

      // 递归转换数据格式，支持无限层级
      folderTreeData.value = treeData.map((item: any) => convertTreeNode(item));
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
    if (isNonDeptMode.value) {
      // 非科室模式下（专题信息库或个人知识库），不需要科室名称
      const libraryNameText = libraryName.value;
      if (!selectedFolder.value) {
        return libraryNameText;
      }
      const folderPath = buildFolderPath(selectedFolder.value);
      return `${libraryNameText} > ${folderPath}`;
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
      const warningText = isNonDeptMode.value ? '请选择文件夹' : '请选择科室';
      createMessage.warning(warningText);
      return;
    }

    const fullPath = buildFullPath();

    if (isNonDeptMode.value) {
      // 非科室模式（专题信息库或个人知识库）下，没有科室概念
      const libraryNameText = libraryName.value;
      const targetFolder = selectedFolder.value || {
        id: '0',
        name: libraryNameText,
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

  // 递归树节点组件（支持无限层级）
  const TreeNode = defineComponent({
    name: 'TreeNode',
    props: {
      node: {
        type: Object,
        required: true,
      },
      level: {
        type: Number,
        default: 0,
      },
    },
    setup(props) {
      // 为每个节点创建 hover 状态
      const isHovered = ref(false);

      return () => {
        const node = props.node as any;

        // 计算左侧缩进（每层增加 16px）
        const paddingLeft = 16 + props.level * 16;

        // 判断是否选中
        const isActive = selectedFolderId.value === node.id;

        return h('div', [
          // 树节点主体
          h(
            'div',
            {
              class: ['tree-item', { active: isActive }],
              style: {
                paddingLeft: `${paddingLeft}px`,
                paddingTop: '8px',
                paddingBottom: '8px',
                paddingRight: '16px',
                minHeight: '38px',
                backgroundColor: isActive ? '#e6f7ff' : isHovered.value ? '#f5f5f5' : undefined,
                position: 'relative',
                cursor: 'pointer',
                transition: 'all 0.3s',
                display: 'flex',
                alignItems: 'center',
              },
              onClick: () => selectFolder(node),
              onMouseenter: () => {
                isHovered.value = true;
              },
              onMouseleave: () => {
                isHovered.value = false;
              },
            },
            [
              // 左侧蓝色高亮条
              isActive
                ? h('div', {
                    style: {
                      position: 'absolute',
                      left: '0',
                      top: '0',
                      bottom: '0',
                      width: '3px',
                      backgroundColor: '#1890ff',
                    },
                  })
                : null,
              h(Icon, {
                icon: node.expanded ? 'ant-design:folder-open-filled' : 'ant-design:folder-filled',
                class: 'tree-folder-icon',
                style: {
                  fontSize: '16px',
                  color: '#faad14',
                  marginRight: '8px',
                  flexShrink: '0',
                },
              }),
              h(
                'span',
                {
                  class: 'tree-item-name',
                  style: {
                    flex: '1',
                    fontSize: '14px',
                    color: isActive || isHovered.value ? '#1890ff' : '#333',
                    fontWeight: isActive ? '500' : 'normal',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    transition: 'color 0.3s',
                  },
                },
                node.name || '未命名文件夹',
              ),
              // 只有当有子节点时才显示展开/收起图标
              node.children && node.children.length > 0
                ? h(Icon, {
                    icon: node.expanded ? 'ant-design:down-outlined' : 'ant-design:right-outlined',
                    class: 'tree-expand-icon',
                    style: {
                      fontSize: '12px',
                      color: '#999',
                      marginLeft: '4px',
                      flexShrink: '0',
                    },
                    onClick: (e: Event) => {
                      e.stopPropagation();
                      toggleExpand(node);
                    },
                  })
                : null,
            ],
          ),
          // 子节点（递归渲染）
          node.expanded && node.children && node.children.length
            ? h(
                'div',
                {
                  class: 'tree-children',
                },
                node.children.map((child: any) =>
                  h(TreeNode, {
                    key: child.id,
                    node: child,
                    level: props.level + 1,
                  }),
                ),
              )
            : null,
        ]);
      };
    },
  });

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
