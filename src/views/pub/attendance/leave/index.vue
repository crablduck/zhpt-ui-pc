<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <div class="table-header-wrapper">
            <!-- 操作按钮 -->
            <div class="action-buttons">
              <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd()">请假申请</a-button>
            </div>

            <!-- Tab栏导航 -->
            <div class="tab-navigation">
              <a-tabs v-model:activeKey="activeTab" @change="handleTabChange" class="leave-tabs" size="small">
                <a-tab-pane key="published" tab="请假管理" />
                <a-tab-pane key="pending" tab="待办列表" />
                <a-tab-pane key="completed" tab="已办列表" />
                <a-tab-pane key="myDrafts" tab="我的发起" />
              </a-tabs>
            </div>
          </div>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'leaveReasonDetail' && activeTab === 'published'">
            <span :title="record.leaveReasonDetail">{{ record.leaveReasonDetail || '-' }}</span>
          </template>
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
          <template v-if="column.key === 'status' && activeTab === 'myDrafts'">
            <a-tag color="processing" v-if="record.status == 1">等待审核</a-tag>
            <a-tag color="success" v-else-if="record.status == 2">审核通过</a-tag>
            <a-tag color="error" v-else-if="record.status == 3">审核退回</a-tag>
            <a-tag v-else-if="record.status == 4 || record.status == 7">流程撤回</a-tag>
            <a-tag v-else-if="record.status == 5">审核终止</a-tag>
            <a-tag color="error" v-else-if="record.status == 6">已被挂起</a-tag>
            <a-tag color="warning" v-else>等待提交</a-tag>
          </template>
          <template v-if="column.key === 'completion' && activeTab === 'myDrafts'">
            <p v-if="record.status == 5 || record.completion == 0">----</p>
            <p v-else-if="record.completion == 100">已完成</p>
            <a-progress :percent="record.completion" size="small" v-else></a-progress>
          </template>
        </template>
      </BasicTable>
    </div>
    <FlowParser @register="registerFlowParser" @reload="reload" />
    <!-- 销假记录弹窗 -->
    <BasicModal @register="registerCancelLeaveModal" title="销假记录" :width="1000" :footer="false">
      <BasicTable @register="registerCancelLeaveTable" style="margin-bottom: 16px">
        <template #bodyCell="{ column, record }">
          <!-- 实际请假天数输入框 -->
          <template v-if="column.dataIndex === 'realDayCount'">
            <a-input-number v-model:value="record.realDayCount" :min="0" :step="0.5" style="width: 100%" size="small" placeholder="请输入" />
          </template>
        </template>
      </BasicTable>
    </BasicModal>
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';
  import { useRoute } from 'vue-router';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { usePopup } from '/@/components/Popup';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { useUserStore } from '/@/store/modules/user';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useDefineSetting } from '/@/hooks/setting/useDefineSetting';
  import { getDictionaryDataSelector } from '../../../../api/systemData/dictionary';
  import { getFlowBeforeList } from '/@/api/workFlow/flowBefore';
  import { getFlowLaunchList, delFlowLaunch } from '/@/api/workFlow/flowLaunch';
  import { defHttp } from '/@/utils/http/axios';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';

  defineOptions({ name: 'LeaveApplyManagement' });

  const route = useRoute();
  const userStore = useUserStore();
  const { createMessage } = useMessage();
  const { flowStatusList, getUrgentText } = useDefineSetting();

  const [registerFlowParser, { openPopup: openFlowParser }] = usePopup();

  // 销假记录弹窗
  const [registerCancelLeaveModal, { openModal: openCancelLeaveModal, setModalProps: setCancelLeaveModalProps }] = useModal();
  const cancelLeaveList = ref<any[]>([]);

  // 请假申请流程模板ID
  const LEAVE_TEMPLATE_ID = '748803913590771973';
  // 请假申请流程ID（从API动态获取）
  const LEAVE_FLOW_ID = ref('');

  const selectedRowKeys = ref<string[]>([]);
  const selectedRows = ref<any[]>([]);

  // 当前激活的tab，默认显示请假管理
  const activeTab = ref<string>('published');

  // 字典选项数据
  const holidayTypeOptions = ref<any[]>([]);

  // 加载字典数据
  async function loadDictData() {
    try {
      const holidayTypeRes = await getDictionaryDataSelector('holidayType');

      holidayTypeOptions.value =
        holidayTypeRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      console.log('字典数据加载成功:', holidayTypeOptions.value);
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  // 加载请假申请流程ID
  async function loadLeaveFlowId() {
    try {
      const res = await defHttp.get({
        url: `/api/workflow/Engine/flowTemplate/FlowJsonList/${LEAVE_TEMPLATE_ID}`,
      });

      if (res && res.data && res.data.length > 0) {
        LEAVE_FLOW_ID.value = res.data[0].id;
        console.log('请假申请流程ID加载成功:', LEAVE_FLOW_ID.value);
      } else {
        console.warn('未获取到请假申请流程ID');
      }
    } catch (error) {
      console.error('加载请假申请流程ID失败:', error);
    }
  }

  // 获取流程状态文本（从字典 flowStatusList 取值，保持与考勤收文页面一致）
  function getFlowStatusText(value: number | string) {
    const status = flowStatusList.find(item => String(item.id) === String(value));
    return status ? status.fullName : '-';
  }

  // 获取请假申请状态文本
  function getDocStatusText(value: number | string) {
    const statusMap: Record<string, string> = {
      '0': '草稿',
      '1': '提交',
      '5': '办结',
    };
    return statusMap[String(value)] || '-';
  }

  // 获取任务状态文本
  function getTaskStatusText(value: string | number) {
    const taskStatusMap: Record<string, string> = {
      '0': '待处理',
      '1': '处理中',
      '2': '已完成',
      '3': '已退回',
    };
    return taskStatusMap[String(value)] || value || '-';
  }

  // 仅当流程状态为草稿（flowStatus/applyStatus/status 等于 0）时允许删除
  function canDeleteByFlowStatus(record: any): boolean {
    const status = record?.flowStatus ?? record?.applyStatus ?? record?.status ?? record?.docStatus;
    if (status === undefined || status === null) return false;
    return String(status) === '0';
  }

  // 仅当请假申请状态为草稿（docStatus 等于 0）时允许编辑
  function canEditByDocStatus(record: any): boolean {
    const docStatus = record?.docStatus;
    if (docStatus === undefined || docStatus === null) return false;
    return String(docStatus) === '0';
  }

  // 动态计算表格列配置
  const columns = computed((): BasicColumn[] => {
    // 根据当前tab返回不同的列配置
    switch (activeTab.value) {
      case 'pending':
        // 待办列表的列配置
        return [
          { title: '流程标题', dataIndex: 'fullName', width: 200 },
          { title: '所属流程', dataIndex: 'flowName', width: 150 },
          { title: '发起时间', dataIndex: 'startTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
          { title: '发起人员', dataIndex: 'userName', width: 120 },
          { title: '当前节点名称', dataIndex: 'nodeName', width: 120 },
          {
            title: '当前运行节点',
            dataIndex: 'thisStep',
            width: 150,
            customRender: ({ text, record }) => {
              const hasTimeLimit = record.timeLimit || record.deadline || record.endTime;
              if (hasTimeLimit) {
                return `${text || '-'} <span style="color: #ff7f00; font-weight: bold;">【限时办结】</span>`;
              }
              return text || '-';
            },
          },
          {
            title: '紧急程度',
            dataIndex: 'flowUrgent',
            width: 100,
            align: 'center',
            customRender: ({ text }) => {
              const urgentText = text || '';
              if (urgentText.includes('特提') || urgentText.includes('特急') || urgentText.includes('加急')) {
                return `<span style="color: #ff4d4f; font-weight: bold;">${urgentText}</span>`;
              }
              return urgentText;
            },
          },
          { title: '流程状态', dataIndex: 'status', width: 120, align: 'center' },
          { title: '接收时间', dataIndex: 'creatorTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
        ];

      case 'completed':
        // 已办列表的列配置
        return [
          { title: '流程标题', dataIndex: 'fullName', width: 200 },
          { title: '所属流程', dataIndex: 'flowName', width: 150 },
          { title: '发起时间', dataIndex: 'startTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
          { title: '发起人员', dataIndex: 'userName', width: 120 },
          { title: '审批节点', dataIndex: 'thisStep', width: 150 },
          { title: '紧急程度', dataIndex: 'flowUrgent', width: 100, align: 'center' },
          { title: '流程状态', dataIndex: 'status', width: 120, align: 'center' },
          { title: '任务状态', dataIndex: 'taskStatus', width: 120, align: 'center' },
          { title: '办理时间', dataIndex: 'creatorTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
        ];

      case 'myDrafts':
        // 我的发起列表的列配置
        return [
          { title: '流程标题', dataIndex: 'fullName', key: 'fullName', width: 200 },
          { title: '所属流程', dataIndex: 'flowName', key: 'flowName', width: 150 },
          { title: '发起时间', dataIndex: 'startTime', key: 'startTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
          { title: '审批节点', dataIndex: 'thisStep', key: 'thisStep', width: 150 },
          { title: '紧急程度', dataIndex: 'flowUrgent', key: 'flowUrgent', width: 100, align: 'center' },
          { title: '流程状态', dataIndex: 'status', key: 'status', width: 120, align: 'center' },
          { title: '流程进度', dataIndex: 'completion', key: 'completion', width: 150 },
        ];

      default:
        // 请假管理（默认）的列配置
        return [
          { title: '姓名', dataIndex: 'applyUser', width: 100 },
          { title: '所在科室', dataIndex: 'applyDept', width: 150 },
          {
            title: '请假类型',
            dataIndex: 'leaveType',
            width: 120,
            customRender: ({ text }) => {
              const option = holidayTypeOptions.value.find(opt => opt.value === text);
              return option?.label || text || '-';
            },
          },
          {
            title: '请假天数',
            dataIndex: 'leaveDayCount',
            width: 100,
            align: 'center',
            customRender: ({ text }) => {
              return text !== undefined && text !== null ? `${text}天` : '-';
            },
          },
          {
            title: '起止日期',
            dataIndex: 'leaveDateRange',
            width: 220,
            customRender: ({ record }) => {
              if (!record.leaveStartTime && !record.leaveEndTime) {
                return '-';
              }
              const formatDate = (date: any) => {
                if (!date) return '';
                const d = new Date(date);
                if (isNaN(d.getTime())) return date;
                const year = d.getFullYear();
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
              };
              const startTime = formatDate(record.leaveStartTime) || '-';
              const startType = mapTimeType(record.startType);
              const endTime = formatDate(record.leaveEndTime) || '-';
              const endType = mapTimeType(record.endType);

              const startPart = startTime !== '-' ? `${startTime}${startType ? ' ' + startType : ''}` : '-';
              const endPart = endTime !== '-' ? `${endTime}${endType ? ' ' + endType : ''}` : '-';

              if (startPart === '-' && endPart === '-') return '-';
              if (startPart === '-') return endPart;
              if (endPart === '-') return startPart;

              return `${startPart} 至 ${endPart}`;
            },
          },
          {
            title: '请假情况说明',
            dataIndex: 'leaveReasonDetail',
            ellipsis: true,
            width: 400,
          },
          {
            title: '请假申请状态',
            dataIndex: 'docStatus',
            width: 120,
            align: 'center',
            customRender: ({ text }) => {
              return getDocStatusText(text);
            },
          },
          {
            title: '流程状态',
            dataIndex: 'applyStatus',
            width: 100,
            align: 'center',
            customRender: ({ text }) => {
              return getFlowStatusText(text);
            },
          },
        ];
    }
  });

  const searchFormSchema: FormSchema[] = [
    { field: 'applyUser', label: '姓名', component: 'Input', colProps: { span: 6 } },
    { field: 'applyDept', label: '所在科室', component: 'Input', colProps: { span: 6 } },
    {
      field: 'leaveType',
      label: '请假类型',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: computed(() => holidayTypeOptions.value),
        fieldNames: { label: 'label', value: 'value' },
        placeholder: '请选择请假类型',
      },
    },
    {
      field: 'leaveDayCount',
      label: '请假天数',
      component: 'InputNumber',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入请假天数',
        min: 0,
        step: 0.5,
      },
    },
  ];

  // 获取请假申请列表API
  async function getLeaveApplyList(params: any) {
    return defHttp.get({
      url: '/api/workflow/Form/LeaveApply/list',
      params,
    });
  }

  // 根据tab动态选择API
  const getApiByTab = params => {
    switch (activeTab.value) {
      case 'pending':
        // 待办列表使用 flowBefore API (category: 1)
        return getFlowBeforeList({ ...params, category: 1, templateId: LEAVE_TEMPLATE_ID });
      case 'completed':
        // 已办列表使用 flowBefore API (category: 2)
        return getFlowBeforeList({ ...params, category: 2, templateId: LEAVE_TEMPLATE_ID });
      case 'myDrafts':
        // 我的发起使用 flowLaunch API
        return getFlowLaunchList({ ...params, templateId: LEAVE_TEMPLATE_ID });
      default:
        // 请假管理使用自定义API
        return getLeaveApplyList(params);
    }
  };

  const [registerTable, { reload, setSelectedRowKeys }] = useTable({
    api: getApiByTab,
    columns,
    useSearchForm: true,
    formConfig: {
      schemas: searchFormSchema,
      labelWidth: 80,
    },
    actionColumn: {
      width: 220,
      title: '操作',
      dataIndex: 'action',
    },
    pagination: {
      current: 1,
      pageSize: 10,
      showSizeChanger: true,
      showQuickJumper: true,
      showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
    },
    customRow: record => {
      return {
        onDblclick: () => {
          switch (activeTab.value) {
            case 'pending':
              handleFlowDetail(record, 1);
              break;
            case 'completed':
              handleFlowDetail(record, 2);
              break;
            case 'myDrafts':
              handleMyDraftDetail(record);
              break;
            default:
              handleView(record);
              break;
          }
        },
        style: { cursor: 'pointer' },
      };
    },
    afterFetch: data => {
      // 对待办、已办和我的发起列表进行字典转换
      if (activeTab.value === 'pending' || activeTab.value === 'completed' || activeTab.value === 'myDrafts') {
        return data.map(record => {
          if (record.flowUrgent !== undefined) {
            record.flowUrgent = getUrgentText(record.flowUrgent);
          }
          if (activeTab.value !== 'myDrafts' && record.status !== undefined) {
            record.status = getFlowStatusText(record.status);
          }
          if (activeTab.value === 'completed' && record.taskStatus !== undefined) {
            record.taskStatus = getTaskStatusText(record.taskStatus);
          }
          return record;
        });
      }

      // 对请假管理列表进行字典转换
      if (activeTab.value === 'published') {
        return data.map(record => {
          // 请假类型转换
          if (record.leaveType) {
            const typeOption = holidayTypeOptions.value.find(opt => opt.value === record.leaveType);
            if (typeOption) {
              record.leaveType = typeOption.label;
            }
          }
          return record;
        });
      }

      return data;
    },
  });

  function getTableActions(record): ActionItem[] {
    const actions: ActionItem[] = [];

    // 根据不同的tab显示不同的操作按钮
    switch (activeTab.value) {
      case 'pending':
        actions.push({
          label: '审批',
          onClick: () => handleFlowDetail(record, 1),
        });
        break;

      case 'completed':
        actions.push({
          label: '详情',
          onClick: () => handleFlowDetail(record, 2),
        });
        break;

      case 'myDrafts':
        actions.push(
          {
            label: '编辑',
            disabled: [1, 2, 4, 5, 6].includes(record.status),
            onClick: () => handleMyDraftEdit(record),
          },
          {
            label: '删除',
            color: 'error',
            disabled: [1, 2, 3, 5, 6].includes(record.status),
            popConfirm: {
              title: '是否确认删除',
              confirm: () => handleMyDraftDelete(record),
            },
          },
          {
            label: '详情',
            disabled: !record.status,
            onClick: () => handleMyDraftDetail(record),
          },
        );
        break;

      default:
        // 请假管理（默认）的操作按钮
        actions.push(
          {
            label: '流程信息',
            onClick: () => handleFlowInfo(record),
          },
          {
            label: '销假记录',
            onClick: () => handleCancelLeaveRecord(record),
          },
          {
            label: '查看',
            onClick: () => handleView(record),
          },
          {
            label: '编辑',
            disabled: !canEditByDocStatus(record),
            onClick: () => handleEdit(record),
          },
          {
            label: '删除',
            color: 'error',
            disabled: !canDeleteByFlowStatus(record),
            popConfirm: {
              title: '是否确认删除该请假申请？',
              confirm: () => handleDelete(record),
            },
          },
        );
        break;
    }

    return actions;
  }

  // 删除请假申请（请假管理 tab）
  async function handleDelete(record) {
    try {
      await defHttp.delete({
        url: `/api/workflow/Form/LeaveApply/${record.id}`,
      });
      createMessage.success('删除成功');
      reload();
    } catch (error) {
      console.error('删除请假申请失败:', error);
      createMessage.error('删除失败');
    }
  }

  function handleAdd() {
    // 直接打开工作流表单，不需要弹窗
    handleManualRegistration();
  }

  // 手工登记处理
  function handleManualRegistration() {
    // 使用 FlowParser 打开请假申请表单
    const data = {
      flowId: LEAVE_FLOW_ID.value,
      opType: '-1', // -1 表示新建
    };
    openFlowParser(true, data);
  }

  function handleEdit(record) {
    // 编辑请假申请
    const data = {
      id: record.id,
      flowId: record.flowId || LEAVE_FLOW_ID.value,
      opType: '-1', // -1 表示编辑
    };
    openFlowParser(true, data);
  }

  function handleView(record) {
    // 查看详情（使用流程表单）
    const data = {
      id: record.id,
      flowId: record.flowId || LEAVE_FLOW_ID.value,
      opType: '0', // 0 表示查看详情
    };
    openFlowParser(true, data);
  }

  function handleFlowInfo(record) {
    // 查看流程信息（详情模式）
    const data = {
      id: record.id,
      flowId: record.flowId || LEAVE_FLOW_ID.value,
      opType: '0', // 0 表示查看详情
    };
    openFlowParser(true, data);
  }

  // 处理流程详情（待办/已办）
  function handleFlowDetail(record, opType) {
    // opType: 1-待办, 2-已办
    const data = {
      id: record.processId,
      flowId: record.flowId,
      opType: opType,
      taskNodeId: record.thisStepId,
      taskId: record.id,
    };
    openFlowParser(true, data);
  }

  // 处理"我的发起"编辑
  function handleMyDraftEdit(record) {
    const data = {
      id: record.id,
      flowId: record.flowId,
      opType: '-1', // -1 表示编辑
      parentId: record.parentId,
    };
    openFlowParser(true, data);
  }

  // 处理"我的发起"删除
  async function handleMyDraftDelete(record) {
    try {
      await delFlowLaunch(record.id);
      createMessage.success('删除成功');
      reload();
    } catch (error) {
      createMessage.error('删除失败');
      console.error('删除流程失败:', error);
    }
  }

  // 处理"我的发起"详情
  function handleMyDraftDetail(record) {
    const data = {
      id: record.id,
      flowId: record.flowId,
      opType: '0', // 0 表示详情
      parentId: record.parentId,
    };
    openFlowParser(true, data);
  }

  // 格式化时间戳为年月日
  function formatTimestampToDate(timestamp: number | string | null | undefined): string {
    if (!timestamp) return '-';
    const ts = typeof timestamp === 'string' ? Number(timestamp) : timestamp;
    if (isNaN(ts)) return '-';
    const date = new Date(ts);
    if (isNaN(date.getTime())) return '-';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // 映射时段类型
  function mapTimeType(type: number | string | null | undefined): string {
    if (type === undefined || type === null) return '';
    const t = typeof type === 'string' ? Number(type) : type;
    const typeMap: Record<number, string> = {
      1: '全天',
      2: '上午',
      3: '下午',
    };
    return typeMap[t] || '';
  }

  // 处理销假记录
  function handleCancelLeaveRecord(record: any) {
    // 获取销假记录列表
    const list = record.cancelLeaveList || [];
    cancelLeaveList.value = list;

    // 设置弹窗标题
    setCancelLeaveModalProps({
      title: `销假记录 - ${record.applyUser || ''}`,
    });

    // 打开弹窗
    openCancelLeaveModal();
  }

  // 销假记录表格列配置
  const cancelLeaveColumns: BasicColumn[] = [
    {
      title: '请假日期',
      dataIndex: 'leaveDateRange',
      width: 220,
      customRender: ({ record }) => {
        const startTime = formatTimestampToDate(record.realLeaveStartTime);
        const startType = mapTimeType(record.startType);
        const endTime = formatTimestampToDate(record.realLeaveEndTime);
        const endType = mapTimeType(record.endType);

        if (startTime === '-' && endTime === '-') return '-';

        const startPart = startTime !== '-' ? `${startTime}${startType ? ' ' + startType : ''}` : '-';
        const endPart = endTime !== '-' ? `${endTime}${endType ? ' ' + endType : ''}` : '-';

        if (startPart === '-' && endPart === '-') return '-';
        if (startPart === '-') return endPart;
        if (endPart === '-') return startPart;

        return `${startPart} - ${endPart}`;
      },
    },
    {
      title: '请假天数',
      dataIndex: 'leaveDayCount',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '提交销假时间',
      dataIndex: 'applyDate',
      width: 150,
      customRender: ({ text }) => {
        return formatTimestampToDate(text);
      },
    },
    {
      title: '销假日期',
      dataIndex: 'cancelDateRange',
      width: 220,
      customRender: ({ record }) => {
        const startTime = formatTimestampToDate(record.cancelStartTime);
        const startType = mapTimeType(record.cancelStartType);
        const endTime = formatTimestampToDate(record.cancelEndTime);
        const endType = mapTimeType(record.cancelEndType);

        if (startTime === '-' && endTime === '-') return '-';

        const startPart = startTime !== '-' ? `${startTime}${startType ? ' ' + startType : ''}` : '-';
        const endPart = endTime !== '-' ? `${endTime}${endType ? ' ' + endType : ''}` : '-';

        if (startPart === '-' && endPart === '-') return '-';
        if (startPart === '-') return endPart;
        if (endPart === '-') return startPart;

        return `${startPart} - ${endPart}`;
      },
    },
    {
      title: '销假天数',
      dataIndex: 'cancelDayCount',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '实际请假天数',
      dataIndex: 'realDayCount',
      width: 120,
      align: 'center',
    },
  ];

  // 销假记录表格
  const [registerCancelLeaveTable] = useTable({
    dataSource: computed(() => cancelLeaveList.value),
    columns: cancelLeaveColumns,
    pagination: false,
    canResize: false,
    showIndexColumn: true,
    indexColumnProps: {
      title: '序号',
      width: 60,
      align: 'center',
    },
  });

  // 处理Tab切换
  function handleTabChange(key: string) {
    console.log('切换到Tab:', key);
    activeTab.value = key;

    // 根据不同的tab类型设置不同的查询参数
    let searchParams: any = {};

    switch (key) {
      case 'published':
        searchParams = { tabType: 'published' };
        break;
      case 'pending':
        searchParams = {};
        break;
      case 'completed':
        searchParams = {};
        break;
      case 'myDrafts':
        const currentUser = userStore.getUserInfo;
        searchParams = { draftUser: currentUser?.userId };
        break;
    }

    // 重新加载数据
    reload({ searchInfo: searchParams });
  }

  // 组件挂载时加载字典数据和流程ID
  onMounted(() => {
    loadDictData();
    loadLeaveFlowId();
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

      .leave-tabs {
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

  :deep(.ant-pagination-options) {
    margin-bottom: 0;
  }

  :deep(.ant-pagination-item) {
    margin-bottom: 0;
  }

  :deep(.ant-table-pagination) {
    margin-bottom: 20px;
  }
</style>
