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
            ]" />
        </template>
      </template>
    </BasicTable>

    <!-- 传阅记录弹窗 -->
    <CirculationSendModal @register="registerCirculationModal" @success="handleCirculationSuccess" />

    <!-- 反馈记录弹窗 -->
    <TrackFeedbackModal @register="registerFeedbackModal" bizTitleLabel="流程标题" :showUnfeedback="true" :getFeedbackListApi="fetchFeedbackList" />

    <!-- 流程详情 -->
    <FlowParser @register="registerFlowParser" @reload="reload" />
  </div>
</template>

<script lang="ts" setup>
  import { BasicTable, useTable, TableAction } from '/@/components/Table';
  import { useModal } from '/@/components/Modal';
  import { usePopup } from '/@/components/Popup';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getCirculationPageApi, getCirculationDetailApi, getCirculationDetailFeedbackApi } from '../../../../api/workFlow/withFlow/circulation';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';
  import CirculationSendModal from '/@/views/workFlow/components/modal/CirculationSendModal.vue';
  import { TrackFeedbackModal } from '/@/components/CommonModal';

  defineOptions({ name: 'CirculationManage' });

  const { createMessage } = useMessage();
  const [registerFlowParser, { openPopup: openFlowParser }] = usePopup();
  const [registerFeedbackModal, { openModal: openFeedbackModal }] = useModal();
  const [registerCirculationModal, { openModal: openCirculationModal }] = useModal();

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
          field: 'bizTitle',
          label: '流程标题',
          component: 'Input',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请输入流程标题',
          },
        },
        {
          field: 'bizType',
          label: '所属流程',
          component: 'Input',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请输入所属流程',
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
              { fullName: '是', id: 1 },
              { fullName: '否', id: 0 },
            ],
          },
        },
      ],
    },
    beforeFetch: params => {
      const query: Record<string, any> = {};
      if (params.bizTitle) query.bizTitle = params.bizTitle.trim();
      if (params.bizType) query.bizType = params.bizType.trim();
      if (params.opinions) query.opinions = params.opinions.trim();
      if (params.needFeedback !== undefined && params.needFeedback !== '') {
        query.needFeedback = params.needFeedback;
      }
      // 添加分页参数
      if (params.pageSize) query.pageSize = params.pageSize;
      if (params.currentPage) query.currentPage = params.currentPage;
      return query;
    },
    afterFetch: list => {
      if (!Array.isArray(list)) return [];
      return list.map(item => {
        const needFeedback = Number(item.needFeedback);
        return {
          ...item,
          id: item.id || item.batchId,
          batchId: item.batchId || item.id,
          flowTitle: item.flowTitle || item.bizTitle || '-',
          flowTemplateName: item.flowTemplateName || item.bizType || '-',
          initiator: item.initiator || item.circulateUserName || '-',
          initiatorId: item.initiatorId || item.circulateUserId || '',
          circulationOpinion: item.circulationOpinion || item.opinions || '',
          needFeedback,
          needFeedbackText: needFeedback === 1 ? '是' : '否',
          bizId: item.bizId || '',
          bizType: item.bizType || '',
          flowId: item.flowId || item.bizId || '', // 添加 flowId 字段
          taskId: item.bizId || '',
          taskNodeId: item.bizId || '',
          nodeCode: item.nodeCode || '',
          nodeName: item.nodeName || '',
        };
      });
    },
    immediate: true,
    showIndexColumn: false,
    rowKey: 'id',
    bordered: true,
  });

  // 查看流程详情
  function handleView(record: any) {
    // 打开流程详情页面
    const data = {
      id: record.bizId || record.id,
      flowId: record.flowId,
      opType: '0', // 0 表示查看详情
      taskId: record.taskId,
      taskNodeId: record.taskNodeId,
    };
    openFlowParser(true, data);
  }

  // 传阅记录
  function handleCirculationRecord(record: any) {
    // 优先使用 id，因为 batchId 可能为 null
    const batchId = record.id || record.batchId || record.bizId;

    if (!batchId) {
      createMessage.warning('缺少传阅批次ID，无法查询记录');
      return;
    }

    // 打开传阅记录弹窗，使用 CirculationSendModal 组件
    openCirculationModal(true, {
      bizType: record.bizType || record.flowTemplateName || 'workflow',
      bizId: record.bizId || batchId,
      bizTitle: record.flowTitle || record.bizTitle || '-',
      flowId: record.flowId || record.bizId || batchId,
      nodeCode: record.nodeCode || '',
      nodeName: record.nodeName || '',
      circulationOpinion: record.circulationOpinion || '',
      needFeedback: record.needFeedback ?? 1,
    });
  }

  // 传阅成功回调
  function handleCirculationSuccess() {
    createMessage.success('操作成功');
    reload();
  }

  // 反馈记录
  function handleFeedbackRecord(record: any) {
    // 优先使用 id，因为 batchId 可能为 null
    const batchId = record.id || record.batchId || record.bizId;

    if (!batchId) {
      createMessage.warning('缺少传阅批次ID，无法查询反馈记录');
      return;
    }

    openFeedbackModal(true, {
      bizId: batchId,
      bizTitle: record.flowTitle,
    });
  }

  const fetchFeedbackList = async (batchId: string) => {
    if (!batchId) return [];
    try {
      const detailRes = await getCirculationDetailApi(batchId);
      const detail = detailRes?.data || detailRes || {};
      const receivers = Array.isArray(detail.receivers) ? detail.receivers : [];

      const feedbackLists = await Promise.all(
        receivers.map(async receiver => {
          const detailId = receiver.detailId || receiver.id;
          if (!detailId) return [];
          try {
            const feedbackRes = await getCirculationDetailFeedbackApi(detailId);
            const rawList = feedbackRes?.data?.list || feedbackRes?.data || feedbackRes || [];
            const list = Array.isArray(rawList) ? rawList : [];
            return list.map((item, index) => ({
              ...item,
              id: item.id || `${detailId}-${index}`,
              receiverName: item.receiverName || receiver.userName || receiver.realName || '-',
              feedbackUserName: item.feedbackUserName || item.receiverName || receiver.userName || '-',
              feedbackContent: item.feedbackContent || '',
              feedbackTime: item.feedbackTime || '',
              confirmed: item.confirmed,
              detailId,
            }));
          } catch (error) {
            console.error('加载反馈记录失败:', error);
            return [];
          }
        }),
      );

      return feedbackLists.flat();
    } catch (error) {
      console.error('加载反馈详情失败:', error);
      createMessage.error('加载反馈记录失败');
      return [];
    }
  };
</script>

<style lang="less" scoped>
  ::v-deep .zhpt-basic-popup {
    top: 0;
  }
  .circulation-manage-container {
    padding: 16px;
  }
</style>
