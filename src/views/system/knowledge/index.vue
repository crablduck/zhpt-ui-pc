<template>
  <div class="knowledge-layout">
    <div class="knowledge-sidebar" v-if="showOrgTree">
      <KnowledgeOrgTree title="组织机构" :auto-select-first="true" @select="handleOrgSelect" />
    </div>
    <div class="knowledge-content" :class="{ 'full-width': !showOrgTree }">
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
        <div class="toolbar-left">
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
          <a-popover v-model:visible="showNewOptionsPopover" trigger="click" placement="bottom" :disabled="!canCreate">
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
            <Icon icon="ant-design:plus-square-outlined" :class="['kb-icon', { disabled: !canCreate }]" :title="canCreate ? '新建' : '请先选择科室'" />
          </a-popover>
          <Icon icon="ant-design:setting-outlined" :class="['kb-icon', { disabled: !canShowSettings }]" @click="handleSettings" title="设置" />
          <Icon icon="ant-design:delete-outlined" :class="['kb-icon', { disabled: !canShowSettings }]" @click="handleDelete" title="删除" />
          <Icon icon="ant-design:swap-outlined" :class="['kb-icon', { disabled: !canShowSettings }]" @click="handleMigrate" title="迁移" />

          <Icon
            icon="ant-design:download-outlined"
            :class="['kb-icon', { disabled: !canDownload }]"
            @click="handleDownload"
            :title="canDownload ? '下载文件' : '请选择文件进行下载'" />
        </div>

        <div class="toolbar-right">
          <KnowledgeSearch :dept-id="currentDeptId" :doc-type="docType" :isDept="isDept" @search-result-select="handleSearchResultSelect" />
        </div>
      </div>

      <div class="knowledge-main-layout">
        <!-- 文件结构树形导航 -->
        <div v-if="showBreadcrumb" class="file-tree-navigator">
          <div class="tree-header">
            <span class="tree-title">{{ knowledgeLibraryName }}</span>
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
              <span class="selection-count">共{{ tableData.length }}项，已选{{ selectedRowKeys.length }}项</span>
            </div>
            <div class="kb-grid">
              <div class="kb-item" v-for="item in tableData" :key="item.key" @click="handleItemClick(item)" @dblclick="handleItemDoubleClick(item)">
                <a-checkbox
                  class="kb-item-checkbox"
                  :checked="selectedRowKeys.includes(item.key)"
                  @change="e => onItemSelectChange(item.key, e.target.checked)"
                  @click.stop />
                <Icon :icon="getItemIcon(item)" :class="['kb-item-icon', getItemIconClass(item)]" />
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
                    <Icon :icon="getItemIcon(record)" :class="['table-icon', getItemIconClass(record)]" />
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
  <NewFolderModal ref="newFolderModalRef" :deptId="currentDeptId" :parentId="selectedFolderId || '0'" :docType="docType" @success="handleFolderCreated" />

  <!-- 新建文档弹窗 -->
  <NewDocumentModal ref="newDocumentModalRef" @success="handleDocumentCreated" />

  <!-- 文件夹设置弹窗 -->
  <FolderSettingsModal ref="folderSettingsModalRef" @success="handleFolderUpdated" />

  <!-- 文件设置弹窗 -->
  <FileSettingsModal ref="fileSettingsModalRef" @success="handleFileUpdated" />

  <!-- 文档设置弹窗 -->
  <DocumentSettingsModal ref="documentSettingsModalRef" @success="handleDocumentUpdated" />

  <!-- 迁移弹窗 -->
  <MigrateModal ref="migrateModalRef" @success="handleMigrateSuccess" />

  <!-- 全屏加载遮罩 -->
  <div v-if="loading" class="loading-overlay">
    <div class="loading-content">
      <a-spin size="large" />
      <div class="loading-text">加载中，请稍候...</div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted, nextTick, computed } from 'vue';
  import { Icon } from '/@/components/Icon';
  import { Modal } from 'ant-design-vue';
  import { useRoute } from 'vue-router';
  import KnowledgeOrgTree from '/@/components/Zhpt/Organize/src/KnowledgeOrgTree.vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useTabs } from '/@/hooks/web/useTabs';
  import { defHttp } from '/@/utils/http/axios';
  import { downloadByUrl } from '/@/utils/file/download';
  import { getDownloadUrl } from '/@/api/basic/common';
  import {
    NewFolderModal,
    NewDocumentModal,
    FolderSettingsModal,
    FileSettingsModal,
    DocumentSettingsModal,
    MigrateModal,
    FolderSelectModal,
    KnowledgeSearch,
  } from './components';
  import {
    getKnowledgeList,
    getKnowledgeTree,
    uploadFile,
    createFile,
    deleteKnowledgeItem,
    deleteDocument,
    type KnowledgeListParams,
    type CreateFileParams,
  } from '/@/api/extend/knowledge';

  // 获取路由参数
  const route = useRoute();
  const { setTitle } = useTabs();
  const isDept = ref<string>('1'); // 1-科室资料库, 2-专题信息库

  // 视图模式状态
  const viewMode = ref<'grid' | 'list'>('grid');

  // 文件树显示状态
  const showBreadcrumb = ref(false);

  // 选中的文件夹ID
  const selectedFolderId = ref('0');

  // 当前选中的部门ID和名称
  const currentDeptId = ref<string>('');
  const currentDeptName = ref<string>('');

  // 加载状态
  const loading = ref(false);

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

  // 格式化文件大小
  function formatFileSize(bytes: number | string): string {
    if (!bytes || bytes === 0) return '-';
    const size = typeof bytes === 'string' ? parseInt(bytes) : bytes;
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    if (size < 1024 * 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    return `${(size / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }

  // 根据项目类型获取图标
  function getItemIcon(item: any): string {
    const objType = item.originalData?.objType || '';
    if (objType === 'FOLDER') {
      return 'ant-design:folder-filled';
    } else if (objType === 'FILE') {
      return 'ant-design:file-text-filled'; // 文件使用文档的蓝色图标
    } else if (objType === 'DOC') {
      return 'ant-design:container-outlined'; // 文档使用新的容器图标
    }
    return 'ant-design:file-text-filled';
  }

  // 根据项目类型获取图标样式类
  function getItemIconClass(item: any): string {
    const objType = item.originalData?.objType || '';
    if (objType === 'FOLDER') {
      return 'folder-icon';
    } else if (objType === 'FILE') {
      return 'doc-icon'; // 文件使用文档的蓝色样式
    } else if (objType === 'DOC') {
      return 'container-icon'; // 文档使用新的容器样式
    }
    return 'doc-icon';
  }

  // 处理搜索结果选择
  async function handleSearchResultSelect(result: any) {
    // 根据parentId导航到对应位置
    if (result.parentId && result.parentId !== '0') {
      await navigateToFolder(result.parentId);
    } else {
      // 如果是根目录的文件，导航到根目录
      await navigateToFolder('0');
    }
  }

  // 组件引用
  const newFolderModalRef = ref();
  const newDocumentModalRef = ref();
  const folderSettingsModalRef = ref();
  const fileSettingsModalRef = ref();
  const documentSettingsModalRef = ref();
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

  // 计算属性：是否可以下载（选中了文件类型的项目）
  const canDownload = computed(() => {
    if (selectedRowKeys.value.length === 0) return false;

    const selectedItems = tableData.value.filter(item => selectedRowKeys.value.includes(item.key));
    return selectedItems.every(item => item.originalData?.objType === 'FILE');
  });

  // 计算属性：是否可以新建（科室资料库需要选择科室，专题信息库直接可用）
  const canCreate = computed(() => {
    if (isDept.value === '2') {
      return true; // 专题信息库直接可用
    }
    return !!currentDeptId.value; // 科室资料库需要选择科室
  });

  // 计算属性：获取选中的项目
  const selectedItem = computed(() => {
    if (selectedRowKeys.value.length === 1) {
      return tableData.value.find(item => item.key === selectedRowKeys.value[0]);
    }
    return null;
  });

  // 计算属性：获取选中的文件项目
  const selectedFileItems = computed(() => {
    return tableData.value.filter(item => selectedRowKeys.value.includes(item.key) && item.originalData?.objType === 'FILE');
  });

  // 计算属性：知识库名称
  const knowledgeLibraryName = computed(() => {
    return currentDeptName.value ? currentDeptName.value + '知识库' : '知识库';
  });

  // 计算属性：文档类型(DEPT-科室资料库,TOPIC-专题信息库)
  const docType = computed(() => {
    return isDept.value === '2' ? 'TOPIC' : 'DEPT';
  });

  // 计算属性：是否显示组织树
  const showOrgTree = computed(() => {
    return isDept.value === '1';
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
      title: '大小',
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

  // 从API加载知识库树形结构
  async function loadKnowledgeTreeData(showLoading: boolean = true) {
    // 专题信息库不需要部门ID，科室资料库需要部门ID
    if (isDept.value === '1' && !currentDeptId.value) {
      // 科室资料库如果没有选中部门，清空树形数据
      fileTreeData.value = [];
      return;
    }

    try {
      if (showLoading) {
        loading.value = true;
      }
      // 专题信息库使用空字符串作为deptId，科室资料库使用选中的部门ID
      const deptId = isDept.value === '2' ? '' : currentDeptId.value;
      const res = await getKnowledgeTree('0', deptId, docType.value);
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
      if (showLoading) {
        loading.value = false;
      }
    }
  }

  // 从测试数据加载：接口B（树）- 保留作为备用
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

  // 从API加载知识库数据
  async function loadKnowledgeData(folderId?: string, showLoading: boolean = true) {
    // 专题信息库不需要部门ID，科室资料库需要部门ID
    if (isDept.value === '1' && !currentDeptId.value) {
      // 科室资料库如果没有选中部门，清空数据
      tableData.value = [];
      return;
    }

    try {
      if (showLoading) {
        loading.value = true;
      }
      // 专题信息库使用空字符串作为deptId，科室资料库使用选中的部门ID
      const deptId = isDept.value === '2' ? '' : currentDeptId.value;

      const params: KnowledgeListParams = {
        keyword: '', // 空值
        pageSize: 100, // 固定100
        currentPage: 1, // 固定1
        parentId: folderId || '0', // 文件夹ID，默认为'0'
        docType: docType.value, // 文档类型(DEPT-科室资料库,TOPIC-专题信息库)
        deptId: deptId, // 当前选中的部门ID
        // objType 先不传
      };

      const res = await getKnowledgeList(params);
      // 处理API返回的数据，转换为页面所需格式
      const apiData = res.data?.list || [];
      tableData.value = apiData.map((item: any) => ({
        key: item.id,
        name: item.fileName,
        type: item.objType === 'FOLDER' ? 'folder' : 'file', // FOLDER是文件夹，DOC和FILE都归为文件
        size: item.fileSize ? formatFileSize(item.fileSize) : '-',
        visits: item.viewTotal || '0',
        updateTime: item.lastModifyTime || '-',
        updater: item.lastModifyUser || '-',
        // 保留原始数据用于其他操作
        originalData: item,
      }));
    } catch (error) {
      console.error('加载知识库数据失败:', error);
      createMessage.error('加载数据失败');
      tableData.value = [];
    } finally {
      if (showLoading) {
        loading.value = false;
      }
    }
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

  // 更新页面标题
  function updatePageTitle() {
    let title = '知识库';
    if (isDept.value === '1') {
      title = '科室资料库';
    } else if (isDept.value === '2') {
      title = '专题信息库';
    }
    setTitle(title);
  }

  // 初始化：只加载树结构，不加载数据
  onMounted(async () => {
    // 获取 URL 参数 isDept
    isDept.value = (route.query.isDept as string) || '1';

    // 更新页面标题
    updatePageTitle();

    // 初始化为空数据，等待用户选择部门
    tableData.value = [];
    fileTreeData.value = [];
    // 初始化历史记录（根目录）
    addToHistory('0');
    // 初始化面包屑导航
    updateBreadcrumb('0');

    // 如果是专题信息库（isDept=2），直接加载数据，不需要选择科室
    if (isDept.value === '2') {
      try {
        loading.value = true;
        // 设置默认值，专题信息库使用空字符串作为 deptId
        currentDeptId.value = '';
        currentDeptName.value = '专题信息库';
        // 设置根目录的 selectedFolderId 为 '0'
        selectedFolderId.value = '0';

        // 加载数据 - 专题信息库初始化时就调用接口
        await Promise.all([loadKnowledgeTreeData(false), loadKnowledgeData('0', false)]);

        createMessage.success('已进入专题信息库');
      } catch (error) {
        console.error('加载专题信息库失败:', error);
        createMessage.error('加载专题信息库失败');
      } finally {
        loading.value = false;
      }
    }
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
    // 使用统一的导航方法，会自动同步所有导航状态
    await navigateToFolder(folder.id);
    // 清空选中状态
    clearSelection();
  }

  // 后退功能
  async function goBack() {
    if (canGoBack.value) {
      currentHistoryIndex.value--;
      const folderId = navigationHistory.value[currentHistoryIndex.value];
      // 使用统一的导航方法，会自动同步所有导航状态
      await navigateToFolder(folderId, false);
      // 清空选中状态
      clearSelection();
    }
  }

  // 前进功能
  async function goForward() {
    if (canGoForward.value) {
      currentHistoryIndex.value++;
      const folderId = navigationHistory.value[currentHistoryIndex.value];
      // 使用统一的导航方法，会自动同步所有导航状态
      await navigateToFolder(folderId, false);
      // 清空选中状态
      clearSelection();
    }
  }

  // 首页功能
  async function goHome() {
    // 使用统一的导航方法，会自动同步所有导航状态
    await navigateToFolder('0', false);
    // 重置历史记录到首页
    navigationHistory.value = ['0'];
    currentHistoryIndex.value = 0;
    updateNavigationButtons();
    // 清空选中状态
    clearSelection();
  }

  // 统一的导航方法 - 同步所有导航方式
  async function navigateToFolder(folderId: string, addToHistoryFlag: boolean = true) {
    if (folderId === 'root') {
      selectedFolderId.value = '0'; // 根目录统一使用 '0'
    } else {
      selectedFolderId.value = folderId;
    }

    // 加载文件夹内容
    await loadKnowledgeData(folderId);

    // 同步更新树形导航的选中状态
    updateTreeSelection(folderId);

    // 更新面包屑导航
    updateBreadcrumb(folderId);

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
    if (!canCreate.value) {
      createMessage.warning('请先选择科室');
      return;
    }
    showNewOptionsPopover.value = false;
    newFolderModalRef.value?.open();
  }

  // 处理新建文档选项
  function handleNewDocument() {
    if (!canCreate.value) {
      createMessage.warning('请先选择科室');
      return;
    }
    showNewOptionsPopover.value = false;

    // 获取当前路径（从面包屑）
    const currentPath = breadcrumbItems.value.map(item => item.name).join(' > ');

    newDocumentModalRef.value?.open({
      deptId: currentDeptId.value,
      deptName: currentDeptName.value,
      parentId: selectedFolderId.value || '0',
      currentPath: currentPath,
      docType: docType.value,
    });
  }

  // 处理文件夹创建成功
  async function handleFolderCreated(folderData: any) {
    // 刷新文件结构树形导航
    await loadKnowledgeTreeData(false);

    // 刷新当前文件夹内容
    await loadKnowledgeData(selectedFolderId.value, false);

    createMessage.success('文件夹创建成功！');
  }

  // 处理文档创建成功
  async function handleDocumentCreated() {
    // 刷新文件结构树形导航
    await loadKnowledgeTreeData(false);

    // 刷新当前文件夹内容
    await loadKnowledgeData(selectedFolderId.value, false);

    createMessage.success('文档创建成功！');
  }

  // 处理上传文件选项
  function handleUploadFile() {
    if (!canCreate.value) {
      createMessage.warning('请先选择科室');
      return;
    }
    showNewOptionsPopover.value = false;

    // 创建文件输入元素
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = false; // 单文件上传
    input.accept = '*'; // 接受所有文件类型

    input.onchange = async event => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) return;

      await uploadFileToKnowledge(file);
    };

    input.click();
  }

  // 上传文件到知识库
  async function uploadFileToKnowledge(file: File) {
    // 显示上传进度提示
    const hide = createMessage.loading('文件上传中...', 0);

    try {
      // 第一步：上传文件到服务器
      const uploadRes = await uploadFile(file);

      if (!uploadRes.data) {
        hide();
        throw new Error('文件上传失败');
      }
      console.log(uploadRes.data, 'uploadRes.data');
      const { originalName, fileName, fileSize, filePath, uploadTime, filetype, fileId } = uploadRes.data.data;

      // 优先使用 originalName，没有则使用 fileName
      const finalFileName = originalName || fileName;

      // 第二步：创建文件记录
      const fileParams: CreateFileParams = {
        fileName: finalFileName,
        // 文档类型(DEPT-科室资料库,TOPIC-专题信息库)
        docType: docType.value,
        // 对象类型，文件固定为FILE
        objType: 'FILE',
        relationId: fileId,
        deptId: currentDeptId.value,
        parentId: selectedFolderId.value || '0',
        path: filePath,
        fileType: finalFileName,
      };

      const createRes = await createFile(fileParams);

      hide();
      createMessage.success('文件上传成功！');

      // 第三步：刷新数据
      await loadKnowledgeTreeData(false);
      await loadKnowledgeData(selectedFolderId.value, false);
    } catch (error) {
      hide();
      console.error('文件上传失败:', error);
      createMessage.error('文件上传失败，请重试');
    }
  }

  // 处理设置按钮点击
  function handleSettings() {
    if (!canShowSettings.value || !selectedItem.value) {
      createMessage.warning('请先选择一个文件或文件夹');
      return;
    }

    const item = selectedItem.value;
    const objType = item.originalData?.objType || '';
    console.log('handleSettings called with item:', item, 'objType:', objType);

    // 根据 objType 判断打开哪个设置弹窗
    if (objType === 'FOLDER') {
      // 文件夹：打开文件夹设置弹窗
      const modalData = { id: item.key, deptId: currentDeptId.value, parentId: selectedFolderId.value || '0', docType: docType.value };
      console.log('Opening folder settings modal with data:', modalData);
      folderSettingsModalRef.value?.open(modalData);
    } else if (objType === 'FILE') {
      // 文件：打开文件设置弹窗
      console.log('Opening file settings modal with id:', item.key);
      fileSettingsModalRef.value?.open(item.key, docType.value);
    } else if (objType === 'DOC') {
      // 文档：打开文档设置弹窗，使用 relationId
      const relationId = item.originalData?.relationId || item.key;
      console.log('Opening document settings modal with relationId:', relationId);
      documentSettingsModalRef.value?.open(relationId);
    } else {
      // 其他类型
      createMessage.warning('该项目不支持设置');
    }
  }

  // 处理文件夹更新成功
  async function handleFolderUpdated() {
    // 刷新文件结构树形导航
    await loadKnowledgeTreeData(false);

    // 刷新当前文件夹内容
    await loadKnowledgeData(selectedFolderId.value, false);

    createMessage.success('文件夹更新成功！');
  }

  // 处理文件更新成功
  async function handleFileUpdated() {
    // 刷新文件结构树形导航
    await loadKnowledgeTreeData(false);

    // 刷新当前文件夹内容
    await loadKnowledgeData(selectedFolderId.value, false);

    createMessage.success('文件更新成功！');
  }

  // 处理文档更新成功
  async function handleDocumentUpdated() {
    // 刷新文件结构树形导航
    await loadKnowledgeTreeData(false);

    // 刷新当前文件夹内容
    await loadKnowledgeData(selectedFolderId.value, false);

    createMessage.success('文档更新成功！');
  }

  // 处理迁移按钮点击
  function handleMigrate() {
    if (!canShowSettings.value || !selectedItem.value) {
      createMessage.warning('请先选择一个文件或文件夹');
      return;
    }

    if (!currentDeptId.value) {
      createMessage.warning('请先选择科室');
      return;
    }

    const item = selectedItem.value;
    // 打开迁移弹窗
    migrateModalRef.value?.open(item);
  }

  // 处理迁移成功
  async function handleMigrateSuccess() {
    // 清空选中状态
    clearSelection();

    // 刷新文件结构树形导航
    await loadKnowledgeTreeData(false);

    // 刷新当前文件夹内容
    await loadKnowledgeData(selectedFolderId.value, false);

    createMessage.success('数据已刷新！');
  }

  // 处理下载按钮点击
  async function handleDownload() {
    if (!canDownload.value || selectedFileItems.value.length === 0) {
      createMessage.warning('请选择文件进行下载');
      return;
    }

    const fileItems = selectedFileItems.value;

    // 检查是否包含非文件类型
    const nonFileItems = selectedRowKeys.value.filter(key => {
      const item = tableData.value.find(item => item.key === key);
      return item && item.originalData?.objType !== 'FILE';
    });

    if (nonFileItems.length > 0) {
      createMessage.warning('只支持文件下载，请取消选择文件夹或文档');
      return;
    }

    try {
      loading.value = true;

      // 如果只选中一个文件，直接下载
      if (fileItems.length === 1) {
        await downloadFile(fileItems[0]);
      } else {
        // 如果选中多个文件，依次下载
        for (const fileItem of fileItems) {
          await downloadFile(fileItem);
        }
      }

      createMessage.success('文件下载完成！');
    } catch (error) {
      console.error('下载失败:', error);
      createMessage.error('文件下载失败，请重试');
    } finally {
      loading.value = false;
    }
  }

  // 下载单个文件
  async function downloadFile(fileItem: any) {
    const fileId = fileItem.originalData?.relationId || fileItem.key;

    try {
      // 调用下载接口
      const response = await defHttp.get(
        {
          url: `/api/common/upload/${fileId}`,
          responseType: 'blob',
        },
        {
          isTransformResponse: false, // 不转换响应数据，直接返回blob
        },
      );

      // 创建下载链接
      const blob = new Blob([response], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // 设置下载文件名
      const fileName = fileItem.name || `file_${fileId}`;
      link.download = fileName;

      // 触发下载
      document.body.appendChild(link);
      link.click();

      // 清理
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`下载文件 ${fileItem.name} 失败:`, error);
      throw error;
    }
  }

  // 处理删除按钮点击
  function handleDelete() {
    if (!canShowSettings.value || !selectedItem.value) {
      createMessage.warning('请先选择一个文件或文件夹');
      return;
    }

    const item = selectedItem.value;
    const objType = item.originalData?.objType || '';

    // 根据 objType 确定项目类型名称
    let itemType = '';
    if (objType === 'FOLDER') {
      itemType = '文件夹';
    } else if (objType === 'FILE') {
      itemType = '文件';
    } else if (objType === 'DOC') {
      itemType = '文档';
    } else {
      itemType = '项目';
    }

    // 显示确认对话框
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除${itemType}"${item.name}"吗？此操作不可恢复。`,
      okText: '确认',
      cancelText: '取消',
      okType: 'danger',
      onOk: async () => {
        try {
          loading.value = true;

          // 根据 objType 调用不同的删除接口
          if (objType === 'FOLDER' || objType === 'FILE') {
            // 文件夹或文件：使用原接口
            await deleteKnowledgeItem(item.key);
          } else {
            // 文档：使用新接口，传递 relationId
            const relationId = item.originalData?.relationId || item.key;
            await deleteDocument(relationId);
          }

          createMessage.success(`${itemType}删除成功！`);

          // 清空选中状态
          clearSelection();

          // 刷新文件结构树形导航
          await loadKnowledgeTreeData(false);

          // 刷新当前文件夹内容
          await loadKnowledgeData(selectedFolderId.value, false);
        } catch (error) {
          console.error('删除失败:', error);
          createMessage.error(`${itemType}删除失败，请重试`);
        } finally {
          loading.value = false;
        }
      },
    });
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
      // 进入文件夹，使用原始数据的id
      const folderId = item.originalData?.id || item.key;
      // 使用统一的导航方法，会自动同步所有导航状态
      navigateToFolder(folderId);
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
    // 使用统一的导航方法，会自动同步所有导航状态
    await navigateToFolder(folderId, true);
    // 清空选中状态
    clearSelection();
  }

  // 更新面包屑导航
  function updateBreadcrumb(folderId: string) {
    if (folderId === 'root' || folderId === '0' || !folderId) {
      // 根目录
      breadcrumbItems.value = [{ id: '0', name: knowledgeLibraryName.value, path: '0' }];
      return;
    }

    // 递归查找路径
    const path: Array<{ id: string; name: string; path: string }> = [];

    function findPath(items: any[], targetId: string, currentPath: string[] = []): boolean {
      for (const item of items) {
        const newPath = [...currentPath, item.id];
        if (item.id === targetId) {
          // 找到目标，构建完整路径
          path.push({ id: '0', name: knowledgeLibraryName.value, path: '0' });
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

  // 处理组织树选择事件
  async function handleOrgSelect(selectedKeys: string[], node: any) {
    if (selectedKeys.length > 0 && node) {
      try {
        loading.value = true;
        // 设置当前选中的部门ID和名称
        currentDeptId.value = node.id;
        currentDeptName.value = node.fullName || '';

        // 同时加载树形数据和文件列表数据
        await Promise.all([loadKnowledgeTreeData(false), loadKnowledgeData('0', false)]);

        // 重置历史记录
        navigationHistory.value = ['0'];
        currentHistoryIndex.value = 0;
        updateNavigationButtons();

        // 使用统一的导航方法，会自动同步所有导航状态
        await navigateToFolder('0', false);

        // 清空选中状态
        clearSelection();

        createMessage.success(`已切换到部门：${node.fullName}`);
      } catch (error) {
        console.error('切换部门失败:', error);
        createMessage.error('切换部门失败');
      } finally {
        loading.value = false;
      }
    }
  }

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

      &.full-width {
        width: 100%;
      }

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
        justify-content: space-between;
        background: #fff;
        padding: 12px 16px;
        border-radius: 6px;
        box-shadow: 0 1px 2px rgb(0 0 0 / 3%);

        .toolbar-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .toolbar-right {
          display: flex;
          align-items: center;
        }

        .view-toggle {
          display: flex;
          gap: 8px;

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
          margin-bottom: 8px;
          flex-shrink: 0; // 防止图标被压缩

          &.folder-icon {
            color: #faad14; // 文件夹图标为黄色
          }

          &.doc-icon {
            color: #1890ff; // 文件图标为蓝色（使用文档的蓝色）
          }

          &.container-icon {
            color: #52c41a; // 文档图标为紫色（新的容器图标）
          }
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

  // 表格名称单元格样式
  .table-name-cell {
    display: flex;
    align-items: center;
  }

  // 表格图标样式
  .table-icon {
    font-size: 16px;
    margin-right: 8px;

    &.folder-icon {
      color: #faad14; // 文件夹图标为黄色
    }

    &.doc-icon {
      color: #1890ff; // 文件图标为蓝色（使用文档的蓝色）
    }

    &.container-icon {
      color: #52c41a; // 文档图标为紫色（新的容器图标）
    }
  }

  // 全屏加载遮罩样式
  .loading-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgb(0 0 0 / 60%);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 9999;

    .loading-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      background: rgb(255 255 255 / 95%);
      padding: 40px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgb(0 0 0 / 15%);

      .loading-text {
        margin-top: 16px;
        font-size: 16px;
        color: #333;
        font-weight: 500;
      }
    }
  }
</style>
