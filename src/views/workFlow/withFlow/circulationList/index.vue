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
  import { ref, onMounted } from 'vue';
  import { BasicTable, useTable, TableAction } from '/@/components/Table';
  import { useModal } from '/@/components/Modal';
  import { usePopup } from '/@/components/Popup';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useUserStore } from '/@/store/modules/user';
  import { getCirculationListApi, submitFeedbackApi, markCirculationReadApi } from '../../../../api/workFlow/withFlow/circulationList';
  import { getFlowEngineSelector } from '/@/api/workFlow/flowEngine';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';
  import { FeedbackModal } from '/@/components/CommonModal';
  import dayjs from 'dayjs';

  // 所属流程选项
  const flowTemplateOptions = ref<{ fullName: string; id: string }[]>([]);

  // 加载所属流程选项
  async function loadFlowTemplateOptions() {
    try {
      const res = await getFlowEngineSelector(1);
      if (res && res.data.list) {
        // 树形结构，需要从children中提取实际的流程选项
        const options: { fullName: string; id: string }[] = [];
        res.data.list.forEach((item: any) => {
          if (item.children && item.children.length > 0) {
            item.children.forEach((child: any) => {
              options.push({
                fullName: child.fullName,
                id: child.id,
              });
            });
          }
        });
        flowTemplateOptions.value = options;
        console.log(options,'optionsoptionsoptionsoptions')
      }
    } catch (error) {
      console.error('加载所属流程选项失败:', error);
    }
  }

  onMounted(() => {
    loadFlowTemplateOptions();
  });

  defineOptions({ name: 'CirculationList' });

  const { createMessage } = useMessage();
  const userStore = useUserStore();
  const activeTab = ref('pending');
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
      width: 150,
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
  const [registerTable, { reload }] = useTable({
    api: getCirculationListApi,
    columns,
    useSearchForm: true,
    formConfig: {
      labelWidth: 100,
      schemas: [
        {
          field: 'bizTitle',
          label: '流程标题',
          component: 'Input',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请输入流程标题',
          },
        },
        {
          field: 'circulateTime',
          label: '传阅时间',
          component: 'DatePicker',
          colProps: { span: 6 },
          componentProps: {
            format: 'YYYY-MM-DD',
            valueFormat: 'YYYY-MM-DD',
            placeholder: '请选择传阅时间',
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
            showSearch: true,
            filterOption: (input: string, option: any) => {
              return option.label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
            },
          },
        },
        {
          field: 'circulateUserName',
          label: '发起传阅人',
          component: 'Input',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请输入发起传阅人',
          },
        },
        {
          field: 'opinions',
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
        },
      ],
    },
    beforeFetch: params => {
      const userInfo = userStore.getUserInfo || {};
      const query: Record<string, any> = {
        userId: userInfo.userId || '',
        status: activeTab.value === 'pending' ? 0 : 1,
      };

      if (params.bizTitle) {
        query.bizTitle = params.bizTitle.trim();
      }
      if (params.circulateUserName) {
        query.circulateUserName = params.circulateUserName.trim();
      }
      if (params.opinions) {
        query.opinions = params.opinions.trim();
      }
      if (params.flowTemplateId) {
        query.flowTemplateId = params.flowTemplateId;
      }
      if (params.needFeedback !== undefined && params.needFeedback !== '') {
        query.needFeedback = params.needFeedback;
      }
      if (params.feedbackStatus !== undefined && params.feedbackStatus !== '') {
        query.feedbackStatus = params.feedbackStatus;
      }

      if (params.circulateTime) {
        query.circulateTime = params.circulateTime;
      }

      return query;
    },
    afterFetch: list => {
      if (!Array.isArray(list)) return [];
      return list.map(item => {
        const needFeedback = Number(item.needFeedback);
        const feedbackStatus = Number(item.feedbackStatus);
        
        // 转换传阅时间：如果是时间戳，转换为 yyyy-MM-DD HH:mm:ss 格式
        let circulationTime = item.circulationTime || item.circulateTime || '';
        if (circulationTime && typeof circulationTime === 'number') {
          circulationTime = dayjs(circulationTime).format('YYYY-MM-DD HH:mm:ss');
        } else if (circulationTime && !isNaN(Number(circulationTime))) {
          circulationTime = dayjs(Number(circulationTime)).format('YYYY-MM-DD HH:mm:ss');
        }
        
        return {
          ...item,
          id: item.id || item.detailId || item.relationId,
          detailId: item.id || item.detailId || item.relationId,
          batchId: item.batchId || item.circulateId || item.bizId,
          flowTitle: item.flowTitle || item.bizTitle || '-',
          flowTemplateName: item.flowTemplateName || item.bizType || item.nodeName || '-',
          initiator: item.initiator || item.circulateUserName || '-',
          initiatorId: item.initiatorId || item.circulateUserId || '',
          circulationTime,
          circulationOpinion: item.circulationOpinion || item.opinions || '',
          needFeedback,
          needFeedbackText: needFeedback === 1 ? '是' : '否',
          feedbackStatus,
          feedbackStatusText: feedbackStatus === 1 ? '已反馈' : '未反馈',
          bizId: item.bizId || '',
          flowId: item.flowId || item.bizId || '',
        };
      });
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
  async function handleView(record: any) {
    // 如果是待阅状态，标记为已读
    if (activeTab.value === 'pending') {
      try {
        const userInfo = userStore.getUserInfo;
        await markCirculationReadApi({
          bizId: record.bizId || record.id,
          userId: userInfo?.userId || '',
          clientType: 'pc',
        });
      } catch (error) {
        console.error('标记已读失败:', error);
      }
    }

    const data = {
      id: record.taskId || record.detailId || record.id,
      flowId: record.flowId || record.bizId,
      opType: '0',
      taskId: record.taskId,
      taskNodeId: record.taskNodeId,
    };
    openFlowParser(true, data);
  }

  // 反馈
  function handleFeedback(record: any) {
    openFeedbackModal(true, {
      detailId: record.detailId || record.id,
      bizId: record.batchId || record.bizId || record.id,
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
        receiverId: data.receiverId,
        receiverName: data.receiverName,
        feedbackUserId: userInfo.userId || '',
        feedbackUserName: userInfo.userName || '',
        feedbackContent: data.feedbackContent,
        feedbackSource: 'manual',
        attachment: data.attachment || '',
        attachmentInfo: data.attachmentInfo || '',
      };

      await submitFeedbackApi(data.detailId || data.bizId, feedbackData);
      createMessage.success('反馈成功');
      reload();
    } catch (error) {
      console.error('反馈失败:', error);
      createMessage.error('反馈失败');
    }
  }
</script>

<style lang="less" scoped>
  ::v-deep .zhpt-basic-popup {
    top: 0;
  }
  .circulation-list-container {

    :deep(.circulation-tabs) {
      .ant-tabs-nav {
        margin-bottom: 0;
      }
    }
  }
</style>
