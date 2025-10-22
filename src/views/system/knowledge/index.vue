<template>
  <div class="knowledge-layout">
    <div class="knowledge-sidebar">
      <KnowledgeOrgTree title="组织机构" @select="handleOrgSelect" />
    </div>
    <div class="knowledge-content">
      <!-- 面包屑导航 -->
      <div class="breadcrumb-navigation">
        <div class="breadcrumb-container">
          <template v-for="(item, index) in breadcrumbItems" :key="item.id">
            <span v-if="index === breadcrumbItems.length - 1" class="breadcrumb-current">
              {{ item.name }}
            </span>
            <a v-else @click="handleBreadcrumbClick(item.id)" class="breadcrumb-link">
              {{ item.name }}
            </a>
            <span v-if="index < breadcrumbItems.length - 1" class="breadcrumb-separator">/</span>
          </template>
        </div>
      </div>

      <div class="knowledge-toolbar">
        <div class="view-toggle">
          <Icon
            :icon="viewMode === 'grid' ? 'ant-design:appstore-filled' : 'ant-design:appstore-outlined'"
            :class="['view-icon', { active: viewMode === 'grid' }]"
            @click="setViewMode('grid')" />
          <Icon
            :icon="viewMode === 'list' ? 'ant-design:menu-outlined' : 'ant-design:menu-outlined'"
            :class="['view-icon', { active: viewMode === 'list' }]"
            @click="setViewMode('list')" />
          <Icon
            :icon="showBreadcrumb ? 'ant-design:folder-filled' : 'ant-design:folder-outlined'"
            :class="['view-icon', { active: showBreadcrumb }]"
            @click="toggleBreadcrumb" />
        </div>

        <!-- 导航控制 -->
        <div class="navigation-controls">
          <Icon icon="ant-design:left-outlined" :class="['nav-icon', { disabled: !canGoBack }]" @click="goBack" title="后退" />
          <Icon icon="ant-design:home-outlined" class="nav-icon" @click="goHome" title="首页" />
          <Icon icon="ant-design:right-outlined" :class="['nav-icon', { disabled: !canGoForward }]" @click="goForward" title="前进" />
        </div>
        <a-popover v-model:visible="showNewOptionsPopover" trigger="click" placement="bottom">
          <template #content>
            <div class="new-options-menu">
              <div class="new-option-item" @click="handleNewFolder">
                <Icon icon="ant-design:folder-filled" class="option-icon folder-icon" />
                <span>新建文件夹</span>
              </div>
              <div class="new-option-item" @click="handleNewDocument">
                <Icon icon="ant-design:file-text-filled" class="option-icon document-icon" />
                <span>新建文档</span>
              </div>
              <div class="new-option-item" @click="handleUploadFile">
                <Icon icon="ant-design:upload-outlined" class="option-icon upload-icon" />
                <span>上传文件</span>
              </div>
            </div>
          </template>
          <Icon icon="ant-design:plus-square-outlined" class="kb-icon" title="新建" />
        </a-popover>
        <Icon icon="ant-design:setting-outlined" :class="['kb-icon', { disabled: !canShowSettings }]" @click="handleSettings" title="设置" />
        <Icon icon="ant-design:swap-outlined" :class="['kb-icon', { disabled: !canShowSettings }]" @click="handleMigrate" title="迁移" />
        <Icon icon="ant-design:upload-outlined" class="kb-icon" />
        <Icon icon="ant-design:download-outlined" class="kb-icon" />
        <Icon icon="ant-design:delete-outlined" class="kb-icon" />
        <a-input class="kb-search" placeholder="请输入文件夹名称或文件名称" allow-clear />
      </div>

      <div class="knowledge-main-layout">
        <!-- 文件结构树形导航 -->
        <div v-if="showBreadcrumb" class="file-tree-navigator">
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
                  @click.stop="selectFolder(child)">
                  <Icon :icon="child.expanded ? 'ant-design:folder-open-filled' : 'ant-design:folder-filled'" class="tree-folder-icon" />
                  <span class="tree-item-name">{{ child.name }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="knowledge-body">
          <!-- 四格视图 -->
          <div v-if="viewMode === 'grid'" class="kb-grid-container">
            <div class="kb-grid-header">
              <a-checkbox :indeterminate="indeterminate" :checked="checkAll" @change="onCheckAllChange" />
              <span class="selection-count">共{{ tableData.length }}项</span>
            </div>
            <div class="kb-grid">
              <div class="kb-item" v-for="item in tableData" :key="item.key" @click="handleItemClick(item)" @dblclick="handleItemDoubleClick(item)">
                <a-checkbox
                  class="kb-item-checkbox"
                  :checked="selectedRowKeys.includes(item.key)"
                  @change="e => onItemSelectChange(item.key, e.target.checked)"
                  @click.stop />
                <Icon :icon="item.type === 'folder' ? 'ant-design:folder-filled' : 'ant-design:file-text-filled'" class="kb-item-icon" />
                <div class="kb-item-title">{{ item.name }}</div>
              </div>
            </div>
          </div>

          <!-- 三行表格视图 -->
          <div v-else class="kb-table">
            <a-table
              :columns="tableColumns"
              :data-source="tableData"
              :pagination="false"
              :row-selection="tableRowSelection"
              size="middle"
              :customRow="getCustomRowProps">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'name'">
                  <div class="table-name-cell">
                    <Icon :icon="record.type === 'folder' ? 'ant-design:folder-filled' : 'ant-design:file-text-filled'" class="table-icon" />
                    <span>{{ record.name }}</span>
                  </div>
                </template>
              </template>
            </a-table>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 新建文件夹弹窗 -->
  <NewFolderModal ref="newFolderModalRef" @success="handleFolderCreated" />

  <!-- 新建文档弹窗 -->
  <NewDocumentModal ref="newDocumentModalRef" @success="handleDocumentCreated" />

  <!-- 文件夹设置弹窗 -->
  <FolderSettingsModal ref="folderSettingsModalRef" />

  <!-- 文件设置弹窗 -->
  <FileSettingsModal ref="fileSettingsModalRef" />

  <!-- 迁移弹窗 -->
  <MigrateModal ref="migrateModalRef" />
</template>

<script lang="ts" setup>
  import { ref, onMounted, nextTick, computed } from 'vue';
  import { Icon } from '/@/components/Icon';
  import KnowledgeOrgTree from '/@/components/Zhpt/Organize/src/KnowledgeOrgTree.vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { NewFolderModal, NewDocumentModal, FolderSettingsModal, FileSettingsModal, MigrateModal, FolderSelectModal } from './components';

  // 视图模式状态
  const viewMode = ref<'grid' | 'list'>('grid');

  // 文件树显示状态
  const showBreadcrumb = ref(false);

  // 选中的文件夹ID
  const selectedFolderId = ref('1');

  // 选择相关状态
  const selectedRowKeys = ref<string[]>([]);
  const checkAll = ref(false);
  const indeterminate = ref(false);

  // 导航历史状态
  const navigationHistory = ref<string[]>([]);
  const currentHistoryIndex = ref(-1);
  const canGoBack = ref(false);
  const canGoForward = ref(false);

  // 新建选项popover状态
  const showNewOptionsPopover = ref(false);

  // 消息提示
  const { createMessage } = useMessage();

  // 组件引用
  const newFolderModalRef = ref();
  const newDocumentModalRef = ref();
  const folderSettingsModalRef = ref();
  const fileSettingsModalRef = ref();
  const migrateModalRef = ref();
  const folderSelectModalRef = ref();

  // 文件结构树形数据（从测试数据加载）
  const fileTreeData = ref<any[]>([]);

  // 面包屑导航数据
  const breadcrumbItems = ref<Array<{ id: string; name: string; path: string }>>([]);

  // 计算属性：是否可以显示设置按钮（只选中一个项目时）
  const canShowSettings = computed(() => {
    return selectedRowKeys.value.length === 1;
  });

  // 计算属性：获取选中的项目
  const selectedItem = computed(() => {
    if (selectedRowKeys.value.length === 1) {
      return tableData.value.find(item => item.key === selectedRowKeys.value[0]);
    }
    return null;
  });

  // 表格列配置
  const tableColumns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: '40%',
    },
    {
      title: '大小(KB)',
      dataIndex: 'size',
      key: 'size',
      width: '15%',
    },
    {
      title: '访问量',
      dataIndex: 'visits',
      key: 'visits',
      width: '15%',
    },
    {
      title: '更新时间',
      dataIndex: 'updateTime',
      key: 'updateTime',
      width: '20%',
    },
    {
      title: '更新人',
      dataIndex: 'updater',
      key: 'updater',
      width: '10%',
    },
  ];

  // 表格行选择配置
  const tableRowSelection = {
    type: 'checkbox' as const,
    selectedRowKeys: selectedRowKeys,
    onChange: (keys: string[]) => {
      selectedRowKeys.value = keys;
      updateSelectionState();
    },
    onSelect: (record: any, selected: boolean) => {
      const index = selectedRowKeys.value.indexOf(record.key);
      if (selected && index === -1) {
        selectedRowKeys.value.push(record.key);
      } else if (!selected && index > -1) {
        selectedRowKeys.value.splice(index, 1);
      }
      updateSelectionState();
    },
    onSelectAll: (selected: boolean, selectedRows: any[], changeRows: any[]) => {
      if (selected) {
        // 全选
        selectedRowKeys.value = tableData.value.map(item => item.key);
      } else {
        // 取消全选
        selectedRowKeys.value = [];
      }
      updateSelectionState();
    },
  };

  // 目录内容数据（接口A）
  const tableData = ref<any[]>([]);

  // 从测试数据加载：接口B（树）
  async function loadTreeFromTestData() {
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
    return json;
  }

  // 从测试数据加载：接口A（目录内容）
  async function loadFolderContentsFromTestData(folderId?: string) {
    const res = await fetch('/src/views/system/knowledge/testData.JSON');
    const json = await res.json();
    const key = folderId ? folderId : 'root';
    tableData.value = json.contents[key] || [];
  }

  // 导航历史管理
  function addToHistory(folderId: string) {
    // 如果当前不在历史记录末尾，删除后面的记录
    if (currentHistoryIndex.value < navigationHistory.value.length - 1) {
      navigationHistory.value = navigationHistory.value.slice(0, currentHistoryIndex.value + 1);
    }

    // 添加新的历史记录
    navigationHistory.value.push(folderId);
    currentHistoryIndex.value = navigationHistory.value.length - 1;

    // 更新按钮状态
    updateNavigationButtons();
  }

  function updateNavigationButtons() {
    canGoBack.value = currentHistoryIndex.value > 0;
    canGoForward.value = currentHistoryIndex.value < navigationHistory.value.length - 1;
  }

  // 初始化：加载树与根目录
  onMounted(async () => {
    await loadTreeFromTestData();
    await loadFolderContentsFromTestData();
    // 初始化历史记录（根目录）
    addToHistory('root');
    // 初始化面包屑导航
    updateBreadcrumb('root');
  });

  // 设置视图模式
  function setViewMode(mode: 'grid' | 'list') {
    viewMode.value = mode;
  }

  // 切换文件树显示
  function toggleBreadcrumb() {
    showBreadcrumb.value = !showBreadcrumb.value;
  }

  // 选择文件夹
  async function selectFolder(folder: any) {
    selectedFolderId.value = folder.id;
    await loadFolderContentsFromTestData(folder.id);
    // 添加到历史记录
    addToHistory(folder.id);
    // 更新面包屑导航
    updateBreadcrumb(folder.id);
    // 清空选中状态
    clearSelection();
  }

  // 后退功能
  async function goBack() {
    if (canGoBack.value) {
      currentHistoryIndex.value--;
      const folderId = navigationHistory.value[currentHistoryIndex.value];
      await navigateToFolder(folderId, false);
      // 更新面包屑导航
      updateBreadcrumb(folderId);
      // 清空选中状态
      clearSelection();
    }
  }

  // 前进功能
  async function goForward() {
    if (canGoForward.value) {
      currentHistoryIndex.value++;
      const folderId = navigationHistory.value[currentHistoryIndex.value];
      await navigateToFolder(folderId, false);
      // 更新面包屑导航
      updateBreadcrumb(folderId);
      // 清空选中状态
      clearSelection();
    }
  }

  // 首页功能
  async function goHome() {
    await navigateToFolder('root', false);
    // 重置历史记录到首页
    navigationHistory.value = ['root'];
    currentHistoryIndex.value = 0;
    updateNavigationButtons();
    // 更新面包屑导航
    updateBreadcrumb('root');
    // 清空选中状态
    clearSelection();
  }

  // 导航到指定文件夹
  async function navigateToFolder(folderId: string, addToHistoryFlag: boolean = true) {
    if (folderId === 'root') {
      selectedFolderId.value = '';
    } else {
      selectedFolderId.value = folderId;
    }
    await loadFolderContentsFromTestData(folderId);

    // 根据参数决定是否添加到历史记录
    if (addToHistoryFlag) {
      addToHistory(folderId);
    } else {
      updateNavigationButtons();
    }
  }

  // 切换文件夹展开/收起
  function toggleExpand(folder: any) {
    folder.expanded = !folder.expanded;
  }

  // 更新选中状态（统一函数）
  function updateSelectionState() {
    const total = tableData.value.length;
    const selected = selectedRowKeys.value.length;

    checkAll.value = selected === total;
    indeterminate.value = selected > 0 && selected < total;
  }

  // 清空选中状态
  function clearSelection() {
    selectedRowKeys.value = [];
    checkAll.value = false;
    indeterminate.value = false;
  }

  // 全选/取消全选
  function onCheckAllChange(e: any) {
    const checked = e.target.checked;
    selectedRowKeys.value = checked ? tableData.value.map(item => item.key) : [];
    updateSelectionState();
  }

  // 单项选择变化
  function onItemSelectChange(key: string, checked: boolean) {
    if (checked) {
      selectedRowKeys.value.push(key);
    } else {
      const index = selectedRowKeys.value.indexOf(key);
      if (index > -1) {
        selectedRowKeys.value.splice(index, 1);
      }
    }
    updateSelectionState();
  }

  // 处理新建文件夹选项
  function handleNewFolder() {
    showNewOptionsPopover.value = false;
    newFolderModalRef.value?.open();
  }

  // 处理新建文档选项
  function handleNewDocument() {
    showNewOptionsPopover.value = false;
    newDocumentModalRef.value?.open();
  }

  // 处理文件夹创建成功
  function handleFolderCreated(folderData: any) {
    console.log('文件夹创建成功:', folderData);
    // 这里可以添加刷新数据等逻辑
  }

  // 处理文档创建成功
  function handleDocumentCreated(documentData: any) {
    console.log('文档创建成功:', documentData);
    // 这里可以添加刷新数据等逻辑
  }

  // 处理上传文件选项
  function handleUploadFile() {
    showNewOptionsPopover.value = false;
    // TODO: 实现上传文件功能
    console.log('上传文件功能待实现');
  }

  // 处理设置按钮点击
  function handleSettings() {
    if (!canShowSettings.value || !selectedItem.value) {
      createMessage.warning('请先选择一个文件或文件夹');
      return;
    }

    const item = selectedItem.value;
    if (item.type === 'folder') {
      // 打开文件夹设置弹窗
      folderSettingsModalRef.value?.open(item);
    } else {
      // 打开文件设置弹窗
      fileSettingsModalRef.value?.open(item);
    }
  }

  // 处理迁移按钮点击
  function handleMigrate() {
    if (!canShowSettings.value || !selectedItem.value) {
      createMessage.warning('请先选择一个文件或文件夹');
      return;
    }

    const item = selectedItem.value;
    // 打开迁移弹窗
    migrateModalRef.value?.open(item);
  }

  // 处理项目单击事件（选中）
  function handleItemClick(item: any) {
    // 切换选中状态
    const isSelected = selectedRowKeys.value.includes(item.key);
    onItemSelectChange(item.key, !isSelected);
  }

  // 处理项目双击事件（进入文件夹）
  function handleItemDoubleClick(item: any) {
    if (item.type === 'folder') {
      // 进入文件夹
      navigateToFolder(item.id);
      // 更新文件结构树形导航的选中状态
      updateTreeSelection(item.id);
      // 更新面包屑导航
      updateBreadcrumb(item.id);
      // 清空选中状态
      clearSelection();
    }
  }

  // 获取表格行的自定义属性（用于添加点击事件）
  function getCustomRowProps(record: any) {
    return {
      onClick: () => handleItemClick(record),
      onDblClick: () => handleItemDoubleClick(record),
    };
  }

  // 更新文件结构树形导航的选中状态
  function updateTreeSelection(folderId: string) {
    // 递归查找并更新树形结构中的选中状态
    function updateTreeItemSelection(items: any[], targetId: string): boolean {
      for (const item of items) {
        if (item.id === targetId) {
          selectedFolderId.value = targetId;
          return true;
        }
        if (item.children && item.children.length > 0) {
          // 展开父级文件夹
          item.expanded = true;
          if (updateTreeItemSelection(item.children, targetId)) {
            return true;
          }
        }
      }
      return false;
    }

    updateTreeItemSelection(fileTreeData.value, folderId);
  }

  // 处理面包屑点击事件
  async function handleBreadcrumbClick(folderId: string) {
    // 导航到指定文件夹
    await navigateToFolder(folderId, true);
    // 更新面包屑导航
    updateBreadcrumb(folderId);
    // 同步更新树形导航
    updateTreeSelection(folderId);
    // 清空选中状态
    clearSelection();
  }

  // 更新面包屑导航
  function updateBreadcrumb(folderId: string) {
    if (folderId === 'root' || !folderId) {
      // 根目录
      breadcrumbItems.value = [{ id: 'root', name: '医务部知识库', path: 'root' }];
      return;
    }

    // 递归查找路径
    const path: Array<{ id: string; name: string; path: string }> = [];

    function findPath(items: any[], targetId: string, currentPath: string[] = []): boolean {
      for (const item of items) {
        const newPath = [...currentPath, item.id];
        if (item.id === targetId) {
          // 找到目标，构建完整路径
          path.push({ id: 'root', name: '医务部知识库', path: 'root' });
          for (const pathId of newPath) {
            const pathItem = findItemById(fileTreeData.value, pathId);
            if (pathItem) {
              path.push({ id: pathItem.id, name: pathItem.name, path: pathId });
            }
          }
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

    findPath(fileTreeData.value, folderId);
    breadcrumbItems.value = path;
  }

  // 根据ID查找项目
  function findItemById(items: any[], id: string): any {
    for (const item of items) {
      if (item.id === id) {
        return item;
      }
      if (item.children && item.children.length > 0) {
        const found = findItemById(item.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  function handleOrgSelect() {}

  defineOptions({ name: 'system-knowledge' });
</script>

<style lang="less" scoped>
  .knowledge-layout {
    display: flex;
    height: 100%;
    background: #f5f7fb;

    .knowledge-sidebar {
      width: 260px;
      padding: 12px;
    }

    .knowledge-content {
      display: flex;
      flex-direction: column;
      margin-top: 12px;
      background: #fff;
      border-radius: 6px;
      padding: 16px;
      flex: 1;
      overflow: auto;

      // 面包屑导航样式
      .breadcrumb-navigation {
        padding: 12px 16px;
        background: #fafafa;
        border-bottom: 1px solid #f0f0f0;

        .breadcrumb-container {
          display: flex;
          align-items: center;
          font-size: 16px;
          line-height: 1.5;
        }

        .breadcrumb-link {
          color: #1890ff;
          text-decoration: none;
          cursor: pointer;
          transition: color 0.3s;
          font-size: 16px;

          &:hover {
            color: #40a9ff;
            text-decoration: underline;
          }
        }

        .breadcrumb-current {
          color: #666;
          font-weight: 500;
          font-size: 16px;
        }

        .breadcrumb-separator {
          color: #d9d9d9;
          margin: 0 12px;
          font-size: 16px;
          font-weight: normal;
        }
      }

      .knowledge-toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        background: #fff;
        padding: 12px 16px;
        border-radius: 6px;
        box-shadow: 0 1px 2px rgb(0 0 0 / 3%);

        .view-toggle {
          display: flex;
          gap: 8px;
          margin-right: 8px;

          .view-icon {
            font-size: 36px !important;
            color: #5a6a85;
            cursor: pointer;
            transition: color 0.3s;

            &.active {
              color: #1890ff;
            }

            &:hover {
              color: #1890ff;
            }
          }
        }

        .navigation-controls {
          display: flex;
          gap: 8px;
          margin-right: 8px;

          .nav-icon {
            font-size: 36px !important;
            color: #5a6a85;
            cursor: pointer;
            transition: color 0.3s;

            &:hover:not(.disabled) {
              color: #1890ff;
            }

            &.disabled {
              color: #d9d9d9;
              cursor: not-allowed;
            }
          }
        }

        .kb-icon {
          font-size: 36px !important;
          color: #5a6a85;
          cursor: pointer;
          transition: color 0.3s;

          &:hover:not(.disabled) {
            color: #1890ff;
          }

          &.disabled {
            color: #d9d9d9;
            cursor: not-allowed;
          }
        }

        .kb-search {
          margin-left: auto;
          width: 320px;
        }
      }

      .knowledge-main-layout {
        display: flex;
        height: calc(100% - 60px); // 减去工具栏高度
        gap: 12px;
      }

      .file-tree-navigator {
        background: #fff;
        border-radius: 6px;
        box-shadow: 0 1px 2px rgb(0 0 0 / 3%);
        width: 280px;
        height: 100%;
        display: flex;
        flex-direction: column;

        .tree-header {
          padding: 12px 16px;
          border-bottom: 1px solid #f0f0f0;
          background: #d7d7d7;

          .tree-title {
            font-size: 14px;
            font-weight: 500;
            color: #333;
          }
        }

        .tree-content {
          padding: 8px 0;
          flex: 1;
          overflow-y: auto;

          .tree-item {
            display: flex;
            align-items: center;
            padding: 8px 16px;
            cursor: pointer;
            transition: background-color 0.3s;
            position: relative;

            &:hover {
              background-color: #f5f5f5;
            }

            &.active {
              background-color: #e6f7ff;
              color: #1890ff;
            }

            &.tree-child {
              padding-left: 32px;
            }

            .tree-folder-icon {
              font-size: 16px;
              color: #faad14;
              margin-right: 8px;
            }

            .tree-item-name {
              flex: 1;
              font-size: 14px;
              color: #333;
            }

            .tree-expand-icon {
              font-size: 12px;
              color: #999;
              transition: transform 0.3s;
            }

            &.active .tree-item-name {
              color: #1890ff;
            }
          }

          .tree-children {
            .tree-item {
              border-left: 2px solid #f0f0f0;
              margin-left: 16px;
            }
          }
        }
      }

      .kb-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, 120px);
        gap: 16px;
        text-align: center;
        justify-content: start;
      }

      .kb-item {
        background: #fff;
        border-radius: 6px;
        box-shadow: 2px 2px 4px rgb(0 0 0 / 10%);
        padding: 16px 12px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        border: 1px solid #f0f0f0;
        cursor: pointer;
        transition: all 0.3s;
        width: 120px;
        box-sizing: border-box;

        &:hover {
          border-color: #1890ff;
          box-shadow: 3px 3px 6px rgb(0 0 0 / 15%);
        }
      }

      .knowledge-body {
        background: #f2f2f2;
        border-radius: 6px;
        padding: 16px;
        flex: 1;
        overflow: auto;

        .kb-grid-container {
          .kb-grid-header {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 16px;
            padding: 0 4px;

            .selection-count {
              font-size: 14px;
              color: #666;
            }
          }

          .kb-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, 120px);
            gap: 16px;
            text-align: center;
            justify-content: start;
          }
        }

        .kb-item {
          background: #fff;
          border-radius: 6px;
          box-shadow: 2px 2px 4px rgb(0 0 0 / 10%);
          padding: 28px 12px 4px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          border: 1px solid #f0f0f0;
          cursor: pointer;
          transition: all 0.3s;
          position: relative;
          min-height: 120px;
          width: 120px;
          box-sizing: border-box;

          &:hover {
            border-color: #1890ff;
            box-shadow: 3px 3px 6px rgb(0 0 0 / 15%);
          }

          .kb-item-checkbox {
            position: absolute;
            top: 8px;
            left: 8px;
            z-index: 1;
          }
        }

        .kb-item-icon {
          font-size: 36px !important;
          color: #1890ff;
          margin-bottom: 8px;
          flex-shrink: 0; // 防止图标被压缩
        }

        .kb-item-title {
          font-size: 12px;
          color: #333;
          text-align: center;
          line-height: 1.4;
          word-wrap: break-word;
          word-break: break-all;
          max-width: 100%;
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
        }
      }
    }
  }

  // 弹窗样式
  .form-section {
    margin-bottom: 24px;

    h4 {
      margin-bottom: 16px;
      color: #333;
      font-size: 14px;
      font-weight: 500;
      border-bottom: 1px solid #f0f0f0;
      padding-bottom: 8px;
    }
  }

  // 新建选项菜单样式
  .new-options-menu {
    padding: 8px 0;
    min-width: 120px;

    .new-option-item {
      display: flex;
      align-items: center;
      padding: 8px 12px;
      cursor: pointer;
      transition: background-color 0.3s;
      font-size: 14px;
      color: #333;
      white-space: nowrap;

      &:hover {
        background-color: #f5f5f5;
      }

      .option-icon {
        font-size: 16px;
        margin-right: 8px;
        width: 16px;
        text-align: center;
        flex-shrink: 0;

        &.folder-icon {
          color: #faad14; // 黄色文件夹图标
        }

        &.document-icon {
          color: #1890ff; // 蓝色文档图标
        }

        &.upload-icon {
          color: #666; // 灰色上传图标
        }
      }

      span {
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }
  }

  // 新建文档弹窗样式
  .upload-tip {
    color: #999;
    font-size: 12px;
    margin-top: 4px;
  }

  .flex {
    display: flex;
  }

  .items-center {
    align-items: center;
  }

  .gap-2 {
    gap: 8px;
  }

  .text-red-500 {
    color: #ef4444;
  }

  .text-sm {
    font-size: 12px;
  }

  .bg-blue-50 {
    background-color: #eff6ff;
  }

  .border-blue-300 {
    border-color: #93c5fd;
  }
</style>
