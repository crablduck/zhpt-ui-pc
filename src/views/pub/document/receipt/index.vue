<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <div class="table-header-wrapper">
            <!-- 操作按钮 -->
            <div class="action-buttons">
              <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd()">收文登记</a-button>
              <a-button type="primary" ghost preIcon="icon-zhpt icon-zhpt-archive" @click="handleArchive" :disabled="!hasSelected">归档</a-button>
            </div>
            
            <!-- Tab栏导航 -->
            <div class="tab-navigation">
              <a-tabs v-model:activeKey="activeTab" @change="handleTabChange" class="receipt-tabs" size="small">
                <a-tab-pane key="published" tab="收文管理" />
                <a-tab-pane key="pending" tab="待办列表" />
                <a-tab-pane key="completed" tab="已办列表" />
                <a-tab-pane key="myDrafts" tab="我的发起" />
              </a-tabs>
            </div>
          </div>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>
    <Form @register="registerForm" @reload="reload" />
    <View @register="registerView" />
    <FlowInfo @register="registerFlowInfo" />
    <RegistrationMethodModal @register="registerMethodModal" @select="handleMethodSelect" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem, FormSchema } from '/@/components/Table';
  import { usePopup } from '/@/components/Popup';
  import { useModal } from '/@/components/Modal';
  import { useUserStore } from '/@/store/modules/user';
  import { getReceiptListApi, deleteReceiptApi, archiveReceiptApi } from '../../../../api/pub/document/receipt';
  import Form from './Form.vue';
  import View from './View.vue';
  import FlowInfo from './FlowInfo.vue';
  import RegistrationMethodModal from './RegistrationMethodModal.vue';

  defineOptions({ name: 'ReceiptManagement' });

  const userStore = useUserStore();
  
  const [registerForm, { openPopup: openFormPopup }] = usePopup();
  const [registerView, { openPopup: openViewPopup }] = usePopup();
  const [registerFlowInfo, { openPopup: openFlowInfoPopup }] = usePopup();
  const [registerMethodModal, { openModal: openMethodModal }] = useModal();

  const selectedRowKeys = ref<string[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);
  
  // 当前激活的tab
  const activeTab = ref<string>('published');

  // 动态计算表格列配置
  const columns = computed((): BasicColumn[] => {
    // 根据当前tab返回不同的列配置
    switch (activeTab.value) {
      case 'pending':
        // 待办列表的列配置
        return [
          { title: '当前节点', dataIndex: 'currentNode', width: 100 },
          { title: '当前办理人', dataIndex: 'currentHandler', width: 100 },
          { 
            title: '缓急程度', 
            dataIndex: 'urgency', 
            width: 90,
            customRender: ({ text }) => {
              const urgencyMap = {
                'urgent': '特急',
                'important': '加急', 
                'normal': '平急',
                'general': '一般'
              };
              return urgencyMap[text] || text;
            }
          },
          { title: '公文标题', dataIndex: 'title', ellipsis: true, width: 200 },
          { 
            title: '起草时间', 
            dataIndex: 'draftTime', 
            width: 160,
            customRender: ({ text }) => {
              if (!text) return '-';
              return text;
            }
          },
          { title: '文件字号', dataIndex: 'docUnit', width: 140 },
          { title: '来文单位', dataIndex: 'senderUnit', width: 150 },
          { title: '上一节点', dataIndex: 'previousNode', width: 100 },
          { title: '上一办理人', dataIndex: 'previousHandler', width: 100 },
        ];
      
      case 'completed':
        // 已办列表的列配置
        return [
          { title: '当前节点', dataIndex: 'currentNode', width: 100 },
          { title: '当前办理人', dataIndex: 'currentHandler', width: 100 },
          { 
            title: '缓急程度', 
            dataIndex: 'urgency', 
            width: 90,
            customRender: ({ text }) => {
              const urgencyMap = {
                'urgent': '特急',
                'important': '加急', 
                'normal': '平急',
                'general': '一般'
              };
              return urgencyMap[text] || text;
            }
          },
          { title: '公文标题', dataIndex: 'title', ellipsis: true, width: 200 },
          { 
            title: '起草时间', 
            dataIndex: 'draftTime', 
            width: 160,
            customRender: ({ text }) => {
              if (!text) return '-';
              return text;
            }
          },
          { title: '文件字号', dataIndex: 'docUnit', width: 140 },
          { title: '来文单位', dataIndex: 'senderUnit', width: 150 },
          { 
            title: '流程状态', 
            dataIndex: 'flowStatus', 
            width: 90,
            customRender: ({ text }) => {
              const flowStatusMap = {
                'pending': '等待审核',
                'processing': '审核中',
                'completed': '审核通过',
                'returned': '审核退回'
              };
              return flowStatusMap[text] || text;
            }
          },
          { 
            title: '任务状态', 
            dataIndex: 'taskStatus', 
            width: 90,
            customRender: ({ text }) => text || '-'
          },
          { 
            title: '办理时间', 
            dataIndex: 'handleTime', 
            width: 160,
            customRender: ({ text }) => {
              if (!text) return '-';
              return text;
            }
          },
        ];
      
      case 'myDrafts':
        // 我的发起列表的列配置
        return [
          { 
            title: '缓急程度', 
            dataIndex: 'urgency', 
            width: 90,
            customRender: ({ text }) => {
              const urgencyMap = {
                'urgent': '特急',
                'important': '加急', 
                'normal': '平急',
                'general': '一般'
              };
              return urgencyMap[text] || text;
            }
          },
          { title: '公文标题', dataIndex: 'title', ellipsis: true, width: 200 },
          { 
            title: '起草时间', 
            dataIndex: 'draftTime', 
            width: 160,
            customRender: ({ text }) => {
              if (!text) return '-';
              return text;
            }
          },
          { title: '文件字号', dataIndex: 'docUnit', width: 140 },
          { title: '当前节点', dataIndex: 'currentNode', width: 100 },
          { title: '当前办理人', dataIndex: 'currentHandler', width: 100 },
          { 
            title: '流程状态', 
            dataIndex: 'flowStatus', 
            width: 100,
            customRender: ({ text }) => {
              const flowStatusMap = {
                'pending': '等待审核',
                'processing': '审核中',
                'completed': '审核通过',
                'returned': '审核退回'
              };
              return flowStatusMap[text] || text;
            }
          },
        ];
      
      default:
        // 收文管理（默认）的列配置
        return [
          { title: '收文编号', dataIndex: 'docNo', width: 100 },
          { title: '公文标题', dataIndex: 'title', ellipsis: true, width: 220 },
          { 
            title: '起草时间', 
            dataIndex: 'draftTime', 
            width: 160,
            customRender: ({ text }) => {
              if (!text) return '-';
              return text;
            }
          },
          { title: '来文单位', dataIndex: 'senderUnit', width: 150 },
          { title: '文件字号', dataIndex: 'docUnit', width: 140 },
          { 
            title: '缓急程度', 
            dataIndex: 'urgency', 
            width: 90,
            customRender: ({ text }) => {
              const urgencyMap = {
                'urgent': '特急',
                'important': '加急', 
                'normal': '平急',
                'general': '一般'
              };
              return urgencyMap[text] || text;
            }
          },
          { 
            title: '公文状态', 
            dataIndex: 'taskStatus', 
            width: 90,
            customRender: ({ text }) => text || '-'
          },
          { 
            title: '流程状态', 
            dataIndex: 'flowStatus', 
            width: 90,
            customRender: ({ text }) => {
              const flowStatusMap = {
                'pending': '待办',
                'processing': '在办',
                'completed': '已办结',
                'returned': '已退回'
              };
              return flowStatusMap[text] || text;
            }
          },
          { title: '流程节点', dataIndex: 'currentNode', width: 100 },
          { 
            title: '是否归档', 
            dataIndex: 'archived', 
            width: 90,
            customRender: ({ text }) => text ? '已归档' : '未归档'
          },
        ];
    }
  });

  const searchFormSchema: FormSchema[] = [
    { field: 'docNo', label: '收文编号', component: 'Input', colProps: { span: 6 } },
    { field: 'title', label: '公文标题', component: 'Input', colProps: { span: 6 } },
    { field: 'draftTime', label: '起草时间', component: 'DateRange', colProps: { span: 6 } },
    { field: 'senderUnit', label: '来文单位', component: 'Input', colProps: { span: 6 } },
    { field: 'docUnit', label: '文件字号', component: 'Input', colProps: { span: 6 } },
    { 
      field: 'urgency', 
      label: '缓急程度', 
      component: 'Select', 
      colProps: { span: 6 },
      componentProps: {
        options: [
          { label: '特急', value: 'urgent' },
          { label: '加急', value: 'important' },
          { label: '平急', value: 'normal' },
          { label: '一般', value: 'general' },
        ],
        placeholder: '请选择缓急程度'
      }
    },
    { 
      field: 'flowStatus', 
      label: '流程状态', 
      component: 'Select', 
      colProps: { span: 6 },
      componentProps: {
        options: [
          { label: '待办', value: 'pending' },
          { label: '在办', value: 'processing' },
          { label: '已办结', value: 'completed' },
          { label: '已退回', value: 'returned' },
        ],
        placeholder: '请选择流程状态'
      }
    },
    { 
      field: 'archived', 
      label: '是否归档', 
      component: 'Select', 
      colProps: { span: 6 },
      componentProps: {
        options: [
          { label: '已归档', value: true },
          { label: '未归档', value: false },
        ],
        placeholder: '请选择归档状态'
      }
    },
  ];

  const [registerTable, { reload, setSelectedRowKeys }] = useTable({
    api: getReceiptListApi,
    columns,
    useSearchForm: true,
    formConfig: {
      schemas: searchFormSchema,
      labelWidth: 80,
    },
    rowSelection: {
      type: 'checkbox',
      onChange: (keys: string[]) => {
        selectedRowKeys.value = keys;
      },
    },
    actionColumn: {
      width: 220,
      title: '操作',
      dataIndex: 'action',
    },
  });

  function getTableActions(record): ActionItem[] {
    const actions: ActionItem[] = [];
    
    // 根据不同的tab显示不同的操作按钮
    switch (activeTab.value) {
      case 'pending':
        // 待办列表的操作按钮
        actions.push(
          {
            label: '查看',
            onClick: () => handleView(record),
          },
          {
            label: '编辑',
            onClick: () => handleEdit(record),
          },
          {
            label: '流程信息',
            onClick: () => handleFlowInfo(record),
          }
        );
        break;
        
      case 'completed':
        // 已办列表的操作按钮
        actions.push(
          {
            label: '详情',
            onClick: () => handleView(record),
          },
          {
            label: '流程信息',
            onClick: () => handleFlowInfo(record),
          }
        );
        break;
        
      case 'myDrafts':
        // 我的发起列表的操作按钮
        actions.push(
          {
            label: '详情',
            onClick: () => handleView(record),
          }
        );
        
        // 如果流程状态是审核退回，可以编辑
        if (record.flowStatus === 'returned') {
          actions.push(
            {
              label: '编辑',
              onClick: () => handleEdit(record),
            }
          );
        }
        
        // 添加流程信息按钮
        actions.push(
          {
            label: '流程信息',
            onClick: () => handleFlowInfo(record),
          }
        );
        break;
        
      default:
        // 收文管理（默认）的操作按钮
        actions.push(
          {
            label: '流程信息',
            onClick: () => handleFlowInfo(record),
          },
          {
            label: '查看',
            onClick: () => handleView(record),
          },
          {
            label: '编辑',
            onClick: () => handleEdit(record),
          },
          {
            label: '删除',
            color: 'error',
            popConfirm: {
              title: '是否确认删除',
              confirm: () => handleDelete(record),
            },
          }
        );
        break;
    }
    
    return actions;
  }

  function handleAdd() {
    // 打开登记方式选择Modal
    openMethodModal(true, {});
  }

  // 处理登记方式选择
  function handleMethodSelect(method: string) {
    console.log('选择的登记方式:', method);
    
    switch (method) {
      case 'manual':
        // 手工登记：打开表单
        openFormPopup(true, { isUpdate: false });
        break;
      case 'intelligent':
        // 智能登记：通过上传文件智能识别
        handleIntelligentRegistration();
        break;
      case 'scan':
        // 扫描登记：需要接拍照或将公文扫描成pdf文件
        handleScanRegistration();
        break;
      default:
        console.warn('未知的登记方式:', method);
    }
  }

  // 智能登记处理
  function handleIntelligentRegistration() {
    console.log('智能登记功能 - 待实现');
    // TODO: 实现智能登记功能
    // 1. 打开文件上传对话框
    // 2. 上传word/pdf/ofd文件
    // 3. 后端智能识别文件内容
    // 4. 自动填充表单字段
    // 5. 用户确认后保存
  }

  // 扫描登记处理
  function handleScanRegistration() {
    console.log('扫描登记功能 - 待实现');
    // TODO: 实现扫描登记功能
    // 1. 调用拍照或扫描功能
    // 2. 将扫描结果转换为PDF
    // 3. OCR识别文字
    // 4. 自动填充表单
    // 5. 用户确认后保存
  }

  function handleEdit(record) {
    openFormPopup(true, { record, isUpdate: true });
  }

  function handleView(record) {
    openViewPopup(true, { record });
  }

  function handleFlowInfo(record) {
    openFlowInfoPopup(true, { record });
  }

  async function handleDelete(record) {
    await deleteReceiptApi(record.id);
    reload();
  }
  
  async function handleArchive() {
    await archiveReceiptApi(selectedRowKeys.value);
    setSelectedRowKeys([]);
    reload();
  }

  // 处理Tab切换
  function handleTabChange(key: string) {
    console.log('切换到Tab:', key);
    activeTab.value = key;
    
    // 根据不同的tab类型设置不同的查询参数
    let searchParams: any = {};
    
    switch (key) {
      case 'published':
        // 收文管理：显示所有收文
        searchParams = { tabType: 'published' };
        break;
      case 'pending':
        // 待办列表：显示待处理的收文
        searchParams = { flowStatus: ['pending', 'processing'] };
        break;
      case 'completed':
        // 已办列表：显示已处理完成的收文
        searchParams = { tabType: 'completed' };
        break;
      case 'myDrafts':
        // 我的发起：显示当前用户发起的收文
        const currentUser = userStore.getUserInfo;
        searchParams = { draftUser: currentUser?.userId };
        break;
    }
    
    // 重新加载数据
    reload({ searchInfo: searchParams });
  }
</script>

<style lang="less" scoped>
  .zhpt-content-wrapper {
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .zhpt-content-wrapper-content {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  // 表格标题区域样式
  .table-header-wrapper {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    width: 100%;
    gap: 16px;
    
    .action-buttons {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
    }
    
    .tab-navigation {
      flex: 1;
      display: flex;
      justify-content: flex-end;
      
      .receipt-tabs {
        :deep(.ant-tabs-nav) {
          margin-bottom: 0;
        }
        
        :deep(.ant-tabs-tab) {
          padding: 6px 12px;
          font-weight: 500;
          font-size: 13px;
        }
        
        :deep(.ant-tabs-tab-active) {
          color: #1890ff;
        }
        
        :deep(.ant-tabs-ink-bar) {
          height: 2px;
        }
      }
    }
  }

  // 确保表格容器有足够空间显示分页
  :deep(.ant-table-wrapper) {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  :deep(.ant-table-container) {
    flex: 1;
    overflow: auto;
    min-height: 0;
  }

  :deep(.ant-pagination) {
    margin: 16px 0;
    padding: 0 16px;
    flex-shrink: 0;
    height: auto;
    min-height: 32px;
  }

  // 确保分页组件底部有足够空间
  :deep(.ant-pagination-options) {
    margin-bottom: 0;
  }

  :deep(.ant-pagination-item) {
    margin-bottom: 0;
  }

  // 为表格底部添加额外的空间
  :deep(.ant-table-pagination) {
    margin-bottom: 20px;
  }
</style>

