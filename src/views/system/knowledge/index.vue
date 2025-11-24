<template>
  <div class="knowledge-layout">
    <div class="knowledge-sidebar" v-if="showOrgTree">
      <KnowledgeOrgTree title="组织机构" :auto-select-first="true" @select="handleOrgSelect" />
    </div>
    <div class="knowledge-content" :class="{ 'full-width': !showOrgTree }">
      <!-- 面包屑导航 -->
      <div class="breadcrumb-navigation">
        <div class="breadcrumb-container" ref="breadcrumbContainerRef">
          <template v-for="(item, index) in displayBreadcrumbItems" :key="item.id + '-' + index">
            <!-- 省略号 -->
            <span v-if="item.isEllipsis" class="breadcrumb-ellipsis" :title="'省略了 ' + (breadcrumbItems.length - 4) + ' 层'">
              {{ item.name }}
            </span>
            <!-- 最后一项（当前项） -->
            <span v-else-if="item.isLast" class="breadcrumb-current">
              {{ item.name }}
              <!-- 搜索结果的关闭按钮 -->
              <Icon v-if="item.id === 'search'" icon="ant-design:close-outlined" class="breadcrumb-close-icon" @click="exitSearchMode" title="退出搜索" />
            </span>
            <!-- 可点击的链接项 -->
            <a v-else @click="handleBreadcrumbClick(item.id)" class="breadcrumb-link">
              {{ item.name }}
            </a>
            <!-- 分隔符 -->
            <span v-if="index < displayBreadcrumbItems.length - 1" class="breadcrumb-separator">/</span>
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
            <img :src="treeSvg" :class="['view-icon', 'tree-icon', { active: showBreadcrumb }]" @click="toggleBreadcrumb" alt="树形视图" />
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
          <Icon
            icon="ant-design:delete-outlined"
            :class="['kb-icon', { disabled: !canDelete }]"
            @click="handleDelete"
            :title="canDelete ? '删除' : '请选择要删除的项目'" />
          <Icon
            icon="ant-design:swap-outlined"
            :class="['kb-icon', { disabled: !canMigrate }]"
            @click="handleMigrate"
            :title="canMigrate ? '迁移' : '请选择要迁移的项目'" />

          <Icon
            icon="ant-design:download-outlined"
            :class="['kb-icon', { disabled: !canDownload }]"
            @click="handleDownload"
            :title="canDownload ? '下载文件' : '请选择文件进行下载'" />
          <Icon
            :icon="isCollected === true ? 'ant-design:heart-filled' : 'ant-design:heart-outlined'"
            :class="['kb-icon', 'collect-icon', { disabled: !canCollect, collected: isCollected === true, indeterminate: isCollected === null }]"
            @click="handleCollect"
            :title="getCollectTitle" />
          <Icon
            icon="ant-design:share-alt-outlined"
            :class="['kb-icon', { disabled: !canShare }]"
            @click="handleShare"
            :title="canShare ? (selectedRowKeys.length > 1 ? `分享（已选${selectedRowKeys.length}项）` : '分享') : '请选择项目'" />
        </div>

        <div class="toolbar-right">
          <KnowledgeSearch
            :dept-id="currentDeptId"
            :doc-type="docType"
            :isDept="isDept"
            @search-result-select="handleSearchResultSelect"
            @main-view-search="handleMainViewSearch" />
        </div>
      </div>

      <div class="knowledge-main-layout">
        <!-- 文件结构树形导航 -->
        <div v-if="showBreadcrumb" class="file-tree-navigator">
          <div class="tree-header">
            <span class="tree-title">{{ knowledgeLibraryName }}</span>
          </div>
          <div class="tree-content">
            <TreeNode v-for="item in fileTreeData" :key="item.id" :node="item" />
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
                <!-- 文件类型根据扩展名显示自定义图标 -->
                <img
                  v-if="hasCustomFileIcon(item)"
                  :src="getFileIconPath(item.originalData?.fileName || '')"
                  :class="['kb-item-icon', 'kb-item-file-icon']"
                  alt="文件图标" />
                <Icon v-else :icon="getItemIcon(item)" :class="['kb-item-icon', getItemIconClass(item)]" />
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
                  <div class="table-name-cell" @dblclick="handleItemDoubleClick(record)">
                    <!-- 文件类型根据扩展名显示自定义图标 -->
                    <img
                      v-if="hasCustomFileIcon(record)"
                      :src="getFileIconPath(record.originalData?.fileName || '')"
                      :class="['table-icon', 'table-file-icon']"
                      alt="文件图标" />
                    <Icon v-else :icon="getItemIcon(record)" :class="['table-icon', getItemIconClass(record)]" />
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

  <!-- 收文详情弹窗 -->
  <ReceiptFormStandalone class="knowledge-popup" @register="registerReceiptForm" />

  <!-- 发文详情弹窗 -->
  <DispatchFormStandalone class="knowledge-popup" @register="registerDispatchForm" />

  <!-- 文档预览弹窗 -->
  <DocumentPreviewModal @register="registerDocumentPreview" />

  <!-- 迁移弹窗 -->
  <MigrateModal ref="migrateModalRef" @success="handleMigrateSuccess" />

  <!-- Foxit 文档编辑器 -->
  <FoxitDocEditor ref="foxitEditorRef" />

  <!-- 分享弹窗 -->
  <ShareModal ref="shareModalRef" @success="handleShareSuccess" />

  <!-- 全屏加载遮罩 -->
  <div v-if="loading" class="loading-overlay">
    <div class="loading-content">
      <a-spin size="large" />
      <div class="loading-text">加载中，请稍候...</div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted, nextTick, computed, defineComponent, h, getCurrentInstance } from 'vue';
  import { Icon } from '/@/components/Icon';
  import { Modal } from 'ant-design-vue';
  import { useRoute } from 'vue-router';
  import KnowledgeOrgTree from '/@/components/Zhpt/Organize/src/KnowledgeOrgTree.vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useTabs } from '/@/hooks/web/useTabs';
  import { useModal } from '/@/components/Modal';
  import { usePopup } from '/@/components/Popup';
  import treeSvg from '/@/assets/svg/tree.svg';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import {
    NewFolderModal,
    NewDocumentModal,
    FolderSettingsModal,
    FileSettingsModal,
    DocumentSettingsModal,
    DocumentPreviewModal,
    MigrateModal,
    FolderSelectModal,
    KnowledgeSearch,
    ShareModal,
  } from './components';
  import ReceiptFormStandalone from '/@/views/pub/document/receipt/FormStandalone.vue';
  import DispatchFormStandalone from '/@/views/pub/document/dispatch/FormStandalone.vue';
  import { Spin } from 'ant-design-vue';
  import {
    getKnowledgeList,
    getKnowledgeTree,
    uploadFile,
    createFile,
    deleteKnowledgeItem,
    collectKnowledgeItem,
    type KnowledgeListParams,
    type CreateFileParams,
    recordKnowledgeView as recordKnowledgeViewApi,
    downloadKnowledgeFile,
  } from '/@/api/extend/knowledge';

  // 获取路由参数
  const route = useRoute();
  const { setTitle } = useTabs();
  const isDept = ref<string>('1'); // 1-科室资料库, 2-专题信息库, 3-个人知识库

  // 视图模式状态
  const viewMode = ref<'grid' | 'list'>('grid');

  // 文件树显示状态
  const showBreadcrumb = ref(false);

  // 选中的文件夹ID
  const selectedFolderId = ref('0');

  // 当前选中的部门ID和名称
  const currentDeptId = ref<string>('');
  const currentDeptName = ref<string>('');

  // 搜索模式状态
  const isSearchMode = ref(false);
  const searchKeyword = ref('');
  const searchFilters = ref<any>({});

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

  // 预加载所有文件类型图标（使用 /src 开头的绝对路径）
  const fileIcons = import.meta.glob('/src/assets/file/*.png', { eager: true, as: 'url' });

  // 从文件名中提取扩展名
  function getFileExtension(fileName: string): string {
    if (!fileName || !fileName.includes('.')) return '';
    const ext = fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase();
    return ext;
  }

  // 获取文件图标路径（根据扩展名）
  function getFileIconPath(fileName: string): string | null {
    const ext = getFileExtension(fileName);
    if (!ext) return null;

    // 扩展名映射表（某些扩展名映射到同一个图标）
    const extensionMap: { [key: string]: string } = {
      // 图片格式映射到 jpg
      jpg: 'jpg',
      jpeg: 'jpg',
      png: 'jpg',
      gif: 'jpg',
      bmp: 'jpg',
      webp: 'jpg',
      // 压缩格式
      '7z': '7z',
      rar: 'rar',
      zip: 'zip',
      // Office 文档
      doc: 'doc',
      docx: 'docx',
      xls: 'xls',
      xlsx: 'xlsx',
      ppt: 'ppt',
      pptx: 'pptx',
      // WPS 格式
      wps: 'wps',
      et: 'et',
      // PDF 和 OFD
      pdf: 'pdf',
      ofd: 'ofd',
      // 设计文件
      psd: 'psd',
      cdr: 'cdr',
      svg: 'svg',
      // 其他
      jar: 'jar',
    };

    // 获取映射后的图标名称
    const iconName = extensionMap[ext];
    if (iconName) {
      // 从预加载的图标中查找（使用 /src 开头的绝对路径）
      const searchKey = `/src/assets/file/${iconName}.png`;
      const iconPath = fileIcons[searchKey];
      return iconPath || null;
    }

    return null;
  }

  // 根据项目类型获取图标
  function getItemIcon(item: any): string {
    const objType = item.originalData?.objType || '';
    if (objType === 'FOLDER') {
      return 'ant-design:folder-filled';
    } else if (objType === 'FILE') {
      return 'ant-design:file-text-filled'; // 文件使用文档的蓝色图标（作为默认）
    } else if (objType === 'DOC') {
      return 'ant-design:container-outlined'; // 文档使用新的容器图标
    }
    return 'ant-design:file-text-filled';
  }

  // 判断文件是否有自定义图标
  function hasCustomFileIcon(item: any): boolean {
    const objType = item.originalData?.objType || '';
    if (objType !== 'FILE') return false;
    const fileName = item.originalData?.fileName || '';
    return getFileIconPath(fileName) !== null;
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

  // 记录知识库浏览行为
  async function recordKnowledgeView(knowledgeId?: string | number | null) {
    const id = knowledgeId !== undefined && knowledgeId !== null ? String(knowledgeId).trim() : '';
    if (!id || id === '0') return;
    try {
      await recordKnowledgeViewApi(id);
    } catch (error) {
      console.error('记录知识库浏览日志失败:', error);
    }
  }

  // 处理搜索结果选择（下拉列表点击）
  async function handleSearchResultSelect(result: any) {
    console.log('搜索结果被选中:', result);

    // 搜索组件已经返回了格式化的数据，直接使用
    // result 结构: { key, name, type, parentId, originalData }
    // 需要确保 name 使用 fileTitle 优先
    const searchItem = {
      ...result,
      name: result.originalData?.fileTitle || result.originalData?.fileName || result.name,
    };

    console.log('转换后的搜索项:', searchItem);

    // 直接调用双击逻辑
    await handleItemDoubleClick(searchItem);
  }

  // 处理主视图搜索（按回车或筛选）
  async function handleMainViewSearch(keyword: string, filters: any = {}) {
    console.log('主视图搜索:', { keyword, filters });

    // 检查是否有部门ID（科室资料库需要）
    if (isDept.value === '1' && !currentDeptId.value) {
      createMessage.warning('请先选择科室');
      return;
    }

    // 如果关键词为空且没有筛选条件，退出搜索模式
    if (!keyword.trim() && Object.keys(filters).length === 0) {
      exitSearchMode();
      return;
    }

    try {
      loading.value = true;

      // 进入搜索模式
      isSearchMode.value = true;
      searchKeyword.value = keyword;
      searchFilters.value = filters;

      // 构建搜索参数（专题信息库和个人知识库不需要部门ID）
      const deptId = isDept.value === '2' || isDept.value === '3' ? '' : currentDeptId.value;
      const params: KnowledgeListParams = {
        keyword: keyword.trim(),
        pageSize: 100,
        currentPage: 1,
        docType: docType.value,
        deptId: deptId,
        ...filters, // 合并筛选参数
      };

      const res = await getKnowledgeList(params);

      // 处理搜索结果，转换为主视图数据格式
      const apiData = res.data?.list || [];
      tableData.value = apiData.map((item: any) => ({
        key: item.id,
        name: item.fileTitle || item.fileName,
        type: item.objType === 'FOLDER' ? 'folder' : 'file',
        size: item.fileSize ? formatFileSize(item.fileSize) : '-',
        visits: item.viewTotal || '0',
        updateTime: item.lastModifyTime || '-',
        updater: item.lastModifyUser || '-',
        originalData: item,
      }));

      // 更新面包屑
      breadcrumbItems.value = [{ id: 'search', name: '搜索结果', path: 'search' }];

      // 清空选中状态
      clearSelection();

      createMessage.success(`找到 ${tableData.value.length} 条结果`);
    } catch (error) {
      console.error('搜索失败:', error);
      createMessage.error('搜索失败，请重试');
      tableData.value = [];
    } finally {
      loading.value = false;
    }
  }

  // 退出搜索模式
  async function exitSearchMode() {
    isSearchMode.value = false;
    searchKeyword.value = '';
    searchFilters.value = {};

    // 返回到当前文件夹
    await loadKnowledgeData(selectedFolderId.value);

    // 恢复面包屑
    updateBreadcrumb(selectedFolderId.value);
  }

  // 组件引用
  const newFolderModalRef = ref();
  const newDocumentModalRef = ref();
  const folderSettingsModalRef = ref();
  const fileSettingsModalRef = ref();
  const documentSettingsModalRef = ref();
  const migrateModalRef = ref();
  const folderSelectModalRef = ref();
  const foxitEditorRef = ref();
  const shareModalRef = ref();
  const instance = getCurrentInstance();

  // 收文/发文独立表单弹窗
  const [registerReceiptForm, { openPopup: openReceiptForm }] = usePopup();
  const [registerDispatchForm, { openPopup: openDispatchForm }] = usePopup();

  // 注册文档预览弹窗
  const [registerDocumentPreview, { openModal: openDocumentPreview }] = useModal();

  // 文件结构树形数据（从测试数据加载）
  const fileTreeData = ref<any[]>([]);

  // 面包屑导航数据
  const breadcrumbItems = ref<Array<{ id: string; name: string; path: string }>>([]);

  // 完整的路径映射（保存从根到每个节点的完整路径）
  const folderPathMap = ref<Map<string, Array<{ id: string; name: string }>>>(new Map());

  // 面包屑容器引用
  const breadcrumbContainerRef = ref<HTMLElement>();

  // 计算属性：处理过长面包屑的显示逻辑
  const displayBreadcrumbItems = computed(() => {
    const items = breadcrumbItems.value;

    if (items.length === 0) {
      return [];
    }

    // 估算总字符长度（包括分隔符）
    // 每个分隔符大约占 2 个字符的宽度
    const totalTextLength = items.reduce((sum, item) => {
      // 中文字符算2个字符，英文算1个
      const nameLength = (item.name || '').split('').reduce((len, char) => {
        return len + (/[\u4e00-\u9fa5]/.test(char) ? 2 : 1);
      }, 0);
      return sum + nameLength;
    }, 0);
    const separatorLength = (items.length - 1) * 2; // 分隔符宽度
    const estimatedLength = totalTextLength + separatorLength;

    // 根据容器宽度或估算长度判断是否需要省略
    // 有侧边栏时容器较窄，约可容纳 100 字符；无侧边栏时约 120 字符
    const maxCharLength = showOrgTree.value ? 100 : 120;
    const needsEllipsis = estimatedLength > maxCharLength;

    console.log('面包屑宽度估算:', {
      items数量: items.length,
      文本总长度: totalTextLength,
      分隔符长度: separatorLength,
      估算总长度: estimatedLength,
      最大容纳长度: maxCharLength,
      需要省略: needsEllipsis,
    });

    if (!needsEllipsis) {
      // 不需要省略，全部显示
      const result = items.map((item, index) => ({
        ...item,
        isEllipsis: false,
        isLast: index === items.length - 1,
      }));
      console.log('面包屑显示（全部显示）:', result);
      return result;
    }

    // 需要省略时，显示：前2个 + 省略号 + 后2个
    const result: any[] = [];

    // 添加前2个
    result.push({
      ...items[0],
      isEllipsis: false,
      isLast: false,
    });

    if (items.length > 1) {
      result.push({
        ...items[1],
        isEllipsis: false,
        isLast: false,
      });
    }

    // 添加省略号占位符
    result.push({
      id: 'ellipsis',
      name: '...',
      path: '',
      isEllipsis: true,
      isLast: false,
    });

    // 添加后2个
    if (items.length > 2) {
      const lastTwoStart = items.length - 2;
      result.push({
        ...items[lastTwoStart],
        isEllipsis: false,
        isLast: false,
      });
    }

    if (items.length > 1) {
      result.push({
        ...items[items.length - 1],
        isEllipsis: false,
        isLast: true,
      });
    }

    console.log('面包屑显示（带省略）:', {
      original: items,
      display: result,
      省略层数: items.length - 4,
    });

    return result;
  });

  // 计算属性：是否可以显示设置按钮（只选中一个项目时）
  const canShowSettings = computed(() => {
    return selectedRowKeys.value.length === 1;
  });

  // 计算属性：是否可以迁移（选中了一个或多个项目）
  // 计算属性：是否包含个人项目（ID 含 USER_）
  const hasUserSelection = computed(() => {
    if (selectedRowKeys.value.length === 0) return false;
    return tableData.value.some(item => {
      if (!selectedRowKeys.value.includes(item.key)) return false;
      const key = item.key || '';
      const originalId = item.originalData?.id || '';
      return key.includes('USER_') || originalId.includes('USER_');
    });
  });

  const canMigrate = computed(() => {
    return selectedRowKeys.value.length > 0 && !hasUserSelection.value;
  });

  // 计算属性：是否可以删除（选中了一个或多个项目）
  const canDelete = computed(() => {
    return selectedRowKeys.value.length > 0 && !hasUserSelection.value;
  });

  // 计算属性：是否可以下载（选中了文件类型的项目）
  const canDownload = computed(() => {
    if (selectedRowKeys.value.length === 0) return false;

    const selectedItems = tableData.value.filter(item => selectedRowKeys.value.includes(item.key));
    return selectedItems.every(item => item.originalData?.objType === 'FILE');
  });

  // 计算属性：是否可以收藏（只选中一个项目时）
  const canCollect = computed(() => {
    return selectedRowKeys.value.length > 0;
  });

  // 计算属性：是否可以分享（至少选中一个项目）
  const canShare = computed(() => {
    return selectedRowKeys.value.length > 0;
  });

  // 计算属性：当前选中项是否已收藏（多选时：全部已收藏返回true，全部未收藏返回false，部分已收藏返回null）
  const isCollected = computed(() => {
    if (!canCollect.value || selectedRowKeys.value.length === 0) return false;

    // 单选情况
    if (selectedRowKeys.value.length === 1) {
      const item = selectedItem.value;
      return item?.originalData?.isCollected === 1;
    }

    // 多选情况：检查所有选中项的收藏状态
    const selectedItems = tableData.value.filter(item => selectedRowKeys.value.includes(item.key));
    if (selectedItems.length === 0) return false;

    const collectedCount = selectedItems.filter(item => item.originalData?.isCollected === 1).length;
    if (collectedCount === 0) return false; // 全部未收藏
    if (collectedCount === selectedItems.length) return true; // 全部已收藏
    return null; // 部分已收藏（用于显示不确定状态）
  });

  // 计算属性：收藏按钮的提示文本
  const getCollectTitle = computed(() => {
    if (!canCollect.value) return '请选择项目';
    if (selectedRowKeys.value.length === 1) {
      return isCollected.value === true ? '取消收藏' : '收藏';
    }
    // 多选情况
    if (isCollected.value === true) return `取消收藏（已选${selectedRowKeys.value.length}项）`;
    if (isCollected.value === null) return `收藏/取消收藏（已选${selectedRowKeys.value.length}项，部分已收藏）`;
    return `收藏（已选${selectedRowKeys.value.length}项）`;
  });

  // 计算属性：是否可以新建（科室资料库需要选择科室，专题信息库和个人知识库直接可用）
  const canCreate = computed(() => {
    if (isDept.value === '2' || isDept.value === '3') {
      return true; // 专题信息库和个人知识库直接可用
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
    // 如果在搜索模式，显示搜索结果
    if (isSearchMode.value) {
      return '搜索结果';
    }
    return currentDeptName.value ? currentDeptName.value + '知识库' : '知识库';
  });

  // 计算属性：文档类型(DEPT-科室资料库,TOPIC-专题信息库,PRIVATE-个人知识库)
  const docType = computed(() => {
    if (isDept.value === '2') return 'TOPIC';
    if (isDept.value === '3') return 'PRIVATE';
    return 'DEPT';
  });

  // 计算属性：是否显示组织树（只有科室资料库显示）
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

  // 递归转换树形数据格式
  function convertTreeNode(node: any): any {
    return {
      id: node.id,
      name: node.text, // 使用text作为显示名称
      expanded: node.isexpand || false,
      children: node.childNodes && node.childNodes.length > 0 ? node.childNodes.map((child: any) => convertTreeNode(child)) : [],
    };
  }

  // 从API加载知识库树形结构
  async function loadKnowledgeTreeData(showLoading: boolean = true) {
    // 专题信息库和个人知识库不需要部门ID，科室资料库需要部门ID
    if (isDept.value === '1' && !currentDeptId.value) {
      // 科室资料库如果没有选中部门，清空树形数据
      fileTreeData.value = [];
      return;
    }

    try {
      if (showLoading) {
        loading.value = true;
      }
      // 专题信息库和个人知识库使用空字符串作为deptId，科室资料库使用选中的部门ID
      const deptId = isDept.value === '2' || isDept.value === '3' ? '' : currentDeptId.value;
      const res = await getKnowledgeTree('0', deptId, docType.value);
      // 处理API返回的树形数据，直接使用返回的树形结构
      const treeData = res.data || [];
      // 递归转换数据格式，适配页面显示（支持任意层级）
      fileTreeData.value = treeData.map((item: any) => convertTreeNode(item));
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
    // 专题信息库和个人知识库不需要部门ID，科室资料库需要部门ID
    if (isDept.value === '1' && !currentDeptId.value) {
      // 科室资料库如果没有选中部门，清空数据
      tableData.value = [];
      return;
    }

    try {
      if (showLoading) {
        loading.value = true;
      }
      // 专题信息库和个人知识库使用空字符串作为deptId，科室资料库使用选中的部门ID
      const deptId = isDept.value === '2' || isDept.value === '3' ? '' : currentDeptId.value;

      const params: KnowledgeListParams = {
        keyword: '', // 空值
        pageSize: 100, // 固定100
        currentPage: 1, // 固定1
        parentId: folderId || '0', // 文件夹ID，默认为'0'
        docType: docType.value, // 文档类型(DEPT-科室资料库,TOPIC-专题信息库,PRIVATE-个人知识库)
        deptId: deptId, // 当前选中的部门ID
        // objType 先不传
      };

      const res = await getKnowledgeList(params);
      // 处理API返回的数据，转换为页面所需格式
      const apiData = res.data?.list || [];
      tableData.value = apiData.map((item: any) => ({
        key: item.id,
        name: item.fileTitle || item.fileName, // 优先使用 title，没有则使用 fileName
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
    } else if (isDept.value === '3') {
      title = '个人知识库';
    }
    setTitle(title);
  }

  // 初始化：只加载树结构，不加载数据
  onMounted(async () => {
    instance?.appContext.app.component('ASpin', Spin);
    instance?.appContext.app.component('a-spin', Spin);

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

    // 如果是专题信息库（isDept=2）或个人知识库（isDept=3），直接加载数据，不需要选择科室
    if (isDept.value === '2' || isDept.value === '3') {
      try {
        loading.value = true;
        // 设置默认值，专题信息库和个人知识库使用空字符串作为 deptId
        currentDeptId.value = '';
        currentDeptName.value = isDept.value === '3' ? '个人知识库' : '专题信息库';
        // 设置根目录的 selectedFolderId 为 '0'
        selectedFolderId.value = '0';

        // 加载数据
        await Promise.all([loadKnowledgeTreeData(false), loadKnowledgeData('0', false)]);

        const libraryName = isDept.value === '3' ? '个人知识库' : '专题信息库';
        createMessage.success(`已进入${libraryName}`);
      } catch (error) {
        const libraryName = isDept.value === '3' ? '个人知识库' : '专题信息库';
        console.error(`加载${libraryName}失败:`, error);
        createMessage.error(`加载${libraryName}失败`);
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
    await navigateToFolder(folder.id, true, folder.name);
    // 清空选中状态
    clearSelection();
  }

  // 后退功能
  async function goBack() {
    if (canGoBack.value) {
      currentHistoryIndex.value--;
      const folderId = navigationHistory.value[currentHistoryIndex.value];

      selectedFolderId.value = folderId;

      // 从缓存恢复路径
      const savedPath = folderPathMap.value.get(folderId);
      if (savedPath) {
        breadcrumbItems.value = savedPath.map(item => ({ ...item, path: item.id }));
        console.log('后退 - 从缓存恢复路径:', breadcrumbItems.value);
      }

      await recordKnowledgeView(folderId);

      // 加载文件夹内容
      await loadKnowledgeData(folderId);

      // 同步更新树形导航的选中状态
      updateTreeSelection(folderId);

      updateNavigationButtons();
      // 清空选中状态
      clearSelection();
    }
  }

  // 前进功能
  async function goForward() {
    if (canGoForward.value) {
      currentHistoryIndex.value++;
      const folderId = navigationHistory.value[currentHistoryIndex.value];

      selectedFolderId.value = folderId;

      // 从缓存恢复路径
      const savedPath = folderPathMap.value.get(folderId);
      if (savedPath) {
        breadcrumbItems.value = savedPath.map(item => ({ ...item, path: item.id }));
        console.log('前进 - 从缓存恢复路径:', breadcrumbItems.value);
      }

      await recordKnowledgeView(folderId);

      // 加载文件夹内容
      await loadKnowledgeData(folderId);

      // 同步更新树形导航的选中状态
      updateTreeSelection(folderId);

      updateNavigationButtons();
      // 清空选中状态
      clearSelection();
    }
  }

  // 首页功能
  async function goHome() {
    // 如果在搜索模式，先退出搜索模式
    if (isSearchMode.value) {
      await exitSearchMode();
    }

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
  async function navigateToFolder(folderId: string, addToHistoryFlag: boolean = true, folderName?: string) {
    const targetId = folderId === 'root' ? '0' : folderId;
    selectedFolderId.value = targetId;

    if (targetId && targetId !== '0') {
      await recordKnowledgeView(targetId);
    }

    // 先更新面包屑导航（在加载数据前，这时 tableData 还包含当前文件夹）
    updateBreadcrumb(targetId, folderName);

    // 加载文件夹内容（这会改变 tableData）
    await loadKnowledgeData(targetId);

    // 同步更新树形导航的选中状态
    updateTreeSelection(targetId);

    // 根据参数决定是否添加到历史记录
    if (addToHistoryFlag) {
      addToHistory(targetId);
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

    // 专题信息库和个人知识库 deptId 为空字符串
    const finalDeptId = isDept.value === '2' || isDept.value === '3' ? '' : currentDeptId.value;

    newDocumentModalRef.value?.open({
      deptId: finalDeptId,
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
    input.multiple = true; // 支持多文件上传，按住Ctrl可选择多个文件
    input.accept = '*'; // 接受所有文件类型

    input.onchange = async event => {
      const files = (event.target as HTMLInputElement).files;
      if (!files || files.length === 0) return;

      // 如果选择了多个文件，显示总体提示
      if (files.length > 1) {
        createMessage.info(`准备上传 ${files.length} 个文件...`);
      }

      // 依次上传所有选中的文件
      for (let i = 0; i < files.length; i++) {
        await uploadFileToKnowledge(files[i], i + 1, files.length);
      }
    };

    input.click();
  }

  // 上传文件到知识库
  async function uploadFileToKnowledge(file: File, currentIndex?: number, totalCount?: number) {
    // 显示上传进度提示
    const loadingMessage =
      currentIndex && totalCount && totalCount > 1 ? `正在上传第 ${currentIndex}/${totalCount} 个文件: ${file.name}...` : `文件上传中: ${file.name}...`;
    const hide = createMessage.loading(loadingMessage, 0);

    try {
      // 第一步：上传文件到服务器
      const uploadRes = await uploadFile(file);

      if (!uploadRes.data) {
        hide();
        throw new Error('文件上传失败');
      }
      console.log(uploadRes.data, 'uploadRes.data');
      const { originalName, fileName, fileSize, filePath, uploadTime, filetype, fileId } = uploadRes.data;

      // 优先使用 originalName，没有则使用 fileName
      const finalFileName = originalName || fileName;

      // 第二步：创建文件记录
      const fileParams: CreateFileParams = {
        fileTitle: finalFileName,
        // 文档类型(DEPT-科室资料库,TOPIC-专题信息库,PRIVATE-个人知识库)
        docType: docType.value,
        // 对象类型，文件固定为FILE
        objType: 'FILE',
        relationId: fileId,
        deptId: currentDeptId.value,
        parentId: selectedFolderId.value || '0',
        path: filePath,
        fileType: finalFileName,
        fileName: fileName,
      };

      const createRes = await createFile(fileParams);

      hide();

      // 根据是否是批量上传显示不同的成功消息
      if (currentIndex && totalCount && totalCount > 1) {
        createMessage.success(`第 ${currentIndex}/${totalCount} 个文件上传成功: ${file.name}`);
      } else {
        createMessage.success('文件上传成功！');
      }

      // 第三步：刷新数据
      await loadKnowledgeTreeData(false);
      await loadKnowledgeData(selectedFolderId.value, false);
    } catch (error) {
      hide();
      console.error('文件上传失败:', error);
      const errorMessage =
        currentIndex && totalCount && totalCount > 1 ? `第 ${currentIndex}/${totalCount} 个文件上传失败: ${file.name}` : '文件上传失败，请重试';
      createMessage.error(errorMessage);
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
    if (selectedRowKeys.value.length === 0) {
      createMessage.warning('请先选择要迁移的文件或文件夹');
      return;
    }

    if (hasUserSelection.value) {
      createMessage.warning('包含个人项目，无法执行迁移');
      return;
    }

    // 只有科室资料库（isDept=1）才需要检查科室 ID
    if (isDept.value === '1' && !currentDeptId.value) {
      createMessage.warning('请先选择科室');
      return;
    }

    // 获取所有选中的项
    const selectedItems = tableData.value.filter(item => selectedRowKeys.value.includes(item.key));
    // 打开迁移弹窗，传递 docType 和 isDept
    migrateModalRef.value?.open(selectedItems, docType.value, isDept.value);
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

  // 处理收藏按钮点击
  async function handleCollect() {
    if (!canCollect.value || selectedRowKeys.value.length === 0) {
      createMessage.warning('请先选择项目');
      return;
    }

    // 获取所有选中项的ID
    const selectedIds = selectedRowKeys.value;
    const selectedItems = tableData.value.filter(item => selectedIds.includes(item.key));

    // 判断操作类型：如果全部已收藏，则取消收藏；否则进行收藏
    const collectedCount = selectedItems.filter(item => item.originalData?.isCollected === 1).length;
    const isAllCollected = collectedCount === selectedItems.length;
    const actionText = isAllCollected ? '取消收藏' : '收藏';
    const count = selectedIds.length;

    try {
      loading.value = true;

      // 调用收藏接口（支持多选，多个ID用逗号分隔）
      await collectKnowledgeItem(selectedIds);

      createMessage.success(`${actionText}成功！已处理${count}项`);

      // 刷新文件结构树形导航
      await loadKnowledgeTreeData(false);

      // 刷新当前文件夹内容
      await loadKnowledgeData(selectedFolderId.value, false);
    } catch (error) {
      console.error(`${actionText}失败:`, error);
      createMessage.error(`${actionText}失败，请重试`);
    } finally {
      loading.value = false;
    }
  }

  // 处理分享按钮点击
  function handleShare() {
    if (!canShare.value || selectedRowKeys.value.length === 0) {
      createMessage.warning('请先选择项目');
      return;
    }

    // 获取所有选中项的ID
    const selectedIds = selectedRowKeys.value;
    const selectedItems = tableData.value.filter(item => selectedIds.includes(item.key));

    // 多选分享：使用第一个选中项的分享类型和分享ID作为默认值
    const firstItem = selectedItems[0];
    shareModalRef.value?.open({
      ids: selectedIds, // 传递多个ID数组
      docType: docType.value,
      shareType: firstItem?.originalData?.shareType || 'ALL',
      shareIds: firstItem?.originalData?.shareIds || [],
    });
  }

  // 分享成功回调
  async function handleShareSuccess() {
    createMessage.success('分享成功！');
    await loadKnowledgeTreeData(false);
    await loadKnowledgeData(selectedFolderId.value, false);
  }

  // 下载单个文件
  async function downloadFile(fileItem: any) {
    const fileId = fileItem.originalData?.relationId || fileItem.key;

    try {
      // 调用下载接口
      const response = await downloadKnowledgeFile(fileId);

      // 创建下载链接
      const blob = new Blob([response], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // 设置下载文件名（优先使用 title，如果 title 没有扩展名则从 fileName 获取）
      let downloadFileName = fileItem.name || `file_${fileId}`;
      const originalFileName = fileItem.originalData?.fileName || '';

      // 如果下载文件名没有扩展名，但原始文件名有，则添加扩展名
      if (downloadFileName && !downloadFileName.includes('.') && originalFileName.includes('.')) {
        const ext = originalFileName.substring(originalFileName.lastIndexOf('.'));
        downloadFileName += ext;
      }

      link.download = downloadFileName;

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
    if (selectedRowKeys.value.length === 0) {
      createMessage.warning('请先选择要删除的项目');
      return;
    }

    if (hasUserSelection.value) {
      createMessage.warning('包含个人项目，无法删除');
      return;
    }

    // 获取所有选中的项目
    const selectedItems = tableData.value.filter(item => selectedRowKeys.value.includes(item.key));

    // 生成确认消息
    let confirmContent = '';
    if (selectedItems.length === 1) {
      const item = selectedItems[0];
      const objType = item.originalData?.objType || '';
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
      confirmContent = `确定要删除${itemType}"${item.name}"吗？此操作不可恢复。`;
    } else {
      confirmContent = `确定要删除所选的${selectedItems.length}个项目吗？此操作不可恢复。`;
    }

    // 显示确认对话框
    Modal.confirm({
      title: '确认删除',
      content: confirmContent,
      okText: '确认',
      cancelText: '取消',
      okType: 'danger',
      onOk: async () => {
        try {
          loading.value = true;

          // 统一使用 deleteKnowledgeItem 接口删除所有类型
          const ids = selectedItems.length === 1 ? selectedItems[0].key : selectedItems.map(item => item.key).join(',');

          await deleteKnowledgeItem(ids);

          const successMsg = selectedItems.length === 1 ? '删除成功！' : `${selectedItems.length}个项目删除成功！`;
          createMessage.success(successMsg);

          // 清空选中状态
          clearSelection();

          // 刷新文件结构树形导航
          await loadKnowledgeTreeData(false);

          // 刷新当前文件夹内容
          await loadKnowledgeData(selectedFolderId.value, false);
        } catch (error) {
          console.error('删除失败:', error);
          createMessage.error('删除失败，请重试');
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

  // 处理项目双击事件（进入文件夹、预览文档或下载文件）
  async function handleItemDoubleClick(item: any) {
    const objType = item.originalData?.objType || '';
    const knowledgeId = item.originalData?.id || item.key;

    if (item.type === 'folder') {
      // 如果在搜索模式，先退出搜索模式
      if (isSearchMode.value) {
        isSearchMode.value = false;
        searchKeyword.value = '';
        searchFilters.value = {};
      }

      // 进入文件夹，使用原始数据的id和名称
      const folderId = item.originalData?.id || item.key;
      const folderName = item.name || item.originalData?.fileName;
      console.log('双击文件夹，准备导航:', {
        folderId,
        folderName,
        item,
      });
      // 使用统一的导航方法，会自动同步所有导航状态
      await navigateToFolder(folderId, true, folderName);
      // 清空选中状态
      clearSelection();
      return;
    }

    if (objType === 'RECEIVE') {
      const targetId = item.originalData?.relationId || item.originalData?.id || item.key;
      if (!targetId) {
        createMessage.error('找不到关联的收文记录');
        return;
      }
      await recordKnowledgeView(knowledgeId);
      console.log('[Knowledge] 打开收文详情', {
        objType,
        targetId,
        item,
        relationId: item.originalData?.relationId,
        originalId: item.originalData?.id,
      });
      openReceiptForm(true, { id: targetId, mode: 'view', record: { id: targetId } });
      return;
    }

    if (objType === 'DISPATCH') {
      const targetId = item.originalData?.relationId || item.originalData?.id || item.key;
      if (!targetId) {
        createMessage.error('找不到关联的发文记录');
        return;
      }
      await recordKnowledgeView(knowledgeId);
      console.log('[Knowledge] 打开发文详情', {
        objType,
        targetId,
        item,
        relationId: item.originalData?.relationId,
        originalId: item.originalData?.id,
      });
      openDispatchForm(true, { id: targetId, mode: 'view', record: { id: targetId } });
      return;
    }

    if (objType === 'DOC') {
      // 文档类型，打开预览
      const relationId = item.originalData?.relationId || item.key;
      console.log('双击文档，准备预览，relationId:', relationId);
      console.log('文档数据:', item);
      await recordKnowledgeView(knowledgeId);
      openDocumentPreview(true, { relationId });
      return;
    }

    if (objType === 'FILE') {
      // 文件类型，使用 Foxit 编辑器预览或编辑
      console.log('双击文件，准备打开，文件数据:', item);
      const filePath = item.originalData?.path || '';
      const fileName = item.originalData?.fileName || ''; // 物理文件名，用于拼接路径
      const displayName = item.name || fileName; // 显示名称，优先使用 title
      const collaborative = item.originalData?.collaborative || '0'; // 协作字段，0-预览，1-编辑

      if (!filePath || !fileName) {
        createMessage.error('文件路径或文件名缺失，无法打开');
        return;
      }

      // 拼接完整的文件路径（使用物理文件名）
      const fullPath = `${filePath}${fileName}`;

      // 根据 collaborative 字段决定打开模式
      const editorMode = collaborative === '1' ? 'edit' : 'view';

      console.log(`文件打开模式: ${editorMode} (collaborative: ${collaborative})`);

      await recordKnowledgeView(knowledgeId);
      // 使用 Foxit 编辑器打开
      foxitEditorRef.value?.open({
        disableAutoSave: false,
        mode: editorMode,
        filePath: fullPath,
        name: displayName, // 显示用户友好的名称
      });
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
          // 如果找到目标节点且它有子节点，展开它
          if (item.children && item.children.length > 0) {
            item.expanded = true;
          }
          return true;
        }
        if (item.children && item.children.length > 0) {
          // 先递归查找子节点
          if (updateTreeItemSelection(item.children, targetId)) {
            // 如果在子节点中找到目标，展开当前节点
            item.expanded = true;
            return true;
          }
        }
      }
      return false;
    }

    // 更新选中状态
    selectedFolderId.value = folderId;
    // 递归展开路径
    updateTreeItemSelection(fileTreeData.value, folderId);
  }

  // 处理面包屑点击事件
  async function handleBreadcrumbClick(folderId: string) {
    // 如果点击的是搜索结果，不做任何操作
    if (folderId === 'search') {
      return;
    }

    // 如果在搜索模式，先退出搜索模式
    if (isSearchMode.value) {
      isSearchMode.value = false;
      searchKeyword.value = '';
      searchFilters.value = {};
    }

    // 找到点击的层级，截断面包屑到该层级
    const clickedIndex = breadcrumbItems.value.findIndex(item => item.id === folderId);
    if (clickedIndex >= 0) {
      // 截断到点击的层级
      const truncatedPath = breadcrumbItems.value.slice(0, clickedIndex + 1);
      breadcrumbItems.value = truncatedPath;
      folderPathMap.value.set(
        folderId,
        truncatedPath.map(item => ({ id: item.id, name: item.name })),
      );
    }

    // 使用统一的导航方法，会自动同步所有导航状态
    await navigateToFolder(folderId, true);
    // 清空选中状态
    clearSelection();
  }

  // 更新面包屑导航
  function updateBreadcrumb(folderId: string, folderName?: string) {
    // 如果在搜索模式，不更新面包屑
    if (isSearchMode.value) {
      return;
    }

    if (folderId === 'root' || folderId === '0' || !folderId) {
      // 根目录
      const rootPath = [{ id: '0', name: knowledgeLibraryName.value, path: '0' }];
      breadcrumbItems.value = rootPath;
      folderPathMap.value.set(
        '0',
        rootPath.map(item => ({ id: item.id, name: item.name })),
      );
      console.log('面包屑导航（根目录）:', breadcrumbItems.value);
      return;
    }

    // 1. 检查缓存中是否有路径
    const savedPath = folderPathMap.value.get(folderId);

    // 如果缓存中有路径，检查是否完整（最后一项的 name 不为空）
    if (savedPath && savedPath.length > 0) {
      const lastItem = savedPath[savedPath.length - 1];
      const isCacheValid = lastItem.name && lastItem.name !== '未知文件夹';

      if (isCacheValid) {
        // 验证缓存路径是否仍然有效：从树形数据中查找目标文件夹的实际路径，与缓存路径对比
        let actualPathFromTree: Array<{ id: string; name: string }> = [];
        let foundInTree = false;

        // 从树形数据中查找目标文件夹的实际路径
        function findActualPath(items: any[], targetId: string, currentPath: Array<{ id: string; name: string }> = []): boolean {
          for (const item of items) {
            const newPath = [...currentPath, { id: item.id, name: item.name }];
            if (item.id === targetId) {
              // 找到目标，构建完整路径
              actualPathFromTree = [{ id: '0', name: knowledgeLibraryName.value }, ...newPath];
              foundInTree = true;
              return true;
            }
            if (item.children && item.children.length > 0) {
              if (findActualPath(item.children, targetId, newPath)) {
                return true;
              }
            }
          }
          return false;
        }

        findActualPath(fileTreeData.value, folderId);

        // 比较缓存路径和实际路径是否一致
        let isPathValid = false;
        if (foundInTree && actualPathFromTree.length > 0) {
          // 比较路径长度和每个节点的ID
          if (actualPathFromTree.length === savedPath.length) {
            isPathValid = actualPathFromTree.every((item, index) => {
              return item.id === savedPath[index]?.id;
            });
          }
        }

        if (isPathValid) {
          // 缓存路径有效，直接使用
          breadcrumbItems.value = savedPath.map(item => ({ ...item, path: item.id }));
          console.log('面包屑导航（从缓存恢复，已验证有效）:', {
            folderId,
            breadcrumbItems: breadcrumbItems.value,
            count: breadcrumbItems.value.length,
          });
          return;
        } else {
          // 缓存路径无效（文件位置已变动），删除缓存，继续后续逻辑重新构建
          console.log('缓存路径无效（文件位置已变动），删除缓存并重新构建:', {
            folderId,
            savedPath,
            actualPathFromTree,
            lastItem,
          });
          folderPathMap.value.delete(folderId);
          // 同时清除该路径中所有子文件夹的缓存，因为它们的位置也可能已变动
          savedPath.forEach(pathItem => {
            if (pathItem.id !== folderId && pathItem.id !== '0') {
              folderPathMap.value.delete(pathItem.id);
            }
          });
        }
      } else {
        // 缓存数据不完整，删除缓存，继续后续逻辑重新构建
        console.log('缓存数据不完整，删除缓存:', { savedPath, lastItem });
        folderPathMap.value.delete(folderId);
      }
    }

    // 2. 尝试从树形数据中查找
    const pathFromTree: Array<{ id: string; name: string; path: string }> = [];
    let foundInTree = false;

    function findPath(items: any[], targetId: string, currentPath: Array<{ id: string; name: string }> = []): boolean {
      for (const item of items) {
        const newPath = [...currentPath, { id: item.id, name: item.name }];
        if (item.id === targetId) {
          // 找到目标，构建完整路径
          pathFromTree.push({ id: '0', name: knowledgeLibraryName.value, path: '0' });
          for (const pathItem of newPath) {
            pathFromTree.push({ id: pathItem.id, name: pathItem.name, path: pathItem.id });
          }
          foundInTree = true;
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

    if (foundInTree && pathFromTree.length > 0) {
      // 从树中成功找到路径，但需要检查最后一项的 name 是否有效
      const lastItem = pathFromTree[pathFromTree.length - 1];

      // 如果最后一项的 name 无效，但传入了 folderName，使用传入的 folderName
      if ((!lastItem.name || lastItem.name === 'undefined') && folderName) {
        lastItem.name = folderName;
        console.log('从树查找到路径，但最后一项 name 无效，使用传入的 folderName:', folderName);
      }

      breadcrumbItems.value = pathFromTree;
      folderPathMap.value.set(
        folderId,
        pathFromTree.map(item => ({ id: item.id, name: item.name })),
      );
      console.log('面包屑导航（从树查找）:', {
        folderId,
        breadcrumbItems: breadcrumbItems.value,
        count: breadcrumbItems.value.length,
      });
    } else {
      // 3. 从树中找不到（深层节点），基于当前路径增量添加
      const alreadyInPath = breadcrumbItems.value.some(item => item.id === folderId);

      if (!alreadyInPath) {
        // 不在当前路径中，基于当前面包屑路径增量添加新层级
        // 优先使用传入的 folderName（这是最准确的）
        let currentName = folderName;

        // 如果没有传入 folderName，尝试从 tableData 查找
        if (!currentName) {
          const currentFolderData = tableData.value.find(item => item.key === folderId);
          currentName = currentFolderData?.name || currentFolderData?.originalData?.fileName;
        }

        // 最后的兜底
        if (!currentName) {
          currentName = '未知文件夹';
        }

        console.log('增量添加面包屑 - 调试信息:', {
          传入的folderName: folderName,
          从tableData查找的文件夹: tableData.value.find(item => item.key === folderId),
          最终使用的name: currentName,
          folderId,
          tableData长度: tableData.value.length,
        });

        const newPath = [...breadcrumbItems.value, { id: folderId, name: currentName, path: folderId }];

        breadcrumbItems.value = newPath;
        folderPathMap.value.set(
          folderId,
          newPath.map(item => ({ id: item.id, name: item.name })),
        );
        console.log('面包屑导航（增量添加）:', {
          folderId,
          folderName: currentName,
          breadcrumbItems: breadcrumbItems.value,
          count: breadcrumbItems.value.length,
        });
      } else {
        console.log('面包屑导航（已在路径中，不操作）:', {
          folderId,
          breadcrumbItems: breadcrumbItems.value,
        });
      }
    }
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
  // 递归树节点组件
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
  defineOptions({ name: 'system-knowledge' });
</script>

<style lang="less" scoped>
  .knowledge-layout {
    display: flex;
    height: 100%;
    background: #f5f7fb;
    position: relative;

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
          display: inline-flex;
          align-items: center;
          gap: 8px;

          .breadcrumb-close-icon {
            font-size: 14px;
            color: #999;
            cursor: pointer;
            transition: all 0.3s;
            padding: 2px;
            border-radius: 2px;

            &:hover {
              color: #ff4d4f;
              background-color: #fff1f0;
            }
          }
        }

        .breadcrumb-ellipsis {
          color: #999;
          font-size: 16px;
          font-weight: 500;
          cursor: default;
          user-select: none;
          letter-spacing: 2px;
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
        }

        .toolbar-right {
          display: flex;
          align-items: center;
        }

        .view-toggle {
          display: flex;
          gap: 32px;

          .view-icon {
            font-size: 22px !important;
            color: #5a6a85;
            cursor: pointer;
            transition: color 0.3s;

            &.active {
              color: #1890ff;
            }

            &:hover {
              color: #1890ff;
            }

            // 自定义 SVG 图标样式
            &.tree-icon {
              width: 22px;
              height: 22px;
              transition: filter 0.3s;
              // filter: opacity(0.65); // 默认状态稍微透明

              &.active {
                filter: brightness(0) saturate(100%) invert(51%) sepia(98%) saturate(2876%) hue-rotate(191deg) brightness(103%) contrast(101%);
              }

              &:hover {
                filter: brightness(0) saturate(100%) invert(51%) sepia(98%) saturate(2876%) hue-rotate(191deg) brightness(103%) contrast(101%);
              }
            }
          }
        }

        .navigation-controls {
          display: flex;
          gap: 32px;
          margin-left: 30px;

          .nav-icon {
            font-size: 22px !important;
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
          font-size: 22px !important;
          color: #5a6a85;
          cursor: pointer;
          transition: color 0.3s;
          margin-left: 32px;

          &:hover:not(.disabled) {
            color: #1890ff;
          }

          &.disabled {
            color: #d9d9d9;
            cursor: not-allowed;
          }

          &.collect-icon {
            &.collected {
              color: #ff4d4f;
            }

            &.indeterminate {
              color: #ff7875;
              opacity: 0.7;
            }

            &:hover:not(.disabled) {
              color: #ff4d4f;
            }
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
            min-height: 38px;
            cursor: pointer;
            transition: all 0.3s;
            position: relative;

            &:hover {
              background-color: #f5f5f5;

              .tree-item-name {
                color: #1890ff;
              }
            }

            &.active {
              background-color: #e6f7ff;

              // 左侧蓝色高亮条
              &::before {
                content: '';
                position: absolute;
                left: 0;
                top: 0;
                bottom: 0;
                width: 3px;
                background-color: #1890ff;
              }

              .tree-item-name {
                color: #1890ff;
                font-weight: 500;
              }
            }

            :deep(.tree-folder-icon) {
              font-size: 16px;
              color: #faad14 !important;
              margin-right: 8px;
              flex-shrink: 0;
            }

            .tree-item-name {
              flex: 1;
              font-size: 14px;
              color: #333;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
              transition: color 0.3s;
            }

            :deep(.tree-expand-icon) {
              font-size: 12px;
              color: #999;
              transition: all 0.3s;
              flex-shrink: 0;
              margin-left: 4px;
            }
          }

          .tree-children {
            // 移除之前的边框样式，因为现在由递归组件控制缩进
            display: block;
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
          padding: 28px 12px 8px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          border: 1px solid #f0f0f0;
          cursor: pointer;
          transition: all 0.3s;
          position: relative;
          height: 120px;
          width: 120px;
          box-sizing: border-box;
          overflow: hidden;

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

          // 文件类型的图片图标
          &.kb-item-file-icon {
            width: 36px;
            height: 36px;
            object-fit: contain;
          }
        }

        .kb-item-title {
          font-size: 12px;
          color: #333;
          text-align: center;
          line-height: 1.4;
          word-wrap: break-word;
          word-break: break-all;
          width: 100%;
          max-height: 50px; // 固定最大高度，防止撑开卡片
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2; // 最多显示3行
          line-clamp: 3; // 标准属性
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }
    }
  }

  .knowledge-popup {
    position: absolute !important;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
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

    // 文件类型的图片图标
    &.table-file-icon {
      width: 16px;
      height: 16px;
      object-fit: contain;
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
