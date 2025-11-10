<template>
  <BasicModal @register="registerModal" title="请选择归档路径" :width="900" :height="600" :showOkBtn="false" :showCancelBtn="false">
    <ASpin :spinning="loading" tip="加载中...">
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
          <ASpin :spinning="fileListLoading" tip="加载中...">
            <div v-if="currentFiles.length === 0" class="empty-state">
              <AEmpty :description="selectedFolderId ? '暂无文件' : '请选择文件夹'" />
            </div>
            <div 
              v-else 
              v-for="file in currentFiles" 
              :key="file.id" 
              class="file-item"
              :class="{ 
                active: file.objType === 'FOLDER' && selectedFolderId === file.id,
                'folder-item': file.objType === 'FOLDER'
              }"
              @click="file.objType === 'FOLDER' ? handleFileItemClick(file) : null">
              <div class="file-info">
                <Icon :icon="getFileIcon(file)" class="file-icon" />
                <span class="file-name">{{ file.fileName }}</span>
              </div>
              <span class="file-time">{{ file.lastModifyTime || '-' }}</span>
              <span class="file-user">{{ file.lastModifyUser || '-' }}</span>
            </div>
          </ASpin>
        </div>
      </div>
    </div>
    </ASpin>

    <template #footer>
      <div class="modal-footer">
        <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
        <a-button type="primary" @click="handleConfirm" class="confirm-btn" :disabled="!selectedFolder">确定</a-button>
      </div>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, watch } from 'vue';
  import { Spin as ASpin, Empty as AEmpty } from 'ant-design-vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getDocArchiveTree, getKnowledgeList, type TreeNode, type KnowledgeItem } from '/@/api/pub/knowledge';

  const { createMessage } = useMessage();

  const emit = defineEmits(['register', 'select']);

  // 文档类型
  type DocType = 'DISPATCH' | 'RECEIVE';

  const props = withDefaults(
    defineProps<{
      docType?: DocType;
    }>(),
    {
      docType: 'DISPATCH',
    },
  );

  // 定义内部树节点类型
  interface InternalTreeNode {
    id: string;
    name: string;
    expanded: boolean;
    children: InternalTreeNode[];
    hasChildren: boolean;
  }

  // 文件树数据
  const fileTreeData = ref<InternalTreeNode[]>([]);
  const loading = ref(false);
  const selectedFolderId = ref('');
  const selectedFolder = ref<InternalTreeNode | null>(null);
  const docType = ref<DocType>(props.docType);

  watch(
    () => props.docType,
    value => {
      if (value) {
        docType.value = value;
      }
    },
  );
  
  // 文件列表数据
  const currentFiles = ref<KnowledgeItem[]>([]);
  const fileListLoading = ref(false);
  
  // 当前右侧列表的父文件夹（用于右侧文件夹点击时构建正确路径）
  const currentParentFolder = ref<InternalTreeNode | null>(null);

  const [registerModal, { closeModal }] = useModalInner(async (data) => {
    // 重置状态
    selectedFolderId.value = '';
    selectedFolder.value = null;
    fileTreeData.value = [];
    currentFiles.value = [];
    currentParentFolder.value = null;

    // 如果有初始数据，可以在这里处理
    if (data) {
      // 设置公文类型
      if (data.type) {
        docType.value = data.type;
      } else {
        docType.value = props.docType;
      }
      
      // 加载树数据
      await loadTreeData();

      // 可以传入当前选中的文件夹ID
      if (data.selectedId) {
        await handleInitialSelection(data.selectedId, data.selectedParentId);
      }
    }
  });

  // 加载树数据
  async function loadTreeData() {
    try {
      loading.value = true;
      const response = await getDocArchiveTree(docType.value);
      const treeNodes = response.data;
      
      // API 返回树节点数组，直接转换
      if (treeNodes && Array.isArray(treeNodes)) {
        fileTreeData.value = convertTreeData(treeNodes);
      } else {
        fileTreeData.value = [];
      }
    } catch (error) {
      console.error('加载归档树数据失败:', error);
      createMessage.error('加载归档目录失败');
      fileTreeData.value = [];
    } finally {
      loading.value = false;
    }
  }

  // 转换树数据格式
  function convertTreeData(nodes: TreeNode[]): InternalTreeNode[] {
    if (!nodes || !Array.isArray(nodes)) {
      return [];
    }
    
    return nodes.map(node => ({
      id: node.id || '',
      name: node.text || node.title || '未命名',
      expanded: node.isexpand === true, // 使用严格判断
      children: node.childNodes && node.childNodes.length > 0 ? convertTreeData(node.childNodes) : [],
      hasChildren: node.hasChildren === true || (node.childNodes && node.childNodes.length > 0),
    }));
  }

  // 递归查找并选中文件夹
  function findAndSelectFolder(items: InternalTreeNode[], targetId: string): boolean {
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

  // 处理初始选择（回显）
  async function handleInitialSelection(targetId: string, parentId?: string) {
    selectedFolderId.value = targetId;
    
    // 如果提供了 parentId，直接使用
    if (parentId) {
      const foundParent = findAndSelectFolder(fileTreeData.value, parentId);
      if (foundParent && selectedFolder.value) {
        currentParentFolder.value = selectedFolder.value;
        await loadFileList(parentId);
        
        // 在加载的列表中选中目标文件夹
        const targetFile = currentFiles.value.find(f => f.id === targetId);
        if (targetFile && targetFile.objType === 'FOLDER') {
          const folderNode: InternalTreeNode = {
            id: targetFile.id,
            name: targetFile.fileName || '未命名',
            expanded: false,
            children: [],
            hasChildren: false,
          };
          (folderNode as any).parentPath = buildFolderPath(selectedFolder.value);
          selectedFolder.value = folderNode;
        }
        return;
      }
    }
    
    // 先尝试在树中找到该文件夹
    const foundInTree = findAndSelectFolder(fileTreeData.value, targetId);
    
    if (foundInTree && selectedFolder.value) {
      // 在树中找到了，加载其子内容
      currentParentFolder.value = selectedFolder.value;
      await loadFileList(targetId);
    } else {
      // 树中没找到，可能是右侧列表中的文件夹（动态加载的）
      // 尝试通过 API 获取该文件夹的详细信息
      await handleDynamicFolderSelection(targetId);
    }
  }

  // 处理动态文件夹的选择（不在树结构中的文件夹）
  async function handleDynamicFolderSelection(targetId: string) {
    try {
      // 通过查询该文件夹的详细信息来获取其 parentId
      const response = await getKnowledgeList({
        parentId: '', 
        docType: 'TOPIC',
        objType: 'FOLDER',
        pageSize: 1000,
        currentPage: 1,
      });

      const allFolders = response.data?.list || [];
      const targetFolder = allFolders.find(f => f.id === targetId);
      
      if (targetFolder && targetFolder.parentId) {
        // 找到了目标文件夹，获取其 parentId
        // 在树中找到父文件夹
        const foundParent = findAndSelectFolder(fileTreeData.value, targetFolder.parentId);
        
        if (foundParent && selectedFolder.value) {
          // 找到了父文件夹，加载其子内容
          currentParentFolder.value = selectedFolder.value;
          await loadFileList(targetFolder.parentId);
          
          // 在加载的列表中选中目标文件夹
          const targetFile = currentFiles.value.find(f => f.id === targetId);
          if (targetFile) {
            const folderNode: InternalTreeNode = {
              id: targetFile.id,
              name: targetFile.fileName || '未命名',
              expanded: false,
              children: [],
              hasChildren: false,
            };
            (folderNode as any).parentPath = buildFolderPath(selectedFolder.value);
            selectedFolder.value = folderNode;
            selectedFolderId.value = targetId;
          }
        } else {
          // 父文件夹也不在树中，递归查找
          await searchInFolderChildren(targetId, targetFolder.parentId, fileTreeData.value);
        }
      }
    } catch (error) {
      console.error('查找文件夹失败:', error);
    }
  }

  // 在指定父级文件夹的子内容中查找目标文件夹
  async function searchInFolderChildren(targetId: string, parentId: string, folders: InternalTreeNode[]): Promise<boolean> {
    for (const folder of folders) {
      if (folder.id === parentId) {
        // 找到了父文件夹
        selectedFolder.value = folder;
        currentParentFolder.value = folder;
        await loadFileList(parentId);
        
        // 在加载的列表中选中目标文件夹
        const targetFile = currentFiles.value.find(f => f.id === targetId);
        if (targetFile) {
          const folderNode: InternalTreeNode = {
            id: targetFile.id,
            name: targetFile.fileName || '未命名',
            expanded: false,
            children: [],
            hasChildren: false,
          };
          (folderNode as any).parentPath = buildFolderPath(folder);
          selectedFolder.value = folderNode;
          selectedFolderId.value = targetId;
          return true;
        }
      }

      // 递归查找
      if (folder.children && folder.children.length > 0) {
        const found = await searchInFolderChildren(targetId, parentId, folder.children);
        if (found) return true;
      }
    }
    
    return false;
  }

  // 加载文件列表
  async function loadFileList(parentId: string) {
    if (!parentId) {
      currentFiles.value = [];
      return;
    }

    try {
      fileListLoading.value = true;
      const response = await getKnowledgeList({
        parentId,
        docType: 'TOPIC', // 专题资料库
        objType: 'FOLDER,FILE,DOC', // 查询所有类型
        pageSize: 100, // 暂时不分页
        currentPage: 1,
        sort: 'DESC',
      });

      // 处理返回数据
      const result = response.data;
      currentFiles.value = result?.list || [];
    } catch (error) {
      console.error('加载文件列表失败:', error);
      currentFiles.value = [];
    } finally {
      fileListLoading.value = false;
    }
  }

  // 选择文件夹（左侧树点击）
  async function selectFolder(folder: InternalTreeNode) {
    selectedFolderId.value = folder.id;
    selectedFolder.value = folder;
    
    // 保存当前父文件夹，用于右侧文件夹点击时构建正确路径
    currentParentFolder.value = folder;
    
    // 加载该文件夹下的文件列表
    await loadFileList(folder.id);
  }

  // 处理右侧文件列表中文件夹的点击
  function handleFileItemClick(file: KnowledgeItem) {
    if (file.objType !== 'FOLDER') {
      return;
    }

    // 将文件对象转换为树节点格式，并保存父路径信息
    const folderNode: InternalTreeNode = {
      id: file.id,
      name: file.fileName || '未命名',
      expanded: false,
      children: [],
      hasChildren: false,
    };

    // 使用 currentParentFolder（左侧选中的文件夹）的路径作为父路径
    // 这样同级文件夹点击时不会互相影响
    if (currentParentFolder.value) {
      (folderNode as any).parentPath = buildFolderPath(currentParentFolder.value);
    }

    // 只选中该文件夹，不加载子内容（保持当前列表不变）
    selectedFolderId.value = file.id;
    selectedFolder.value = folderNode;
  }

  // 切换文件夹展开/收起
  function toggleExpand(folder: InternalTreeNode) {
    folder.expanded = !folder.expanded;
  }

  // 构建文件夹路径
  function buildFolderPath(folder: InternalTreeNode): string {
    // 如果是右侧点击的文件夹，使用保存的父路径
    if ((folder as any).parentPath) {
      const parentPath = (folder as any).parentPath;
      return parentPath ? `${parentPath} > ${folder.name}` : folder.name;
    }

    // 否则从树中查找路径
    const path: string[] = [];

    function findPath(items: InternalTreeNode[], targetId: string, currentPath: string[] = []): boolean {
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
  function getFileIcon(file: KnowledgeItem) {
    if (file.objType === 'FOLDER') {
      return 'ant-design:folder-filled';
    }
    if (file.objType === 'DOC' || file.objType === 'FILE') {
      return 'ant-design:file-text-filled';
    }
    return 'ant-design:file-filled';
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
      // 添加 parentId，用于回显时快速定位
      parentId: currentParentFolder.value?.id || null,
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
      min-height: 200px;

      .empty-state {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100%;
        min-height: 200px;
      }

      .file-item {
        display: flex;
        align-items: center;
        padding: 10px 16px;
        border-radius: 4px;
        transition: all 0.2s;
        cursor: default;

        &.folder-item {
          cursor: pointer;

          &:hover {
            background: #f5f5f5;
          }

          &.active {
            background: #e6f7ff;
            color: #1890ff;

            .file-icon {
              color: #1890ff !important;
            }
          }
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

            &.anticon-file-text-filled,
            &.anticon-file-filled {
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

