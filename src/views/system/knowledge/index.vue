<template>
  <div class="knowledge-layout">
    <div class="knowledge-sidebar">
      <KnowledgeOrgTree title="组织机构" @select="handleOrgSelect" />
    </div>
    <div class="knowledge-content">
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
        <Icon icon="ant-design:plus-square-outlined" class="kb-icon" @click="showNewFolderModal" title="新建文件夹" />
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
              <div class="kb-item" v-for="item in tableData" :key="item.key">
                <a-checkbox
                  class="kb-item-checkbox"
                  :checked="selectedRowKeys.includes(item.key)"
                  @change="e => onItemSelectChange(item.key, e.target.checked)" />
                <Icon :icon="item.type === 'folder' ? 'ant-design:folder-filled' : 'ant-design:file-text-filled'" class="kb-item-icon" />
                <div class="kb-item-title">{{ item.name }}</div>
              </div>
            </div>
          </div>

          <!-- 三行表格视图 -->
          <div v-else class="kb-table">
            <a-table :columns="tableColumns" :data-source="tableData" :pagination="false" :row-selection="{ type: 'checkbox' }" size="middle">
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

  <!-- 新增文件夹弹窗 -->
  <BasicModal
    @register="registerNewFolderModal"
    title="新增文件夹"
    :width="600"
    :showOkBtn="true"
    :showCancelBtn="true"
    @ok="handleCreateFolder"
    @cancel="handleCancelCreateFolder">
    <a-form :model="newFolderForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
      <div class="form-section">
        <h4>基本信息设置</h4>
        <a-form-item label="文件夹名称" required>
          <a-input v-model:value="newFolderForm.folderName" placeholder="请输入文件夹名称" />
        </a-form-item>
        <a-form-item label="描述">
          <a-input v-model:value="newFolderForm.description" placeholder="请输入描述" />
        </a-form-item>
        <a-form-item label="是否有效">
          <a-radio-group v-model:value="newFolderForm.isActive">
            <a-radio value="enable">启用</a-radio>
            <a-radio value="disable">不启用</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="文档浏览安全水印">
          <a-radio-group v-model:value="newFolderForm.securityWatermark">
            <a-radio value="yes">是</a-radio>
            <a-radio value="no">否</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="文档浏览设置">
          <a-checkbox-group v-model:value="newFolderForm.browsingSettings">
            <a-checkbox value="pc">支持PC端浏览</a-checkbox>
            <a-checkbox value="mobile">支持移动端浏览</a-checkbox>
          </a-checkbox-group>
        </a-form-item>
        <a-form-item label="文档下载设置">
          <a-checkbox-group v-model:value="newFolderForm.downloadSettings">
            <a-checkbox value="pc">支持PC端下载</a-checkbox>
            <a-checkbox value="mobile">支持移动端下载</a-checkbox>
          </a-checkbox-group>
        </a-form-item>
      </div>

      <div class="form-section">
        <h4>管理权限设置</h4>
        <a-form-item label="文件夹管理员">
          <a-select v-model:value="newFolderForm.administrator" placeholder="请选择管理员" mode="multiple">
            <a-select-option value="admin1">管理员1</a-select-option>
            <a-select-option value="admin2">管理员2</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="文档编辑权限">
          <a-radio-group v-model:value="newFolderForm.editPermission">
            <a-radio value="hospital">全院</a-radio>
            <a-radio value="department">本科室</a-radio>
            <a-radio value="specific">特定人群</a-radio>
            <a-radio value="position">岗位群组</a-radio>
            <a-radio value="private">私人群组</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="可编辑人员" required>
          <a-select v-model:value="newFolderForm.editablePersonnel" placeholder="请选择可编辑人员" mode="multiple">
            <a-select-option value="user1">用户1</a-select-option>
            <a-select-option value="user2">用户2</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="文档查阅权限">
          <a-radio-group v-model:value="newFolderForm.viewPermission">
            <a-radio value="hospital">全院</a-radio>
            <a-radio value="department">本科室</a-radio>
            <a-radio value="specific">特定人群</a-radio>
            <a-radio value="position">岗位群组</a-radio>
            <a-radio value="private">私人群组</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="可查阅人员" required>
          <a-select v-model:value="newFolderForm.viewablePersonnel" placeholder="请选择可查阅人员" mode="multiple">
            <a-select-option value="user1">用户1</a-select-option>
            <a-select-option value="user2">用户2</a-select-option>
          </a-select>
        </a-form-item>
      </div>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import { Icon } from '/@/components/Icon';
  import KnowledgeOrgTree from '/@/components/Zhpt/Organize/src/KnowledgeOrgTree.vue';
  import { BasicModal, useModal } from '/@/components/Modal';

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

  // 新建文件夹弹窗状态
  const [registerNewFolderModal, { openModal: openNewFolderModal }] = useModal();
  const newFolderForm = ref({
    folderName: '',
    description: '',
    isActive: 'enable',
    securityWatermark: 'yes',
    browsingSettings: ['pc', 'mobile'],
    downloadSettings: ['pc', 'mobile'],
    administrator: [],
    editPermission: '',
    editablePersonnel: [],
    viewPermission: '',
    viewablePersonnel: [],
  });

  // 文件结构树形数据（从测试数据加载）
  const fileTreeData = ref<any[]>([]);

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
  }

  // 后退功能
  async function goBack() {
    if (canGoBack.value) {
      currentHistoryIndex.value--;
      const folderId = navigationHistory.value[currentHistoryIndex.value];
      await navigateToFolder(folderId);
    }
  }

  // 前进功能
  async function goForward() {
    if (canGoForward.value) {
      currentHistoryIndex.value++;
      const folderId = navigationHistory.value[currentHistoryIndex.value];
      await navigateToFolder(folderId);
    }
  }

  // 首页功能
  async function goHome() {
    await navigateToFolder('root');
    // 重置历史记录到首页
    navigationHistory.value = ['root'];
    currentHistoryIndex.value = 0;
    updateNavigationButtons();
  }

  // 导航到指定文件夹（不添加到历史记录）
  async function navigateToFolder(folderId: string) {
    if (folderId === 'root') {
      selectedFolderId.value = '';
    } else {
      selectedFolderId.value = folderId;
    }
    await loadFolderContentsFromTestData(folderId);
    updateNavigationButtons();
  }

  // 切换文件夹展开/收起
  function toggleExpand(folder: any) {
    folder.expanded = !folder.expanded;
  }

  // 全选/取消全选
  function onCheckAllChange(e: any) {
    const checked = e.target.checked;
    selectedRowKeys.value = checked ? tableData.value.map(item => item.key) : [];
    checkAll.value = checked;
    indeterminate.value = false;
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

    const total = tableData.value.length;
    const selected = selectedRowKeys.value.length;

    checkAll.value = selected === total;
    indeterminate.value = selected > 0 && selected < total;
  }

  // 显示新建文件夹弹窗
  function showNewFolderModal() {
    openNewFolderModal(true);
  }

  // 创建文件夹
  async function handleCreateFolder() {
    // 验证必填字段
    if (!newFolderForm.value.folderName.trim()) {
      console.error('文件夹名称不能为空');
      return;
    }
    if (!newFolderForm.value.editablePersonnel.length) {
      console.error('可编辑人员不能为空');
      return;
    }
    if (!newFolderForm.value.viewablePersonnel.length) {
      console.error('可查阅人员不能为空');
      return;
    }

    // 生成新的ID
    const newId = `new-${Date.now()}`;
    const parentId = selectedFolderId.value || 'root';

    // 创建新的文件夹数据
    const newFolder = {
      id: newId,
      parentId: parentId === 'root' ? null : parentId,
      name: newFolderForm.value.folderName,
      type: 'folder',
      description: newFolderForm.value.description,
      isActive: newFolderForm.value.isActive,
      securityWatermark: newFolderForm.value.securityWatermark,
      browsingSettings: newFolderForm.value.browsingSettings,
      downloadSettings: newFolderForm.value.downloadSettings,
      administrator: newFolderForm.value.administrator,
      editPermission: newFolderForm.value.editPermission,
      editablePersonnel: newFolderForm.value.editablePersonnel,
      viewPermission: newFolderForm.value.viewPermission,
      viewablePersonnel: newFolderForm.value.viewablePersonnel,
    };

    // 添加到测试数据（这里模拟添加到静态数据）
    console.log('创建新文件夹:', newFolder);

    // 关闭弹窗并重置表单
    openNewFolderModal(false);
    resetNewFolderForm();

    // 重新加载数据
    await loadTreeFromTestData();
    await loadFolderContentsFromTestData(parentId);
  }

  // 取消创建文件夹
  function handleCancelCreateFolder() {
    openNewFolderModal(false);
    resetNewFolderForm();
  }

  // 重置新建文件夹表单
  function resetNewFolderForm() {
    newFolderForm.value = {
      folderName: '',
      description: '',
      isActive: 'enable',
      securityWatermark: 'yes',
      browsingSettings: ['pc', 'mobile'],
      downloadSettings: ['pc', 'mobile'],
      administrator: [],
      editPermission: '',
      editablePersonnel: [],
      viewPermission: '',
      viewablePersonnel: [],
    };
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
            font-size: 18px;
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
            font-size: 18px;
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
          font-size: 18px;
          color: #5a6a85;
          cursor: pointer;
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
          background: #fafafa;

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
        box-shadow: 0 1px 2px rgb(0 0 0 / 3%);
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
          box-shadow: 0 2px 8px rgb(24 144 255 / 20%);
        }
      }

      .knowledge-body {
        background: #fff;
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
          box-shadow: 0 1px 2px rgb(0 0 0 / 3%);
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
            box-shadow: 0 2px 8px rgb(24 144 255 / 20%);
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
</style>
