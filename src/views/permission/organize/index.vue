<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="zhpt-content-wrapper-content">
        <BasicTable v-if="viewMode === 'table'" @register="registerTable">
          <template #tableTitle>
            <a-dropdown>
              <template #overlay>
                <a-menu @click="handleAdd">
                  <a-menu-item key="company">新建院区</a-menu-item>
                  <a-menu-item key="department">新建科室</a-menu-item>
                </a-menu>
              </template>
              <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add">{{ t('common.addText') }}<DownOutlined /></a-button>
            </a-dropdown>
            <a-button type="link" @click="handleExport"><i class="icon-zhpt icon-zhpt-btn-download button-preIcon" />{{ t('common.exportText') }}</a-button>
            <a-button type="link" @click="handleImport"><i class="icon-zhpt icon-zhpt-btn-upload button-preIcon" />{{ t('common.importText') }}</a-button>
            <div class="view-toggle" style="display: inline-flex; margin-left: 12px; align-items: center; gap: 8px">
              <Icon
                :icon="viewMode === 'table' ? 'ant-design:table-outlined' : 'ant-design:table-outlined'"
                :class="['view-icon', { active: viewMode === 'table' }]"
                style="cursor: pointer; font-size: 18px"
                @click="setViewMode('table')"
                title="表格视图" />
              <img
                :src="treeSvg"
                :class="['view-icon', 'tree-icon', { active: viewMode === 'tree' }]"
                @click="setViewMode('tree')"
                alt="树形视图"
                style="cursor: pointer; width: 18px; height: 18px"
                title="树形视图" />
            </div>
          </template>
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'fullName'"><i :class="'mr-6px ' + record.icon"></i>{{ record.fullName }}</template>
            <template v-if="column.key === 'action'">
              <TableAction :actions="getTableActions(record)" :dropDownActions="getDropDownActions(record)" />
            </template>
          </template>
        </BasicTable>
        <!-- 树状视图 -->
        <div v-if="viewMode === 'tree'" class="tree-view-container">
          <div class="tree-view-toolbar">
            <a-dropdown>
              <template #overlay>
                <a-menu @click="handleAdd">
                  <a-menu-item key="company">新建院区</a-menu-item>
                  <a-menu-item key="department">新建科室</a-menu-item>
                </a-menu>
              </template>
              <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add">{{ t('common.addText') }}<DownOutlined /></a-button>
            </a-dropdown>
            <a-button type="link" @click="handleExport"><i class="icon-zhpt icon-zhpt-btn-download button-preIcon" />{{ t('common.exportText') }}</a-button>
            <a-button type="link" @click="handleImport"><i class="icon-zhpt icon-zhpt-btn-upload button-preIcon" />{{ t('common.importText') }}</a-button>
            <div class="view-toggle" style="display: inline-flex; margin-left: 12px; align-items: center; gap: 8px">
              <Icon
                :icon="viewMode === 'table' ? 'ant-design:table-outlined' : 'ant-design:table-outlined'"
                :class="['view-icon', { active: viewMode === 'table' }]"
                style="cursor: pointer; font-size: 18px"
                @click="setViewMode('table')"
                title="表格视图" />
              <img
                :src="treeSvg"
                :class="['view-icon', 'tree-icon', { active: viewMode === 'tree' }]"
                @click="setViewMode('tree')"
                alt="树形视图"
                style="cursor: pointer; width: 18px; height: 18px"
                title="树形视图" />
            </div>
            <div class="tree-controls" style="margin-left: auto; display: flex; gap: 8px; align-items: center">
              <a-button size="small" @click="zoomOut" title="缩小">
                <Icon icon="ant-design:zoom-out-outlined" />
              </a-button>
              <span style="min-width: 60px; text-align: center">{{ Math.round(zoomLevel * 100) }}%</span>
              <a-button size="small" @click="zoomIn" title="放大">
                <Icon icon="ant-design:zoom-in-outlined" />
              </a-button>
              <a-button size="small" @click="resetZoom" title="重置">
                <Icon icon="ant-design:reload-outlined" />
              </a-button>
            </div>
          </div>
          <div class="tree-view-wrapper" ref="treeViewWrapperRef">
            <div class="tree-view-content" :style="{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left' }">
              <div class="tree-org-wrapper" :style="{ height: treeViewHeight + 'px' }">
                <Vue3TreeOrg
                  v-if="treeData"
                  :key="`tree-${treeData?.id || 'default'}`"
                  :data="treeData"
                  center
                  :default-expand-level="10"
                  :props="treeProps"
                  collapsable
                  :node-draggable="false"
                  :clone-node-drag="false"
                  @node-click="handleNodeClickNode"
                  @on-node-click="handleNodeClickOnNode" />
                <div v-else class="tree-loading">
                  <div>正在加载树状图数据...</div>
                  <div style="margin-top: 10px; font-size: 12px; color: #999">
                    [调试信息] treeData: {{ treeData === null ? 'null' : treeData === undefined ? 'undefined' : '有值' }}, cacheLength:
                    {{ treeDataCache?.length || 0 }}
                  </div>
                  <a-button type="link" size="small" style="margin-top: 10px" @click="handleRetryLoadTreeData"> 重新加载数据 </a-button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <Form @register="registerForm" @reload="reload" />
    <DepForm @register="registerDepForm" @reload="reload" />
    <Member @register="registerMember" />
    <PermissionPopup @register="registerPermission" />
    <ExportModal @register="registerExportModal" />
    <ImportModal @register="registerImportModal" @reload="reload" />
    <!-- 附件管理弹窗 -->
    <AttachManageModal ref="attachManageModalRef" @register="registerAttachManage" />
    <!-- 变更信息弹窗 -->
    <ChangeInfoModal ref="changeInfoModalRef" @register="registerChangeInfo" />
  </div>
</template>
<script lang="ts" setup>
  import { ref, nextTick } from 'vue';
  import { getOrganizeList, delOrganize, getOrganizeTreeWithUserCount } from '/@/api/permission/organize';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import type { FormProps } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useModal } from '/@/components/Modal';
  import { usePopup } from '/@/components/Popup';
  import { useOrganizeStore } from '/@/store/modules/organize';
  import Form from './Form.vue';
  import DepForm from './DepForm.vue';
  import Member from './Member.vue';
  import { DownOutlined } from '@ant-design/icons-vue';
  import PermissionPopup from '../organize/Permission.vue';
  import ImportModal from '/@/views/permission/common/components/ImportModal.vue';
  import ExportModal from '/@/views/permission/common/components/ExportModal.vue';
  import AttachManageModal from './components/AttachManageModal.vue';
  import ChangeInfoModal from './components/ChangeInfoModal.vue';
  import { Icon } from '/@/components/Icon';
  import { Vue3TreeOrg } from 'vue3-tree-org';
  import 'vue3-tree-org/lib/vue3-tree-org.css';
  import treeSvg from '/@/assets/svg/tree.svg';

  defineOptions({ name: 'permission-organize' });

  const { createMessage } = useMessage();
  const { t } = useI18n();
  const organizeStore = useOrganizeStore();
  const [registerDepForm, { openModal: openDepFormModal }] = useModal();
  const [registerMember, { openModal: openMemberModal }] = useModal();
  const [registerForm, { openPopup: openFormPopup }] = usePopup();
  const [registerPermission, { openPopup: openPermissionPopup }] = usePopup();
  const [registerImportModal, { openModal: openImportModal }] = useModal();
  const [registerExportModal, { openModal: openExportModal }] = useModal();
  const attachManageModalRef = ref();
  const [registerAttachManage] = useModal();
  const changeInfoModalRef = ref();
  const [registerChangeInfo] = useModal();

  const columns: BasicColumn[] = [
    { title: '名称', dataIndex: 'fullName' },
    { title: '编码', dataIndex: 'enCode' },
    { title: '层级', dataIndex: 'index', width: 100, align: 'center' },
    { title: '类型', dataIndex: 'type', width: 100, align: 'center', customRender: ({ record }) => (record.type === 'company' ? '院区' : '科室') },
    { title: '创建时间', dataIndex: 'creatorTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
    { title: '排序', dataIndex: 'sortCode', width: 70, align: 'center' },
  ];
  const [registerTable, { reload, getFetchParams, getDataSource }] = useTable({
    api: getOrganizeList,
    columns,
    isTreeTable: true,
    useSearchForm: true,
    pagination: false,
    formConfig: getFormConfig(),
    actionColumn: {
      width: 150,
      title: '操作',
      dataIndex: 'action',
    },
    afterFetch: data => {
      // 缓存表格数据
      setTableIndex(data);
      tableDataCache.value = Array.isArray(data) ? data : [];
      // 初始化时同时加载树形数据
      if (!treeDataCache.value || treeDataCache.value.length === 0) {
        loadTreeData().catch(error => {
          console.error('[TreeView] 初始化加载树形数据失败:', error);
          // 静默失败，不影响表格视图的使用
        });
      }
    },
  });

  // 视图模式
  const viewMode = ref<'table' | 'tree'>('table');

  // 缩放相关
  const zoomLevel = ref(1);
  const treeViewWrapperRef = ref<HTMLElement>();
  const treeViewHeight = ref(600); // 默认高度

  // 树状图数据
  const treeData = ref<any>(null);

  // 表格数据缓存（进入页面时首先加载表格，这里缓存一次，树状图直接复用）
  const tableDataCache = ref<any[]>([]);
  // 树形视图数据缓存
  const treeDataCache = ref<any[]>([]);

  // 树状图配置
  const treeProps = {
    label: 'fullName', // vue3-tree-org 使用 fullName 作为显示字段
    children: 'children',
  };

  // 设置视图模式
  async function setViewMode(mode: 'table' | 'tree') {
    viewMode.value = mode;
    if (mode === 'tree') {
      await nextTick();
      // 如果树形数据还没有加载，则加载（正常情况下初始化时已加载，这里作为兜底）
      if (!treeDataCache.value || treeDataCache.value.length === 0) {
        await loadTreeData();
      } else {
        // 数据已存在，直接更新树形图显示
        updateTreeData();
      }
    }
  }

  // 手动重试加载树状图数据
  async function handleRetryLoadTreeData() {
    treeData.value = null; // 先清空，显示加载状态
    try {
      await loadTreeData();
    } catch (error) {
      console.error('[TreeView] 重试加载失败:', error);
      createMessage.error('重新加载数据失败，请稍后重试');
    }
  }

  // 加载树形视图数据（使用新接口）
  async function loadTreeData() {
    try {
      console.log('[TreeView] 开始加载树形数据');
      treeData.value = null; // 先清空，显示加载状态
      // 获取表格视图的查询参数，用于树形视图接口
      const fetchParams = getFetchParams();
      console.log('[TreeView] 请求参数:', fetchParams);

      // 调用新接口获取树形数据（带用户数量）
      const response = await getOrganizeTreeWithUserCount(fetchParams);
      console.log('[TreeView] 接口返回原始数据:', response);

      // 处理接口返回的数据格式：可能是数组，也可能是 { data: { list: [...] } } 格式
      let data: any[] = [];
      if (Array.isArray(response)) {
        data = response;
      } else if (response && typeof response === 'object') {
        // 尝试从常见的响应格式中提取数据
        // 格式1: { data: { list: [...] } }
        if (response.data && typeof response.data === 'object') {
          if (Array.isArray(response.data.list)) {
            data = response.data.list;
          } else if (Array.isArray(response.data.data)) {
            data = response.data.data;
          } else if (Array.isArray(response.data)) {
            data = response.data;
          }
        }
        // 格式2: { data: [...] } 或 { list: [...] } 或 { result: [...] }
        else if (Array.isArray(response.data)) {
          data = response.data;
        } else if (Array.isArray(response.list)) {
          data = response.list;
        } else if (Array.isArray(response.result)) {
          data = response.result;
        }

        if (data.length === 0) {
          console.warn('[TreeView] 无法从响应中提取数组数据，响应结构:', response);
        }
      }

      console.log('[TreeView] 提取后的数据:', {
        isArray: Array.isArray(data),
        length: data?.length,
        firstItem: data?.[0],
      });

      treeDataCache.value = data;
      // 转换并更新树形图数据
      updateTreeData();
    } catch (error) {
      console.error('[TreeView] 加载树形数据失败:', error);
      createMessage.error('加载树形数据失败，请稍后重试');
      treeData.value = null;
    }
  }

  // 更新树状图数据（使用树形视图缓存数据）
  function updateTreeData() {
    try {
      console.log('[TreeView] 开始更新树形图数据');
      // 使用树形视图缓存数据
      const sourceData = treeDataCache.value && treeDataCache.value.length ? treeDataCache.value : [];
      console.log('[TreeView] 源数据:', {
        cacheLength: treeDataCache.value?.length,
        sourceLength: sourceData?.length,
        hasData: sourceData && sourceData.length > 0,
      });

      if (sourceData && sourceData.length > 0) {
        const converted = convertToTreeData(sourceData);
        console.log('[TreeView] 转换后的树形数据:', {
          hasData: !!converted,
          id: converted?.id,
          fullName: converted?.fullName,
          childrenCount: converted?.children?.length,
        });

        treeData.value = converted;
        // 预先构建映射，提高后续查询性能
        buildChildrenCountMap(converted);

        // 等待 DOM 更新后检查容器高度并更新
        nextTick(() => {
          if (treeViewWrapperRef.value) {
            const wrapperHeight = treeViewWrapperRef.value.offsetHeight;
            // 设置树状图容器高度（减去 padding）
            treeViewHeight.value = Math.max(wrapperHeight - 40, 400);
          } else {
            // 容器尚未渲染，跳过高度计算
          }

          // 使用 requestAnimationFrame 优化渲染性能
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              const zoomContainer = document.querySelector('.zoom-container');
              if (zoomContainer) {
                const zoomHeight = (zoomContainer as HTMLElement).offsetHeight;

                // 如果高度仍然为0，尝试强制设置
                if (zoomHeight === 0 && treeViewWrapperRef.value) {
                  const orgWrapper = document.querySelector('.tree-org-wrapper');
                  if (orgWrapper) {
                    (orgWrapper as HTMLElement).style.height = treeViewHeight.value + 'px';
                  }
                }

                // 自定义节点样式
                customizeTreeNodes();
                // 设置 DOM 变化监听，当节点展开/收缩时重新应用样式
                setupTreeObserver();
              }
            });
          });
        });
      } else {
        console.warn('[TreeView] 源数据为空，无法更新树形图');
        treeData.value = null;
      }
    } catch (error) {
      console.error('[TreeView] 更新树形图数据失败:', error);
      treeData.value = null;
    }
  }

  // 转换表格数据为树状图格式
  function convertToTreeData(data: any[]): any {
    console.log('[TreeView] convertToTreeData 开始, 输入数据:', {
      isArray: Array.isArray(data),
      length: data?.length,
      firstItem: data?.[0],
    });

    if (!data || data.length === 0) {
      console.warn('[TreeView] convertToTreeData: 数据为空，返回 null');
      return null;
    }

    // 递归转换函数，计算节点及其所有子节点的人数总和
    const convertNode = (node: any, level: number = 0): any => {
      // 使用接口返回的 userCount，如果没有则使用 0
      const nodePeople = node.userCount !== undefined ? node.userCount : node.people || 0;

      // 通过 organizeIdTree 计算层级（如果存在）
      let calculatedLevel = level;
      if (node.organizeIdTree) {
        const idTree = node.organizeIdTree.split(',').filter((id: string) => id && id.trim());
        // 层级 = idTree 长度 - 1（因为第一个是根节点）
        calculatedLevel = Math.max(0, idTree.length - 1);
      }

      // 保存原始名称（不含人数）
      let originalFullName = node.fullName || node.name || '未命名';
      // 如果包含 "\" 符号，只取最后一个 "\" 后的字符
      if (originalFullName.includes('\\')) {
        const parts = originalFullName.split('\\');
        originalFullName = parts[parts.length - 1];
      }

      let result: any = {
        id: node.id || String(Math.random()),
        fullName: originalFullName,
        people: nodePeople,
        level: calculatedLevel, // 使用计算出的层级
        originalId: node.id, // 保存原始 ID，用于匹配
        originalFullName: originalFullName, // 保存原始名称，用于查看成员等功能
      };

      // 递归处理子节点
      if (node.children && node.children.length > 0) {
        result.children = node.children.map((child: any) => convertNode(child, calculatedLevel + 1));
      }

      // 使用接口返回的 userCount 作为节点总人数（接口返回的 userCount 已经包含子节点人数）
      // 设置 fullName，包含名称和人数（格式：名称 (人数人)）
      result.fullName = `${originalFullName} (${nodePeople}人)`;

      return result;
    };

    // 如果有多根节点，创建一个虚拟根节点
    if (data.length > 1) {
      console.log('[TreeView] convertToTreeData: 多根节点，创建虚拟根节点');
      const children = data.map(node => convertNode(node, 1)); // 子节点从第1级开始
      const rootPeople = children.reduce((sum, child) => sum + (child.people || 0), 0);
      const result = {
        id: 'root',
        fullName: `组织架构 (${rootPeople}人)`,
        people: rootPeople,
        level: 0, // 根节点为第0级
        children: children,
      };
      console.log('[TreeView] convertToTreeData: 虚拟根节点创建完成:', {
        id: result.id,
        fullName: result.fullName,
        childrenCount: result.children?.length,
      });
      return result;
    } else {
      console.log('[TreeView] convertToTreeData: 单根节点，直接转换');
      const result = convertNode(data[0], 0); // 根节点从第0级开始
      console.log('[TreeView] convertToTreeData: 单根节点转换完成:', {
        id: result.id,
        fullName: result.fullName,
        childrenCount: result.children?.length,
      });
      return result;
    }
  }

  // 缩放控制
  function zoomIn() {
    if (zoomLevel.value < 2) {
      zoomLevel.value = Math.min(zoomLevel.value + 0.1, 2);
    }
  }

  function zoomOut() {
    if (zoomLevel.value > 0.3) {
      zoomLevel.value = Math.max(zoomLevel.value - 0.1, 0.3);
    }
  }

  function resetZoom() {
    zoomLevel.value = 1;
  }

  // 处理节点点击事件（兼容不同事件名，专门用于调试）
  // vue3-tree-org 在某些版本中 @on-node-click 的第一个参数是 PointerEvent，真正的节点数据在后续参数中
  function handleNodeClickNode(node: any, ...rest: any[]) {
    console.log('[TreeMember Debug] @node-click 事件触发:', { firstArg: node, extraArgs: rest });
    // 优先认为第一个参数就是节点数据
    const candidate = node && typeof node === 'object' && ('id' in node || 'originalId' in node || 'fullName' in node) ? node : rest[0];
    handleTreeNodeClickCore(candidate);
  }

  function handleNodeClickOnNode(first: any, ...rest: any[]) {
    console.log('[TreeMember Debug] @on-node-click 事件触发:', { firstArg: first, extraArgs: rest });
    // 根据你提供的日志：
    // - first 是 PointerEvent（click 事件）
    // - rest[0] 是我们在 convertToTreeData 构造的节点（包含 id / originalId / originalFullName）
    // - rest[1] 是内部的 node 包装对象
    const nodeFromExtra = rest[0] && typeof rest[0] === 'object' ? rest[0] : rest[1];
    handleTreeNodeClickCore(nodeFromExtra);
  }

  // 公共处理逻辑：根据节点信息打开成员弹窗
  function handleTreeNodeClickCore(node: any) {
    if (!node) {
      console.warn('[TreeMember Debug] 节点数据为空，无法处理点击');
      return;
    }

    // 如果是虚拟根节点（id 为 'root'），不执行操作
    if (node.id === 'root') {
      console.log('[TreeMember Debug] 点击的是虚拟根节点，跳过查看成员');
      return;
    }

    // 获取原始 ID 和名称
    const nodeId = node.originalId || node.id;
    const nodeFullName = node.originalFullName || (typeof node.fullName === 'string' ? node.fullName.replace(/\s*\(\d+人\)$/, '') : '');

    console.log('[TreeMember Debug] 解析后的节点信息:', {
      nodeId,
      nodeFullName,
      originalId: node.originalId,
      originalFullName: node.originalFullName,
    });

    // 如果有有效的 ID，打开查看成员弹窗
    if (nodeId && nodeId !== 'root') {
      console.log('[TreeMember Debug] 调用 viewMember 打开成员弹窗:', { nodeId, nodeFullName });
      viewMember(nodeId, nodeFullName || '未命名');
    } else {
      console.warn('[TreeMember Debug] 节点 ID 无效，无法打开成员弹窗');
      createMessage.warning('无法获取节点信息');
    }
  }

  // 获取节点层级颜色
  function getLevelColor(level: number): string {
    const colors = ['#165DFF', '#36CFC9', '#52C41A', '#F8AC14'];
    return colors[level] || colors[colors.length - 1];
  }

  // 自定义树节点样式
  function customizeTreeNodes() {
    // 使用正确的类名查找节点
    const nodeElements = document.querySelectorAll('.tree-org-node');

    if (nodeElements.length === 0) {
      return;
    }

    // 预先构建节点名称到层级的映射，避免重复遍历 treeData
    const nodeLevelMap = new Map<string, number>();
    if (treeData.value) {
      const buildNodeMap = (node: any, level: number = 0) => {
        const nodeFullName = node.fullName?.replace(/\s*\(\d+人\)$/, '') || '';
        if (nodeFullName) {
          nodeLevelMap.set(nodeFullName, level);
        }
        if (node.children && Array.isArray(node.children)) {
          node.children.forEach((child: any) => {
            buildNodeMap(child, level + 1);
          });
        }
      };
      buildNodeMap(treeData.value);
    }

    // 批量处理节点，减少重排
    const updates: Array<{ node: HTMLElement; name: string; levelColor: string; people: string; level?: number }> = [];

    nodeElements.forEach(nodeEl => {
      const node = nodeEl as HTMLElement;

      // 查找文本元素
      const textEl = node.querySelector('.tree-org-node__text') as HTMLElement;
      if (!textEl) {
        return;
      }

      // 获取原始文本
      const originalText = textEl.textContent || textEl.innerText || '';

      // 解析文本，提取名称和人数（格式：名称 (人数人)）
      const match = originalText.match(/^(.+?)\s*\((\d+)人\)$/);
      let name: string | undefined;
      let people: string | undefined;

      if (match) {
        name = match[1];
        people = match[2];

        // 从映射中获取层级，避免重复遍历
        const level = nodeLevelMap.get(name) ?? getNodeLevel(node, name);
        const levelColor = getLevelColor(level);

        // 缓存更新信息，稍后批量处理
        updates.push({ node, name, level, levelColor, people });
      } else {
        // 如果解析失败，尝试从已创建的元素中获取名称
        const nameEl = textEl.querySelector('.node-name-text');
        if (nameEl) {
          name = nameEl.textContent || undefined;
        } else {
          name = originalText.replace(/\s*\(\d+人\)$/, '').trim() || undefined;
        }
        if (name) {
          const level = nodeLevelMap.get(name) ?? getNodeLevel(node, name);
          const levelColor = getLevelColor(level);
          updates.push({ node, name, level, levelColor, people: '' });
        }
      }
    });

    // 批量应用样式更新
    updates.forEach(({ node, name, levelColor, people }) => {
      const textEl = node.querySelector('.tree-org-node__text') as HTMLElement;
      if (!textEl) return;

      if (people) {
        // 清空原内容
        textEl.innerHTML = '';

        // 创建名称元素
        const nameEl = document.createElement('div');
        nameEl.className = 'node-name-text';
        nameEl.textContent = name;
        nameEl.style.cssText = 'font-size: 14px; font-weight: 600; color: #333; line-height: 1.4; margin-bottom: 6px; text-align: center;';

        // 创建人数元素
        const peopleEl = document.createElement('div');
        peopleEl.className = 'node-people-text';
        peopleEl.textContent = `${people}人`;
        peopleEl.style.cssText = 'font-size: 12px; padding: 4px 12px; border-radius: 12px; display: inline-block;';
        peopleEl.style.background = levelColor;
        peopleEl.style.color = '#fff';

        // 添加到文本元素
        textEl.appendChild(nameEl);
        textEl.appendChild(peopleEl);
      }

      // 设置节点容器样式（缓存查询结果）
      const contentEl = node.querySelector('.tree-org-node__content') as HTMLElement;
      const innerEl = node.querySelector('.tree-org-node__inner') as HTMLElement;

      if (contentEl) {
        // 批量设置样式，减少重排
        contentEl.style.cssText += `border-color: ${levelColor} !important; border-width: 2px !important; border-style: solid !important; border-radius: 8px !important; background: #fff !important; box-shadow: 0 2px 8px rgb(0 0 0 / 8%) !important;`;
      }

      if (innerEl) {
        innerEl.style.cssText += 'display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px 20px; min-width: 140px;';
      }

      // 自定义展开/折叠按钮
      customizeExpandButton(node, name);
    });

    // 设置连接线颜色
    customizeTreeLines();
  }

  // 预先构建节点名称到子节点数量的映射
  const nodeChildrenCountMap = new Map<string, number>();
  function buildChildrenCountMap(node: any) {
    if (!node) return;
    const nodeFullName = node.fullName?.replace(/\s*\(\d+人\)$/, '') || '';
    if (nodeFullName && node.children && Array.isArray(node.children)) {
      nodeChildrenCountMap.set(nodeFullName, node.children.length);
      node.children.forEach((child: any) => {
        buildChildrenCountMap(child);
      });
    }
  }

  // 自定义展开/折叠按钮
  function customizeExpandButton(nodeEl: HTMLElement, nodeName?: string) {
    // 查找展开/折叠按钮（缓存查询结果）
    const buttonEl = nodeEl.querySelector('.tree-org-node__expand-btn') as HTMLElement;
    if (!buttonEl) {
      return;
    }

    // 从映射中获取子节点数量，避免重复遍历
    const childrenCount = nodeName ? nodeChildrenCountMap.get(nodeName) || 0 : 0;
    if (childrenCount === 0) {
      return; // 没有子节点，不需要显示按钮
    }

    // 检查节点是否展开 - 通过类名判断（vue3-tree-org 使用 collapsed 类名表示折叠）
    const isCollapsed = nodeEl.classList.contains('collapsed');
    const isExpanded = !isCollapsed;

    // 如果已折叠，显示子节点数量
    if (!isExpanded && childrenCount > 0) {
      // 隐藏所有子元素（包括图标）
      const allChildren = buttonEl.querySelectorAll('*');
      allChildren.forEach((child: Element) => {
        (child as HTMLElement).style.setProperty('display', 'none', 'important');
        (child as HTMLElement).style.setProperty('visibility', 'hidden', 'important');
        (child as HTMLElement).style.setProperty('opacity', '0', 'important');
      });

      // 添加全局样式来隐藏伪元素（只添加一次）
      if (!document.getElementById('hide-expand-icon-global')) {
        const style = document.createElement('style');
        style.id = 'hide-expand-icon-global';
        style.textContent = `
          .tree-org-node__expand-btn[data-custom-expand="true"]::before,
          .tree-org-node__expand-btn[data-custom-expand="true"]::after {
            display: none !important;
            content: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
          }
          .tree-org-node__expand-btn[data-custom-expand="true"] * {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
          }
        `;
        document.head.appendChild(style);
      }

      // 设置按钮样式为显示数字
      buttonEl.style.setProperty('display', 'flex', 'important');
      buttonEl.style.setProperty('width', '24px', 'important');
      buttonEl.style.setProperty('height', '24px', 'important');
      buttonEl.style.setProperty('min-width', '24px', 'important');
      buttonEl.style.setProperty('min-height', '24px', 'important');
      buttonEl.style.setProperty('border-radius', '50%', 'important');
      buttonEl.style.setProperty('background', '#fff', 'important');
      buttonEl.style.setProperty('border', '1px solid #d9d9d9', 'important');
      buttonEl.style.setProperty('color', '#333', 'important');
      buttonEl.style.setProperty('font-size', '12px', 'important');
      buttonEl.style.setProperty('font-weight', '600', 'important');
      buttonEl.style.setProperty('line-height', '1', 'important');
      buttonEl.style.setProperty('justify-content', 'center', 'important');
      buttonEl.style.setProperty('align-items', 'center', 'important');
      buttonEl.style.setProperty('cursor', 'pointer', 'important');
      buttonEl.style.setProperty('box-shadow', '0 2px 4px rgba(0,0,0,0.1)', 'important');
      buttonEl.style.setProperty('position', 'relative', 'important');
      buttonEl.style.setProperty('padding', '0', 'important');
      buttonEl.style.setProperty('margin', '0', 'important');
      buttonEl.style.setProperty('text-align', 'center', 'important');
      buttonEl.style.setProperty('overflow', 'hidden', 'important');

      // 清空所有内容，然后设置数字（使用 textContent 确保完全替换）
      buttonEl.innerHTML = '';
      buttonEl.textContent = String(childrenCount);
      buttonEl.setAttribute('data-custom-expand', 'true');
      buttonEl.setAttribute('data-children-count', String(childrenCount));
    } else if (isExpanded) {
      // 如果已展开，恢复原始图标（如果有自定义标记，则清除）
      if (buttonEl.getAttribute('data-custom-expand') === 'true') {
        // 清除自定义内容和属性
        buttonEl.innerHTML = '';
        buttonEl.textContent = '';
        buttonEl.removeAttribute('data-custom-expand');
        buttonEl.removeAttribute('data-children-count');

        // 清除所有自定义样式，让 vue3-tree-org 恢复原始样式
        const styleProperties = [
          'display',
          'width',
          'height',
          'min-width',
          'min-height',
          'border-radius',
          'background',
          'border',
          'color',
          'font-size',
          'font-weight',
          'line-height',
          'justify-content',
          'align-items',
          'cursor',
          'box-shadow',
          'position',
          'padding',
          'margin',
          'text-align',
          'overflow',
        ];
        styleProperties.forEach(prop => {
          buttonEl.style.removeProperty(prop);
        });

        // 恢复所有子元素的显示
        const allChildren = buttonEl.querySelectorAll('*');
        allChildren.forEach((child: Element) => {
          (child as HTMLElement).style.removeProperty('display');
          (child as HTMLElement).style.removeProperty('visibility');
          (child as HTMLElement).style.removeProperty('opacity');
        });
      }
    }
  }

  // 获取节点层级 - 通过匹配 treeData 中的数据来获取层级
  function getNodeLevel(nodeEl: HTMLElement, nodeName?: string): number {
    // 检查是否是根节点
    const contentEl = nodeEl.querySelector('.tree-org-node__content') as HTMLElement;
    if (contentEl && contentEl.classList.contains('is-root')) {
      return 0;
    }

    // 如果没有传入节点名称，尝试从 DOM 获取
    if (!nodeName) {
      const textEl = nodeEl.querySelector('.tree-org-node__text') as HTMLElement;
      if (textEl) {
        const originalText = textEl.textContent || textEl.innerText || '';
        const match = originalText.match(/^(.+?)\s*\((\d+)人\)$/);
        if (match) {
          nodeName = match[1];
        }
      }
    }

    if (!nodeName) {
      return 0;
    }

    // 在 treeData 中查找匹配的节点
    const findNodeInTree = (node: any, name: string): any => {
      // 提取原始名称（去掉人数）
      const nodeFullName = node.fullName?.replace(/\s*\(\d+人\)$/, '') || '';
      if (nodeFullName === name) {
        return node;
      }
      if (node.children && node.children.length > 0) {
        for (const child of node.children) {
          const found = findNodeInTree(child, name);
          if (found) return found;
        }
      }
      return null;
    };

    if (treeData.value) {
      const matchedNode = findNodeInTree(treeData.value, nodeName);
      if (matchedNode && matchedNode.level !== undefined) {
        return matchedNode.level;
      }
    }

    // 如果找不到，返回默认层级 0
    return 0;
  }

  // 设置 DOM 变化监听
  function setupTreeObserver() {
    const zoomContainer = document.querySelector('.zoom-container') as HTMLElement;
    if (!zoomContainer) return;

    // 移除旧的观察器
    if ((window as any).treeObserver) {
      (window as any).treeObserver.disconnect();
    }

    // 移除旧的事件监听器（如果存在）
    if ((window as any).treeClickHandler) {
      (zoomContainer as HTMLElement).removeEventListener('click', (window as any).treeClickHandler);
    }

    // 创建新的观察器
    const observer = new MutationObserver(mutations => {
      let shouldUpdate = false;

      mutations.forEach(mutation => {
        // 检查是否有节点被添加或属性变化（展开/收缩）
        if (mutation.type === 'childList') {
          // 检查是否有节点被添加或移除（展开/收缩时会有节点显示/隐藏）
          if (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0) {
            const addedNode = Array.from(mutation.addedNodes).find(
              (node: any) => node.nodeType === 1 && (node.classList?.contains('tree-org-node') || node.classList?.contains('tree-org-children')),
            );
            const removedNode = Array.from(mutation.removedNodes).find(
              (node: any) => node.nodeType === 1 && (node.classList?.contains('tree-org-node') || node.classList?.contains('tree-org-children')),
            );
            if (addedNode || removedNode) {
              shouldUpdate = true;
            }
          }
        }
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
          // 检查是否是展开/收缩操作
          const target = mutation.target as HTMLElement;
          if (target.classList.contains('tree-org-node') || target.classList.contains('tree-org-children')) {
            shouldUpdate = true;
          }
        }
      });

      if (shouldUpdate) {
        // 延迟执行，确保 DOM 更新完成
        setTimeout(() => {
          customizeTreeNodes();
        }, 150);
      }
    });

    // 开始观察
    observer.observe(zoomContainer, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });

    // 保存观察器引用
    (window as any).treeObserver = observer;

    // 使用事件委托监听点击事件（展开/收缩按钮）
    const clickHandler = (e: Event) => {
      const target = e.target as HTMLElement;
      const expandBtn =
        target.closest('.tree-org-node__expand-btn') ||
        target.closest('.tree-org-node__expand') ||
        target.closest('.tree-org-node__collapse') ||
        target.closest('[class*="expand"]');
      if (expandBtn) {
        // 延迟执行，确保 DOM 更新完成后再重新应用样式
        setTimeout(() => {
          customizeTreeNodes();
        }, 250);
      }
    };

    (zoomContainer as HTMLElement).addEventListener('click', clickHandler);
    // 保存事件处理器引用，以便后续移除
    (window as any).treeClickHandler = clickHandler;
  }

  // 自定义连接线颜色
  function customizeTreeLines() {
    // 通过 CSS 变量或直接设置样式
    const style = document.createElement('style');
    style.id = 'tree-custom-styles';

    // 移除旧样式
    const oldStyle = document.getElementById('tree-custom-styles');
    if (oldStyle) oldStyle.remove();

    // 添加新样式 - 使用正确的类名，并加深连接线颜色和粗细
    style.textContent = `
      /* 根节点到第一级的连接线 */
      .tree-org .tree-org-node > .tree-org-children::before {
        border-color: #165DFF !important;
        border-top-width: 2px !important;
      }

      /* 第一级到第二级的连接线 */
      .tree-org .tree-org-node > .tree-org-children > .tree-org-node > .tree-org-children::before {
        border-color: #36CFC9 !important;
        border-top-width: 2px !important;
      }

      /* 第二级到第三级的连接线 */
      .tree-org .tree-org-node > .tree-org-children > .tree-org-node > .tree-org-children > .tree-org-node > .tree-org-children::before {
        border-color: #52C41A !important;
        border-top-width: 2px !important;
      }

      /* 第三级到第四级及之后的连接线 */
      .tree-org .tree-org-node
        > .tree-org-children
        > .tree-org-node
        > .tree-org-children
        > .tree-org-node
        > .tree-org-children
        > .tree-org-node
        > .tree-org-children::before {
        border-color: #F8AC14 !important;
        border-top-width: 2px !important;
      }
    `;
    document.head.appendChild(style);
  }

  // 树形列表index层级
  function setTableIndex(arr, index = 0) {
    arr.forEach(item => {
      item.index = 1;
      if (index) item.index = index + 1;
      if (item.children) setTableIndex(item.children, item.index);
    });
  }
  function getFormConfig(): Partial<FormProps> {
    return {
      schemas: [
        {
          field: 'keyword',
          label: t('common.keyword'),
          component: 'Input',
          componentProps: {
            placeholder: t('common.enterKeyword'),
            submitOnPressEnter: true,
          },
        },
        {
          field: 'type',
          label: '类型',
          component: 'Select',
          componentProps: {
            placeholder: '请选择',
            options: [
              { fullName: '院区', id: 'company' },
              { fullName: '科室', id: 'department' },
            ],
          },
        },
      ],
    };
  }
  function getTableActions(record): ActionItem[] {
    return [
      {
        label: t('common.editText'),
        onClick: addOrUpdateHandle.bind(null, record.id, record.type, record.parentId),
      },
      // {
      //   label: t('common.delText'),
      //   color: 'error',
      //   modelConfirm: {
      //     onOk: handleDelete.bind(null, record.id),
      //   },
      // },
    ];
  }
  function getDropDownActions(record): ActionItem[] {
    return [
      {
        label: '查看成员',
        onClick: viewMember.bind(null, record.id, record.fullName),
      },
      {
        label: '查看权限',
        onClick: handlePermission.bind(null, record.id, record.fullName, record.type),
      },
      {
        label: '附件管理',
        onClick: handleAttachManage.bind(null, record.id, record.fullName),
      },
      {
        label: '变更信息',
        onClick: handleChangeInfo.bind(null, record.id),
      },
    ];
  }
  function handlePermission(id, fullName, objectType) {
    openPermissionPopup(true, { id, fullName, objectType });
  }
  function handleAttachManage(id, fullName) {
    attachManageModalRef.value?.open(id, fullName);
  }
  function handleChangeInfo(id) {
    changeInfoModalRef.value?.open(id);
  }
  function handleAdd({ key }) {
    addOrUpdateHandle('', key);
  }
  function addOrUpdateHandle(id = '', type, parentId = '') {
    const openMethod = type === 'company' ? openFormPopup : openDepFormModal;
    openMethod(true, { id, parentId });
  }
  function handleDelete(id) {
    delOrganize(id).then(res => {
      createMessage.success(res.msg);
      organizeStore.resetState();
      reload();
    });
  }
  function viewMember(id, fullName) {
    console.log('[TreeMember Debug] viewMember 被调用:', { id, fullName });
    openMemberModal(true, { id, fullName });
  }
  function handleImport() {
    openImportModal(true, { type: 'company' });
  }
  function handleExport() {
    const listQuery = {
      ...getFetchParams(),
      keyword: getFetchParams().keyword || '',
    };
    openExportModal(true, { listQuery, type: 'company' });
  }
</script>
<style lang="less" scoped>
  .view-toggle {
    .view-icon {
      transition: all 0.3s;
      opacity: 0.6;

      &:hover {
        opacity: 1;
      }

      &.active {
        opacity: 1;
      }
    }
  }

  .tree-view-container {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    overflow: hidden;
    background: #fff;
  }

  .tree-view-toolbar {
    display: flex;
    align-items: center;
    padding: 16px;
    border-bottom: 1px solid #f0f0f0;
    background: #fff;
    flex-shrink: 0;
  }

  .tree-view-wrapper {
    flex: 1;
    overflow: auto;
    position: relative;
    background: #f5f5f5;
    padding: 20px;
    min-height: 0;
    height: 0; // 配合 flex: 1 使用，确保正确计算高度
  }

  .tree-view-content {
    width: 100%;
    min-height: 100%;
    transition: transform 0.3s ease;
    position: relative;
  }

  .tree-org-wrapper {
    width: 100%;
    min-height: 400px;
    height: 600px;
    position: relative;
    overflow: visible;
  }

  .tree-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    min-height: 400px;
    color: #666;
  }

  :deep(.vue3-tree-org) {
    width: 100%;
    height: 100%;
    min-height: 400px;
    display: block;
    position: relative;

    .zoom-container {
      width: 100% !important;
      min-height: 400px !important;
      height: 100% !important;
      padding-top: 5px;
      position: relative;
      overflow: visible;

      &.is-center {
        width: 100% !important;
        min-height: 400px !important;
        height: 100% !important;
        position: relative;
        overflow: visible;
      }
    }

    // 连接线样式在 customizeTreeLines 函数中动态设置

    // 节点样式 - 确保边框颜色正确应用
    .tree-org-node__content {
      border: 2px solid #d9d9d9 !important;
      border-radius: 8px !important;
      background: #fff !important;
      box-shadow: 0 2px 8px rgb(0 0 0 / 8%) !important;
    }

    // 自定义展开按钮样式
    .tree-org-node__expand-btn[data-custom-expand='true'] {
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      text-align: center !important;
      position: relative !important;
      overflow: visible !important;

      &::before,
      &::after {
        display: none !important;
        content: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
      }

      * {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
      }
    }

    // 节点边框颜色和连接线颜色通过 JavaScript 动态设置
  }
</style>
