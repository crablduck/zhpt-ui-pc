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
    <TrackFeedbackModal
      @register="registerFeedbackModal"
      bizTitleLabel="流程标题"
      :showUnfeedback="false"
      :getFeedbackListApi="fetchFeedbackList" />
    
    <!-- 流程详情 -->
    <FlowParser @register="registerFlowParser" @reload="reload" />
  </div>
</template>

<script lang="ts" setup>
  
  import { BasicTable, useTable, TableAction } from '/@/components/Table';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { usePopup } from '/@/components/Popup';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { 
    getCirculationPageApi, 
    getCirculationDetailApi,
    getCirculationRecordApi,
    getCirculationDetailFeedbackApi,
  } from '../../../../api/workFlow/withFlow/circulation';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';
  import { TrackFeedbackModal } from '/@/components/CommonModal';

  defineOptions({ name: 'CirculationManage' });

  const { createMessage } = useMessage();
  const [registerFlowParser, { openPopup: openFlowParser }] = usePopup();
  const [registerFeedbackModal, { openModal: openFeedbackModal }] = useModal();

  // 表格列配置
  const columns = [
    {
      title: '业务标题',
      dataIndex: 'flowTitle',
      width: 300,
    },
    {
      title: '业务类型',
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
          label: '业务标题',
          component: 'Input',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请输入业务标题',
          },
        },
        {
          field: 'bizType',
          label: '业务类型',
          component: 'Input',
          colProps: { span: 6 },
          componentProps: {
            placeholder: '请输入业务类型',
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
      return query;
    },
    afterFetch: list => {
      if (!Array.isArray(list)) return [];
      return list.map(item => {
        const needFeedback = Number(item.needFeedback);
        return {
          ...item,
          id: item.id,
          flowTitle: item.flowTitle || item.bizTitle || '-',
          flowTemplateName: item.flowTemplateName || item.bizType || '-',
          initiator: item.initiator || item.circulateUserName || '-',
          initiatorId: item.initiatorId || item.circulateUserId || '',
          circulationOpinion: item.circulationOpinion || item.opinions || '',
          needFeedback,
          needFeedbackText: needFeedback === 1 ? '是' : '否',
          bizId: item.bizId || '',
        };
      });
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

  // 查看流程详情
  function handleView(record: any) {
    // 打开流程详情页面
    const data = {
      id: record.taskId || record.id,
      flowId: record.bizId,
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
      const detail = res?.data || res || {};
      const receivers = Array.isArray(detail.receivers) ? detail.receivers : [];
      const mapped = receivers.map(item => ({
        ...item,
        id: item.detailId || item.id,
        userName: item.userName || item.receiverName || '-',
        departmentName: item.departmentName || item.deptName || '',
        readTime: item.readTime || '',
        readStatusText: Number(item.status) === 1 ? '已读' : '未读',
      }));
      setCirculationRecordData(mapped);
      openCirculationModal();
    } catch (error) {
      console.error('加载传阅记录失败:', error);
      createMessage.error('加载传阅记录失败');
    }
  }

  // 反馈记录
  function handleFeedbackRecord(record: any) {
    openFeedbackModal(true, {
      bizId: record.id,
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
  .circulation-manage-container {
    padding: 16px;
  }
</style>
