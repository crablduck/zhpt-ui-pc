<template>
  <div class="circulation-list-container">
    <BasicTable @register="registerTable">
      <template #tableTitle>
        <a-tabs v-model:activeKey="activeTab" @change="handleTabChange" class="circulation-tabs">
          <a-tab-pane key="pending" tab="待阅列表" />
          <a-tab-pane key="read" tab="已阅列表" />
        </a-tabs>
      </template>
      
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'action'">
          <TableAction :actions="getTableActions(record)" />
        </template>
      </template>
    </BasicTable>
    
    <!-- 流程详情 -->
    <FlowParser @register="registerFlowParser" @reload="reload" />
    
    <!-- 反馈弹窗 -->
    <FeedbackModal @register="registerFeedbackModal" @confirm="handleFeedbackConfirm" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, reactive, computed, onMounted } from 'vue';
  import { BasicTable, useTable, TableAction } from '/@/components/Table';
  import { useModal } from '/@/components/Modal';
  import { usePopup } from '/@/components/Popup';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useUserStore } from '/@/store/modules/user';
  import { 
    getCirculationListApi,
    submitFeedbackApi,
    getFlowTemplateListApi 
  } from '../../../../api/workFlow/withFlow/circulationList';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';
  import { FeedbackModal } from '/@/components/CommonModal';

  defineOptions({ name: 'CirculationList' });

  const { createMessage } = useMessage();
  const userStore = useUserStore();
  const activeTab = ref('pending');
  const flowTemplateOptions = ref<any[]>([]);
  const [registerFlowParser, { openPopup: openFlowParser }] = usePopup();
  const [registerFeedbackModal, { openModal: openFeedbackModal }] = useModal();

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
      title: '传阅时间',
      dataIndex: 'circulationTime',
      width: 180,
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
      title: '反馈状态',
      dataIndex: 'feedbackStatusText',
      width: 100,
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right',
    },
  ];

  // 注册表格
  const [registerTable, { reload, setProps }] = useTable({
    api: getCirculationListApi,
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
          field: 'circulationTimeRange',
          label: '传阅时间',
          component: 'RangePicker',
          colProps: { span: 6 },
          componentProps: {
            placeholder: ['开始时间', '结束时间'],
            showTime: true,
            format: 'YYYY-MM-DD HH:mm:ss',
          },
        },
        {
          field: 'initiator',
          label: '发起传阅人',
          component: 'Input',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请输入发起传阅人',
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
        {
          field: 'feedbackStatus',
          label: '反馈状态',
          component: 'Select',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请选择',
            options: [
              { label: '未反馈', value: 0 },
              { label: '已反馈', value: 1 },
            ],
          },
          ifShow: () => activeTab.value === 'read',
        },
      ],
    },
    beforeFetch: (params) => {
      // 添加tab状态参数
      return {
        ...params,
        readStatus: activeTab.value === 'pending' ? 0 : 1,
      };
    },
    immediate: true,
    showIndexColumn: false,
    rowKey: 'id',
    bordered: true,
  });

  // 获取操作按钮
  function getTableActions(record: any) {
    const actions = [
      {
        label: '查看',
        onClick: handleView.bind(null, record),
      },
    ];

    // 待阅列表且需要反馈时显示反馈按钮
    if (activeTab.value === 'pending' && record.needFeedback === 1) {
      actions.push({
        label: '反馈',
        onClick: handleFeedback.bind(null, record),
      });
    }

    return actions;
  }

  // 切换Tab
  function handleTabChange(key: string) {
    activeTab.value = key;
    reload();
  }

  // 查看流程详情
  function handleView(record: any) {
    const data = {
      id: record.taskId || record.id,
      flowId: record.flowId,
      opType: '0',
      taskId: record.taskId,
      taskNodeId: record.taskNodeId,
    };
    openFlowParser(true, data);
  }

  // 反馈
  function handleFeedback(record: any) {
    openFeedbackModal(true, {
      bizId: record.id,
      bizTitle: record.flowTitle,
      initiator: record.initiator,
      receiverId: record.initiatorId,
      receiverName: record.initiator,
    });
  }

  // 反馈确认
  async function handleFeedbackConfirm(data: any) {
    try {
      const userInfo = userStore.getUserInfo;
      
      // 构造反馈数据
      const feedbackData = {
        circulationId: data.bizId,
        receiverId: data.receiverId,
        receiverName: data.receiverName,
        feedbackUserId: userInfo.userId || '',
        feedbackUserName: userInfo.userName || '',
        feedbackContent: data.feedbackContent,
        attachment: data.attachment || '',
        attachmentInfo: data.attachmentInfo || '',
      };
      
      await submitFeedbackApi(feedbackData);
      createMessage.success('反馈成功');
      reload();
    } catch (error) {
      console.error('反馈失败:', error);
      createMessage.error('反馈失败');
    }
  }

  // 加载流程模板列表
  async function loadFlowTemplateList() {
    try {
      const res = await getFlowTemplateListApi();
      flowTemplateOptions.value = res.data || [];
    } catch (error) {
      console.error('加载流程模板失败:', error);
    }
  }

  onMounted(() => {
    loadFlowTemplateList();
  });
</script>

<style lang="less" scoped>
  .circulation-list-container {
    padding: 16px;
    
    :deep(.circulation-tabs) {
      .ant-tabs-nav {
        margin-bottom: 0;
      }
    }
  }
</style>
