<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <div class="table-header-wrapper">
            <div class="action-buttons">
              <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd">收文登记</a-button>
              <a-button type="primary" ghost preIcon="icon-zhpt icon-zhpt-archive" @click="handleBatchArchive" :disabled="!canArchive">归档</a-button>
            </div>
          </div>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'docTitle'">
            <a style="color: #1890ff; cursor: pointer;" @click="handleView(record)">{{ record.docTitle || '-' }}</a>
          </template>
          <template v-if="column.dataIndex === 'isArchive'">
            <a v-if="record.isArchive === 1" style="color: #1890ff; cursor: pointer;" @click="handleArchiveClick(record)">已归档</a>
            <span v-else>未归档</span>
          </template>
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>
    <FormStandalone @register="registerFormStandalone" @success="reload" :isNonOA="true" />
    <ArchiveModal doc-type="RECEIVE" @register="registerArchiveModal" @confirm="handleArchiveConfirm" />
    <RegistrationMethodModal @register="registerMethodModal" @select="handleMethodSelect" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';
  import { useRouter } from 'vue-router';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { usePopup } from '/@/components/Popup';
  import { useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { 
    getNonOAReceiptListApi, 
    getNonOAReceiptInfoApi, 
    deleteNonOAReceiptApi, 
    archiveNonOAReceiptApi 
  } from '/@/api/pub/document/receiptNonOA';
  import FormStandalone from './FormStandalone.vue';
  import ArchiveModal from '/@/views/workFlow/components/modal/ArchiveModal.vue';
  import RegistrationMethodModal from './RegistrationMethodModal.vue';

  defineOptions({ name: 'ReceiptNonOAPage' });

  const router = useRouter();
  const { createMessage } = useMessage();

  const [registerFormStandalone, { openPopup: openFormStandalone }] = usePopup();
  const [registerArchiveModal, { openModal: openArchiveModal, setModalProps: setArchiveModalProps }] = useModal();
  const [registerMethodModal, { openModal: openMethodModal }] = useModal();

  const selectedRowKeys = ref<string[]>([]);
  const selectedRows = ref<any[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);

  // 判断是否可以归档（单选且未归档）
  const canArchive = computed(() => {
    if (selectedRowKeys.value.length !== 1) return false;
    const row = selectedRows.value[0];
    if (!row) return false;
    return row.isArchive !== 1;
  });

  // 字典数据
  const dictOptions = ref<{
    urgentOptions: any[];
    securityOptions: any[];
    typeOptions: any[];
    fromUnitOptions: any[];
  }>({
    urgentOptions: [],
    securityOptions: [],
    typeOptions: [],
    fromUnitOptions: [],
  });

  // 加载字典数据
  async function loadDictData() {
    try {
      const [urgentRes, securityRes, typeRes, fromUnitRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocFromUnit'),
      ]);

      dictOptions.value = {
        urgentOptions: urgentRes?.data?.list || [],
        securityOptions: securityRes?.data?.list || [],
        typeOptions: typeRes?.data?.list || [],
        fromUnitOptions: fromUnitRes?.data?.list || [],
      };
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  // 表格列配置
  const columns: BasicColumn[] = [
    {
      title: '收文编号',
      dataIndex: 'docNumber',
      width: 120,
    },
    {
      title: '公文标题',
      dataIndex: 'docTitle',
      ellipsis: true,
      width: 220,
    },
    {
      title: '收文时间',
      dataIndex: 'docReceivetime',
      width: 160,
      customRender: ({ text }) => {
        if (!text) return '-';
        if (typeof text === 'number') {
          return new Date(text).toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          });
        }
        return text;
      },
    },
    {
      title: '来文单位',
      dataIndex: 'docFromCompany',
      width: 150,
      ellipsis: true,
    },
    {
      title: '文字号',
      dataIndex: 'docNo',
      width: 140,
    },
    {
      title: '缓急程度',
      dataIndex: 'docUrgent',
      width: 90,
      customRender: ({ text }) => text || '-',
    },
    {
      title: '登记人',
      dataIndex: 'docUser',
      width: 100,
    },
    {
      title: '登记时间',
      dataIndex: 'docTime',
      width: 160,
      customRender: ({ text }) => {
        if (!text) return '-';
        if (typeof text === 'number') {
          return new Date(text).toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          });
        }
        return text;
      },
    },
    {
      title: '是否归档',
      dataIndex: 'isArchive',
      width: 90,
    },
  ];

  // 搜索表单配置
  const searchFormSchema: FormSchema[] = [
    { field: 'docNumber', label: '收文编号', component: 'Input', colProps: { span: 4 } },
    { field: 'docTitle', label: '公文标题', component: 'Input', colProps: { span: 4 } },
    {
      field: 'docReceivetime',
      label: '收文时间',
      component: 'DatePicker',
      colProps: { span: 4 },
      componentProps: {
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
        placeholder: '请选择收文时间',
      },
    },
    { field: 'docFromCompany', label: '来文单位', component: 'Input', colProps: { span: 4 } },
    { field: 'docNo', label: '文字号', component: 'Input', colProps: { span: 4 } },
    {
      field: 'docUrgent',
      label: '缓急程度',
      component: 'Select',
      colProps: { span: 4 },
      componentProps: computed(() => ({
        options: dictOptions.value.urgentOptions,
        fieldNames: { label: 'fullName', value: 'enCode' },
        placeholder: '请选择',
        allowClear: true,
      })),
    },
    {
      field: 'isArchived',
      label: '是否归档',
      component: 'Select',
      colProps: { span: 4 },
      componentProps: {
        options: [
          { id: 1, fullName: '已归档' },
          { id: 2, fullName: '未归档' },
        ],
        fieldNames: { label: 'fullName', value: 'id' },
        placeholder: '请选择',
        allowClear: true,
      },
    },
  ];

  const [registerTable, { reload, setSelectedRowKeys }] = useTable({
    api: getNonOAReceiptListApi,
    columns,
    useSearchForm: true,
    formConfig: {
      schemas: searchFormSchema,
      labelWidth: 70,
      baseColProps: { style: { paddingRight: '8px' } },
    },
    rowSelection: {
      type: 'checkbox',
      onChange: (keys: string[], rows: any[]) => {
        selectedRowKeys.value = keys;
        selectedRows.value = rows || [];
      },
    },
    actionColumn: {
      width: 200,
      title: '操作',
      dataIndex: 'action',
      fixed: 'right',
    },
    customRow: (record: any) => {
      return {
        onDblclick: () => {
          handleView(record);
        },
        style: { cursor: 'pointer' },
      };
    },
    afterFetch: (data: any[]) => {
      return data.map((record: any) => {
        // 缓急程度转换：从 enCode 转换为 fullName
        if (record.docUrgent && dictOptions.value.urgentOptions.length > 0) {
          const urgentOption = dictOptions.value.urgentOptions.find((opt: any) => opt.enCode === record.docUrgent);
          if (urgentOption) {
            record.docUrgent = urgentOption.fullName;
          }
        }
        // 来文单位转换
        if (record.docFromCompany && dictOptions.value.fromUnitOptions.length > 0) {
          const fromUnitOption = dictOptions.value.fromUnitOptions.find((opt: any) => opt.enCode === record.docFromCompany);
          if (fromUnitOption) {
            record.docFromCompany = fromUnitOption.fullName;
          }
        }
        return record;
      });
    },
  });

  // 获取操作按钮（非OA收文：查看、编辑、删除、归档）
  function getTableActions(record: any): ActionItem[] {
    const actions: ActionItem[] = [
      {
        label: '查看',
        onClick: () => handleView(record),
      },
      {
        label: '编辑',
        // 非OA收文编辑无流程状态限制
        onClick: () => handleEdit(record),
      },
      {
        label: '删除',
        color: 'error',
        popConfirm: {
          title: '确定要删除该记录吗？',
          confirm: () => handleDelete(record),
        },
      },
    ];

    // 未归档时显示归档按钮
    if (record.isArchive !== 1) {
      actions.push({
        label: '归档',
        onClick: () => handleSingleArchive(record),
      });
    }

    return actions;
  }

  // 收文登记（打开登记方式选择弹窗）
  function handleAdd() {
    openMethodModal(true, {});
  }

  // 处理登记方式选择
  function handleMethodSelect(method: string) {
    console.log('选择的登记方式:', method);

    switch (method) {
      case 'manual':
        // 手工登记：打开表单
        handleManualRegistration();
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

  // 手工登记处理
  function handleManualRegistration() {
    openFormStandalone(true, {
      mode: 'create',
      isNonOA: true,
    });
  }

  // 智能登记处理
  async function handleIntelligentRegistration() {
    try {
      // 创建文件上传input
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.pdf,.doc,.docx,.ofd';

      input.onchange = async (e: Event) => {
        const target = e.target as HTMLInputElement;
        const file = target.files?.[0];

        if (!file) return;

        // 验证文件类型
        const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        const fileExtension = file.name.split('.').pop()?.toLowerCase();

        if (!allowedTypes.includes(file.type) && fileExtension !== 'ofd') {
          createMessage.warning('仅支持上传 PDF、Word、OFD 格式文件');
          return;
        }

        // TODO: 调用智能识别API，获取识别结果后打开表单
        createMessage.info('智能识别功能开发中...');
        
        // 暂时直接打开手工登记表单
        openFormStandalone(true, {
          mode: 'create',
          isNonOA: true,
        });
      };

      input.click();
    } catch (error) {
      console.error('智能登记失败:', error);
      createMessage.error('智能登记失败');
    }
  }

  // 扫描登记处理
  function handleScanRegistration() {
    // TODO: 实现扫描登记功能
    createMessage.info('扫描登记功能开发中...');
  }

  // 查看
  function handleView(record: any) {
    openFormStandalone(true, {
      id: record.id,
      mode: 'view',
      isNonOA: true,
    });
  }

  // 编辑（非OA收文无流程状态限制）
  function handleEdit(record: any) {
    openFormStandalone(true, {
      id: record.id,
      mode: 'edit',
      isNonOA: true,
    });
  }

  // 删除
  async function handleDelete(record: any) {
    try {
      await deleteNonOAReceiptApi(record.id);
      createMessage.success('删除成功');
      reload();
    } catch (error) {
      createMessage.error('删除失败');
      console.error('删除失败:', error);
    }
  }

  // 单条归档
  function handleSingleArchive(record: any) {
    if (record.isArchive === 1) {
      createMessage.warning('该记录已归档，无需重复归档');
      return;
    }

    openArchiveModal(true, {
      flowKey: 'receipt',
      docId: record.id,
    });
  }

  // 批量归档
  function handleBatchArchive() {
    if (!hasSelected.value) {
      createMessage.warning('请先选择要归档的数据');
      return;
    }

    if (selectedRowKeys.value.length > 1) {
      createMessage.warning('只支持单个归档，请选择一条数据');
      return;
    }

    const row = selectedRows.value[0];
    if (row && row.isArchive === 1) {
      createMessage.warning('该记录已归档，无需重复归档');
      return;
    }

    openArchiveModal(true, {
      flowKey: 'receipt',
      docId: selectedRowKeys.value[0],
    });
  }

  // 归档确认回调
  async function handleArchiveConfirm(archiveData: any) {
    try {
      setArchiveModalProps({ confirmLoading: true });

      // 调用非OA归档API（与OA收文归档参数结构一致）
      await archiveNonOAReceiptApi({
        docId: selectedRowKeys.value[0] || archiveData.docId,
        directoryName: archiveData.archiveDirectory || '',
        archiveDocFrom: {
          docArchiveDirectory: archiveData.archiveDirectoryId || '',
          docKeepperiod: archiveData.docKeepperiod || '',
          bakStatus: archiveData.isArchive ? 1 : 2,
        },
      });

      createMessage.success('归档成功');
      setSelectedRowKeys([]);
      setArchiveModalProps({ confirmLoading: false, visible: false });
      reload();
    } catch (error) {
      createMessage.error('归档失败');
      setArchiveModalProps({ confirmLoading: false });
      console.error('归档失败:', error);
    }
  }

  // 点击已归档链接，跳转到知识库
  async function handleArchiveClick(record: any) {
    try {
      const response: any = await getNonOAReceiptInfoApi(record.id);
      if (response.code === 200 && response.data) {
        const detail = response.data;
        const archiveDirectoryId = detail.docArchiveDirectory || detail.archiveDirectoryId;
        
        if (!archiveDirectoryId) {
          createMessage.warning('未找到归档目录信息');
          return;
        }
        
        router.push({
          path: '/system/knowledge',
          query: {
            isDept: '2',
            folderId: archiveDirectoryId,
            from: 'receipt-nonoa',
            docId: record.id,
          },
        });
      } else {
        createMessage.error('查询归档信息失败');
      }
    } catch (error) {
      console.error('查询归档信息失败:', error);
      createMessage.error('查询归档信息失败');
    }
  }

  onMounted(() => {
    loadDictData();
  });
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

  .table-header-wrapper {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 100%;
    gap: 16px;

    .action-buttons {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
    }
  }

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
</style>
