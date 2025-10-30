<template>
  <div class="circulation-manage-container">
    <BasicTable @register="registerTable">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'action'">
          <TableAction
            :actions="[
              {
                label: '查看',
                onClick: handleView.bind(null, record),
              },
              {
                label: '传阅记录',
                onClick: handleCirculationRecord.bind(null, record),
              },
              {
                label: '反馈记录',
                onClick: handleFeedbackRecord.bind(null, record),
                ifShow: record.needFeedback === 1,
              },
            ]"
          />
        </template>
      </template>
    </BasicTable>
    
    <!-- 传阅记录弹窗 -->
    <BasicModal
      @register="registerCirculationModal"
      title="传阅记录"
      :width="800"
      :canFullscreen="false"
      :showOkBtn="false"
      cancelText="关闭">
      <BasicTable @register="registerCirculationRecordTable" />
    </BasicModal>
    
    <!-- 反馈记录弹窗 -->
    <BasicModal
      @register="registerFeedbackModal"
      title="反馈记录"
      :width="800"
      :canFullscreen="false"
      :showOkBtn="false"
      cancelText="关闭">
      <BasicTable @register="registerFeedbackRecordTable" />
    </BasicModal>
    
    <!-- 流程详情 -->
    <FlowParser @register="registerFlowParser" @reload="reload" />
  </div>
</template>

<script lang="ts" setup>
  import { onMounted, ref } from 'vue';
  import { BasicTable, useTable, TableAction } from '/@/components/Table';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { usePopup } from '/@/components/Popup';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { 
    getCirculationPageApi, 
    getCirculationRecordApi, 
    getFeedbackRecordApi,
    getFlowTemplateListApi 
  } from '/@/api/pub/withFlow/circulation';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';

  defineOptions({ name: 'CirculationManage' });

  const { createMessage } = useMessage();
  const flowTemplateOptions = ref<any[]>([]);
  const [registerFlowParser, { openPopup: openFlowParser }] = usePopup();

  // 表格列配置
  const columns = [
    {
      title: '流程标题',
      dataIndex: 'flowTitle',
      width: 300,
    },
    {
      title: '所属流程',
      dataIndex: 'flowTemplateName',
      width: 120,
    },
    {
      title: '发起传阅人',
      dataIndex: 'initiator',
      width: 120,
    },
    {
      title: '传阅意见',
      dataIndex: 'circulationOpinion',
      width: 200,
    },
    {
      title: '是否需要反馈',
      dataIndex: 'needFeedbackText',
      width: 120,
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      fixed: 'right',
    },
  ];

  // 注册表格
  const [registerTable, { reload }] = useTable({
    api: getCirculationPageApi,
    columns,
    useSearchForm: true,
    formConfig: {
      labelWidth: 100,
      schemas: [
        {
          field: 'flowTitle',
          label: '流程标题',
          component: 'Input',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请输入流程标题',
          },
        },
        {
          field: 'flowTemplateId',
          label: '所属流程',
          component: 'Select',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请选择所属流程',
            options: flowTemplateOptions,
            fieldNames: {
              label: 'fullName',
              value: 'id',
            },
          },
        },
        {
          field: 'circulationOpinion',
          label: '传阅意见',
          component: 'Input',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请输入传阅意见',
          },
        },
        {
          field: 'needFeedback',
          label: '是否需要反馈',
          component: 'Select',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请选择',
            options: [
              { label: '是', value: 1 },
              { label: '否', value: 0 },
            ],
          },
        },
      ],
    },
    immediate: true,
    showIndexColumn: false,
    rowKey: 'id',
    bordered: true,
  });

  // 传阅记录表格列
  const circulationRecordColumns = [
    {
      title: '传阅人',
      dataIndex: 'userName',
      width: 120,
    },
    {
      title: '所属部门',
      dataIndex: 'departmentName',
      width: 150,
    },
    {
      title: '阅读时间',
      dataIndex: 'readTime',
      width: 180,
    },
    {
      title: '状态',
      dataIndex: 'readStatusText',
      width: 100,
    },
  ];

  // 注册传阅记录弹窗和表格
  const [registerCirculationModal, { openModal: openCirculationModal }] = useModal();
  const [registerCirculationRecordTable, { setTableData: setCirculationRecordData }] = useTable({
    columns: circulationRecordColumns,
    showIndexColumn: true,
    rowKey: 'id',
    bordered: true,
    pagination: false,
  });

  // 反馈记录表格列
  const feedbackRecordColumns = [
    {
      title: '反馈人',
      dataIndex: 'userName',
      width: 120,
    },
    {
      title: '所属部门',
      dataIndex: 'departmentName',
      width: 150,
    },
    {
      title: '反馈时间',
      dataIndex: 'feedbackTime',
      width: 180,
    },
    {
      title: '反馈意见',
      dataIndex: 'feedbackOpinion',
      width: 300,
    },
  ];

  // 注册反馈记录弹窗和表格
  const [registerFeedbackModal, { openModal: openFeedbackModal }] = useModal();
  const [registerFeedbackRecordTable, { setTableData: setFeedbackRecordData }] = useTable({
    columns: feedbackRecordColumns,
    showIndexColumn: true,
    rowKey: 'id',
    bordered: true,
    pagination: false,
  });

  // 加载流程模板列表
  async function loadFlowTemplateList() {
    try {
      const res = await getFlowTemplateListApi();
      flowTemplateOptions.value = res.data || [];
    } catch (error) {
      console.error('加载流程模板失败:', error);
    }
  }

  // 查看流程详情
  function handleView(record: any) {
    // 打开流程详情页面
    const data = {
      id: record.taskId || record.id,
      flowId: record.flowId,
      opType: '0', // 0 表示查看详情
      taskId: record.taskId,
      taskNodeId: record.taskNodeId,
    };
    openFlowParser(true, data);
  }

  // 传阅记录
  async function handleCirculationRecord(record: any) {
    try {
      const res = await getCirculationRecordApi(record.id);
      setCirculationRecordData(res.data || []);
      openCirculationModal();
    } catch (error) {
      console.error('加载传阅记录失败:', error);
      createMessage.error('加载传阅记录失败');
    }
  }

  // 反馈记录
  async function handleFeedbackRecord(record: any) {
    try {
      const res = await getFeedbackRecordApi(record.id);
      setFeedbackRecordData(res.data || []);
      openFeedbackModal();
    } catch (error) {
      console.error('加载反馈记录失败:', error);
      createMessage.error('加载反馈记录失败');
    }
  }

  onMounted(() => {
    loadFlowTemplateList();
  });
</script>

<style lang="less" scoped>
  .circulation-manage-container {
    padding: 16px;
  }
</style>
