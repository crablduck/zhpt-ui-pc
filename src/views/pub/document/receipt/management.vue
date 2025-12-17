<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <div class="table-header-wrapper">
            <div class="action-buttons">
              <a-button type="primary" preIcon="icon-zhpt icon-zhpt-archive" @click="handleArchive" :disabled="!canArchive">归档</a-button>
              <a-button type="primary" ghost preIcon="icon-zhpt icon-zhpt-download" @click="handleBatchDownload" :disabled="!hasSelected">下载</a-button>
            </div>
          </div>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'docTitle'">
            <a style="color: #1890ff; cursor: pointer" @click="handleView(record)">{{ record.docTitle || '-' }}</a>
          </template>
          <template v-if="column.dataIndex === 'isArchive'">
            <a v-if="record.isArchive === 1" style="color: #1890ff; cursor: pointer" @click="handleArchiveClick(record)">已归档</a>
            <span v-else>未归档</span>
          </template>
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>
    <FormStandalone @register="registerFormStandalone" @success="reload" />
    <ArchiveModal doc-type="RECEIVE" @register="registerArchiveModal" @confirm="handleArchiveConfirm" />
    <FlowParser @register="registerFlowParser" @reload="reload" />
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
  import { getReceiptListApi, archiveReceiptApi, getReceiptInfoApi, invalidReceiptApi, deleteReceiptApi } from '/@/api/pub/document/receipt';
  import { packageDownload } from '/@/api/common';
  import FormStandalone from './FormStandalone.vue';
  import ArchiveModal from '/@/views/workFlow/components/modal/ArchiveModal.vue';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';

  defineOptions({ name: 'ReceiptManagementPage' });

  const router = useRouter();
  const { createMessage } = useMessage();

  const [registerFormStandalone, { openPopup: openFormStandalone }] = usePopup();
  const [registerArchiveModal, { openModal: openArchiveModal, setModalProps: setArchiveModalProps }] = useModal();
  const [registerFlowParser, { openPopup: openFlowParser }] = usePopup();

  const selectedRowKeys = ref<string[]>([]);
  const selectedRows = ref<any[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);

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
      title: '流程状态',
      dataIndex: 'flowStatus',
      width: 90,
      customRender: ({ text }) => {
        if (text === 0) return '草稿';
        if (text === 2) return '已办结';
        if (text === 9) return '已作废';
        return '审批中';
      },
    },
    {
      title: '流程节点',
      dataIndex: 'flowNode',
      width: 110,
      ellipsis: true,
      customRender: ({ text }) => text || '—',
    },
    {
      title: '是否归档',
      dataIndex: 'isArchive',
      width: 90,
    },
  ];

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
      field: 'flowStatus',
      label: '流程状态',
      component: 'Select',
      colProps: { span: 4 },
      componentProps: {
        options: [
          { id: 0, fullName: '草稿' },
          { id: 1, fullName: '提交' },
          { id: 2, fullName: '审核' },
          { id: 3, fullName: '不通过' },
          { id: 4, fullName: '通过' },
        ],
        fieldNames: { label: 'fullName', value: 'id' },
        placeholder: '请选择',
        allowClear: true,
      },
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
    api: getReceiptListApi,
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
    customRow: record => {
      return {
        onDblclick: () => {
          handleView(record);
        },
        style: { cursor: 'pointer' },
      };
    },
    afterFetch: data => {
      return data.map(record => {
        // 缓急程度转换：从 enCode 转换为 fullName
        if (record.docUrgent && dictOptions.value.urgentOptions.length > 0) {
          const urgentOption = dictOptions.value.urgentOptions.find(opt => opt.enCode === record.docUrgent);
          if (urgentOption) {
            record.docUrgent = urgentOption.fullName;
          }
        }
        // 来文单位转换
        if (record.docFromCompany && dictOptions.value.fromUnitOptions.length > 0) {
          const fromUnitOption = dictOptions.value.fromUnitOptions.find(opt => opt.enCode === record.docFromCompany);
          if (fromUnitOption) {
            record.docFromCompany = fromUnitOption.fullName;
          }
        }
        return record;
      });
    },
  });

  function getTableActions(record: any): ActionItem[] {
    const actions: ActionItem[] = [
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
        label: '作废',
        color: 'error',
        popConfirm: {
          title: '确定要作废该收文吗？',
          confirm: () => handleInvalid(record),
        },
        ifShow: record.flowStatus !== 0 && record.flowStatus !== 9, // 非草稿且非已作废可作废（审批中、已办结都可以）
      },
      {
        label: '删除',
        color: 'error',
        popConfirm: {
          title: '确定要删除该收文吗？',
          confirm: () => handleDelete(record),
        },
        ifShow: record.flowStatus === 0 || record.flowStatus === 9, // 草稿或已作废可删除
      },
    ];
    return actions;
  }

  async function handleInvalid(record: any) {
    try {
      await invalidReceiptApi(record.id);
      createMessage.success('作废成功');
      reload();
    } catch (error) {
      console.error('作废失败:', error);
      createMessage.error('作废失败');
    }
  }

  async function handleDelete(record: any) {
    try {
      await deleteReceiptApi(record.id);
      createMessage.success('删除成功');
      reload();
    } catch (error) {
      console.error('删除失败:', error);
      createMessage.error('删除失败');
    }
  }

  function handleFlowInfo(record: any) {
    // 打开流程信息（详情模式）
    const data = {
      id: record.processId || record.id,
      flowId: record.flowId,
      opType: '0', // 0 表示详情/流程信息
      taskNodeId: record.thisStepId,
      taskId: record.id,
    };
    openFlowParser(true, data);
  }

  function handleEdit(record: any) {
    openFormStandalone(true, {
      id: record.id,
      mode: 'edit',
    });
  }

  function handleView(record: any) {
    openFormStandalone(true, {
      id: record.id,
      mode: 'view',
    });
  }

  function handleArchive() {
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

  async function handleArchiveConfirm(archiveData: any) {
    try {
      setArchiveModalProps({ confirmLoading: true });

      await archiveReceiptApi({
        docId: selectedRowKeys.value[0] || archiveData.docId,
        directoryName: archiveData.archiveDirectory || '',
        docArchiveDirectory: archiveData.archiveDirectoryId || '',
        docKeepperiod: archiveData.docKeepperiod || '',
        bakStatus: archiveData.isArchive ? 1 : 2,
        archiveYear: archiveData.archiveYear || '',
        docCatagory: archiveData.docCatagory || '',
        fileNumber: archiveData.fileNumber || '',
      } as any);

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

  async function handleArchiveClick(record: any) {
    try {
      const response: any = await getReceiptInfoApi(record.id);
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
            from: 'receipt',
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

  // 收集单条记录的所有文件ID
  async function collectFileIds(record: any): Promise<string[]> {
    const fileIds: string[] = [];
    try {
      const response: any = await getReceiptInfoApi(record.id);
      if (response.code === 200 && response.data) {
        const detail = response.data;
        // 正文文件
        if (detail.objMainDoc?.fileId) fileIds.push(detail.objMainDoc.fileId);
        if (detail.mainDocFileId) fileIds.push(detail.mainDocFileId);
        // 附件
        if (detail.attachment) {
          const attachmentIds = detail.attachment.split(',').filter(Boolean);
          fileIds.push(...attachmentIds);
        }
        // 参阅文件
        if (detail.seeMaterials) {
          const seeMaterialIds = detail.seeMaterials.split(',').filter(Boolean);
          fileIds.push(...seeMaterialIds);
        }
      }
    } catch (error) {
      console.error('获取文件信息失败:', error);
    }
    return fileIds;
  }

  async function handleBatchDownload() {
    if (!hasSelected.value) {
      createMessage.warning('请先选择要下载的数据');
      return;
    }

    try {
      createMessage.loading({ content: '正在打包下载...', key: 'download', duration: 0 });

      // 收集所有选中记录的文件ID
      const allFileIds: string[] = [];
      for (const row of selectedRows.value) {
        const ids = await collectFileIds(row);
        allFileIds.push(...ids);
      }

      if (allFileIds.length === 0) {
        createMessage.destroy('download');
        createMessage.warning('暂无可下载的文件');
        return;
      }

      // 去重
      const uniqueFileIds = [...new Set(allFileIds)];
      const fileIdsStr = uniqueFileIds.join(',');

      const response = await packageDownload(fileIdsStr);

      // 从响应头获取文件名
      const contentDisposition = response.headers?.['content-disposition'];
      let fileName = '收文附件.zip';
      if (contentDisposition) {
        const match = contentDisposition.match(/filename\*?=(?:UTF-8'')?([^;\n]*)/i);
        if (match && match[1]) {
          fileName = decodeURIComponent(match[1].replace(/['"]/g, ''));
        }
      }

      // 创建下载链接
      const blob = new Blob([response.data], { type: 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      createMessage.destroy('download');
      createMessage.success('下载成功');
    } catch (error) {
      createMessage.destroy('download');
      console.error('下载失败:', error);
      createMessage.error('下载失败');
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
