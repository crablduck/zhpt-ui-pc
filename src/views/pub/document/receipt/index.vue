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
                <a-tab-pane key="2" tab="待办列表" />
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
  import { ref, computed, onMounted } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { usePopup } from '/@/components/Popup';
  import { useModal } from '/@/components/Modal';
  import { useUserStore } from '/@/store/modules/user';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { 
    getReceiptListApi, 
    deleteReceiptApi, 
    archiveReceiptApi, 
    submitReceiptApi, 
    revokeReceiptApi 
  } from '../../../../api/pub/document/receipt';
  import { getDictionaryDataSelector } from '../../../../api/systemData/dictionary';
  import Form from './Form.vue';
  import View from './View.vue';
  import FlowInfo from './FlowInfo.vue';
  import RegistrationMethodModal from './RegistrationMethodModal.vue';

  defineOptions({ name: 'ReceiptManagement' });

  const userStore = useUserStore();
  const { createMessage } = useMessage();
  
  const [registerForm, { openPopup: openFormPopup }] = usePopup();
  const [registerView, { openPopup: openViewPopup }] = usePopup();
  const [registerFlowInfo, { openPopup: openFlowInfoPopup }] = usePopup();
  const [registerMethodModal, { openModal: openMethodModal }] = useModal();

  const selectedRowKeys = ref<string[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);
  
  // 当前激活的tab
  const activeTab = ref<string>('published');

  // 字典数据
  const dictOptions = ref<{
    urgentOptions: any[];
    securityOptions: any[];
    typeOptions: any[];
  }>({
    urgentOptions: [],
    securityOptions: [],
    typeOptions: []
  });

  // 加载字典数据
  async function loadDictData() {
    try {
      const [urgentRes, securityRes, typeRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocType')
      ]);
      
      dictOptions.value = {
        urgentOptions: urgentRes?.data?.list?.map((item: any) => ({ label: item.fullName, value: item.id })) || [],
        securityOptions: securityRes?.data?.list?.map((item: any) => ({ label: item.fullName, value: item.id })) || [],
        typeOptions: typeRes?.data?.list?.map((item: any) => ({ label: item.fullName, value: item.id })) || []
      };
      
      console.log('字典数据加载成功:', dictOptions.value);
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  // 组件挂载时加载字典数据
  onMounted(() => {
    loadDictData();
  });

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
            title: '紧急程度', 
            dataIndex: 'urgency', 
            width: 90,
            customRender: ({ text }) => text || '-'
          },
          { title: '公文标题', dataIndex: 'title', ellipsis: true, width: 200 },
          { 
            title: '收文时间', 
            dataIndex: 'receiveDate', 
            width: 160,
            customRender: ({ text }) => {
              if (!text) return '-';
              return text;
            }
          },
          { title: '文字号', dataIndex: 'docUnit', width: 140 },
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
            title: '紧急程度', 
            dataIndex: 'urgency', 
            width: 90,
            customRender: ({ text }) => text || '-'
          },
          { title: '公文标题', dataIndex: 'title', ellipsis: true, width: 200 },
          { 
            title: '收文时间', 
            dataIndex: 'receiveDate', 
            width: 160,
            customRender: ({ text }) => {
              if (!text) return '-';
              return text;
            }
          },
          { title: '文字号', dataIndex: 'docUnit', width: 140 },
          { title: '来文单位', dataIndex: 'senderUnit', width: 150 },
          { 
            title: '流程状态', 
            dataIndex: 'flowStatus', 
            width: 90,
            customRender: ({ text }) => {
              const flowStatusMap = {
                0: '草稿',
                1: '提交',
                2: '审核',
                3: '不通过',
                4: '通过'
              };
              return flowStatusMap[text] || '-';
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
            title: '紧急程度', 
            dataIndex: 'urgency', 
            width: 90,
            customRender: ({ text }) => text || '-'
          },
          { title: '公文标题', dataIndex: 'title', ellipsis: true, width: 200 },
          { 
            title: '收文时间', 
            dataIndex: 'receiveDate', 
            width: 160,
            customRender: ({ text }) => {
              if (!text) return '-';
              return text;
            }
          },
          { title: '文字号', dataIndex: 'docUnit', width: 140 },
          { title: '当前节点', dataIndex: 'currentNode', width: 100 },
          { title: '当前办理人', dataIndex: 'currentHandler', width: 100 },
          { 
            title: '流程状态', 
            dataIndex: 'flowStatus', 
            width: 100,
            customRender: ({ text }) => {
              const flowStatusMap = {
                0: '草稿',
                1: '提交',
                2: '审核',
                3: '不通过',
                4: '通过'
              };
              return flowStatusMap[text] || '-';
            }
          },
        ];
      
      default:
        // 收文管理（默认）的列配置
        return [
          { title: '收文编号', dataIndex: 'docNo', width: 100 },
          { title: '公文标题', dataIndex: 'title', ellipsis: true, width: 220 },
          { 
            title: '收文时间', 
            dataIndex: 'receiveDate', 
            width: 160,
            customRender: ({ text }) => {
              if (!text) return '-';
              return text;
            }
          },
          { title: '来文单位', dataIndex: 'senderUnit', width: 150 },
          { title: '文字号', dataIndex: 'docUnit', width: 140 },
          { 
            title: '紧急程度', 
            dataIndex: 'urgency', 
            width: 90,
            customRender: ({ text }) => text || '-'
          },
          { 
            title: '公文类型', 
            dataIndex: 'docType', 
            width: 100,
            customRender: ({ text }) => text || '-'
          },
          { 
            title: '流程状态', 
            dataIndex: 'flowStatus', 
            width: 90,
            customRender: ({ text }) => {
              const flowStatusMap = {
                0: '草稿',
                1: '提交',
                2: '审核',
                3: '不通过',
                4: '通过'
              };
              return flowStatusMap[text] || '-';
            }
          },
          { 
            title: '文档状态', 
            dataIndex: 'taskStatus', 
            width: 90,
            customRender: ({ text }) => text || '-'
          },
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
    { field: 'docNumber', label: '收文编号', component: 'Input', colProps: { span: 6 } },
    { field: 'docTitle', label: '公文标题', component: 'Input', colProps: { span: 6 } },
    { 
      field: 'receiveTime', 
      label: '收文时间', 
      component: 'DatePicker', 
      colProps: { span: 6 },
      componentProps: {
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
        placeholder: ['开始日期', '结束日期']
      }
    },
    { field: 'docFromcompany', label: '来文单位', component: 'Input', colProps: { span: 6 } },
    { field: 'docNo', label: '文字号', component: 'Input', colProps: { span: 6 } },
    { 
      field: 'docUrgent', 
      label: '紧急程度', 
      component: 'Select', 
      colProps: { span: 6 },
      componentProps: {
        options: computed(() => dictOptions.value.urgentOptions),
        placeholder: '请选择紧急程度'
      }
    },
    { 
      field: 'docSecurity', 
      label: '秘级', 
      component: 'Select', 
      colProps: { span: 6 },
      componentProps: {
        options: computed(() => dictOptions.value.securityOptions),
        placeholder: '请选择秘级'
      }
    },
    { 
      field: 'docType', 
      label: '公文类型', 
      component: 'Select', 
      colProps: { span: 6 },
      componentProps: {
        options: computed(() => dictOptions.value.typeOptions),
        placeholder: '请选择公文类型'
      }
    },
    { 
      field: 'flowStatus', 
      label: '流程状态', 
      component: 'Select', 
      colProps: { span: 6 },
      componentProps: {
        options: [
          { label: '草稿', value: 0 },
          { label: '提交', value: 1 },
          { label: '审核', value: 2 },
          { label: '不通过', value: 3 },
          { label: '通过', value: 4 },
        ],
        placeholder: '请选择流程状态'
      }
    },
    { 
      field: 'isArchived', 
      label: '是否归档', 
      component: 'Select', 
      colProps: { span: 6 },
      componentProps: {
        options: [
          { label: '已归档', value: 1 },
          { label: '未归档', value: 2 },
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
          }
        );
        
        // 只有草稿状态才可以编辑和删除
        if (record.flowStatus === 0) {
          actions.push(
            {
              label: '编辑',
              onClick: () => handleEdit(record),
            },
            {
              label: '提交审批',
              onClick: () => handleSubmit(record),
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
        }
        
        // 已提交但未通过的可以撤回
        if (record.flowStatus === 1 || record.flowStatus === 2) {
          actions.push({
            label: '撤回',
            color: 'warning',
            popConfirm: {
              title: '是否确认撤回',
              confirm: () => handleRevoke(record),
            },
          });
        }
        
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
    try {
      await deleteReceiptApi(record.id);
      createMessage.success('删除成功');
      reload();
    } catch (error) {
      createMessage.error('删除失败');
    }
  }
  
  async function handleArchive() {
    try {
      await archiveReceiptApi(selectedRowKeys.value);
      createMessage.success('归档成功');
      setSelectedRowKeys([]);
      reload();
    } catch (error) {
      createMessage.error('归档失败');
    }
  }

  // 提交审批
  async function handleSubmit(record) {
    try {
      await submitReceiptApi(record.id);
      createMessage.success('提交成功');
      reload();
    } catch (error) {
      createMessage.error('提交失败');
    }
  }

  // 撤回审批
  async function handleRevoke(record) {
    try {
      await revokeReceiptApi(record.id);
      createMessage.success('撤回成功');
      reload();
    } catch (error) {
      createMessage.error('撤回失败');
    }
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

