<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <div class="table-header-wrapper">
            <!-- 操作按钮 -->
            <div class="action-buttons">
              <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd()">考勤上报</a-button>
              <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAddSupplement()">考勤补报</a-button>
              <a-button type="primary" ghost preIcon="icon-zhpt icon-zhpt-archive" @click="handleArchive" :disabled="!canArchive">归档</a-button>
            </div>

            <!-- Tab栏导航 -->
            <div class="tab-navigation">
              <a-tabs v-model:activeKey="activeTab" @change="handleTabChange" class="receipt-tabs" size="small"
                >{{ attendanceFlowStatusOptions }}112233
                <a-tab-pane v-if="showManagementTab" key="published" tab="月考勤管理" />
                <a-tab-pane key="pending" tab="待办列表" />
                <a-tab-pane key="completed" tab="已办列表" />
                <a-tab-pane key="myDrafts" tab="我的发起" />
              </a-tabs>
            </div>
          </div>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'docTitle' && activeTab === 'published'">
            <a style="color: #1890ff; cursor: pointer" @click="handleView(record)">{{ record.docTitle || '-' }}</a>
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
    <FormStandalone @register="registerFormStandalone" @success="reload" />
    <FlowParser @register="registerFlowParser" @reload="reload" />
    <RegistrationMethodModal @register="registerMethodModal" @select="handleMethodSelect" />
    <ArchiveModal doc-type="RECEIVE" @register="registerArchiveModal" @confirm="handleArchiveConfirm" />
    <!-- 初始化表单弹窗 -->
    <BasicModal
      @register="registerInitModal"
      :title="isSupplement ? '考勤补报 - 选择考勤组和日期' : '考勤上报 - 选择考勤组和日期'"
      :width="600"
      @ok="handleInitSubmit"
      :maskClosable="false"
      :closable="false">
      <BasicForm @register="registerInitForm" />
    </BasicModal>
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted, h, nextTick } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { FormSchema, BasicForm, useForm } from '/@/components/Form';
  import { usePopup } from '/@/components/Popup';
  import { useModal, BasicModal } from '/@/components/Modal';
  import { useUserStore } from '/@/store/modules/user';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useDefineSetting } from '/@/hooks/setting/useDefineSetting';
  import { archiveReceiptApi, revokeReceiptApi, getReceiptInfoApi } from '../../../../api/pub/document/receipt';
  import { getDictionaryDataSelector } from '../../../../api/systemData/dictionary';
  import { getFlowBeforeList } from '/@/api/workFlow/flowBefore';
  import { getFlowLaunchList, delFlowLaunch } from '/@/api/workFlow/flowLaunch';
  import {
    getAttendanceMonthlyList,
    getAttendanceList,
    getMemberList,
    getTimeConfig,
    getGroupDetail,
    checkHasReport,
    deleteAttendance,
  } from '/@/api/hr/attendance';
  import { upload } from '/@/api/common';
  import { defHttp } from '/@/utils/http/axios';
  import FormStandalone from './FormStandalone.vue';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';
  import RegistrationMethodModal from './RegistrationMethodModal.vue';
  import ArchiveModal from '/@/views/workFlow/components/modal/ArchiveModal.vue';

  defineOptions({ name: 'ReceiptManagement' });

  const route = useRoute();
  const router = useRouter();
  const userStore = useUserStore();
  const { createMessage } = useMessage();
  const { flowStatusList, getUrgentText } = useDefineSetting();

  const [registerFormStandalone, { openPopup: openFormStandalone }] = usePopup();
  const [registerFlowParser, { openPopup: openFlowParser }] = usePopup();
  const [registerMethodModal, { openModal: openMethodModal }] = useModal();
  const [registerArchiveModal, { openModal: openArchiveModal, setModalProps: setArchiveModalProps }] = useModal();

  // 是否是补报模式
  const isSupplement = ref(false);

  // 初始化表单弹窗
  const [registerInitModal, { setModalProps: setInitModalProps, openModal: openInitModal, closeModal: closeInitModal }] = useModal();
  const initSchemas = getInitFormSchemas();
  const [registerInitForm, { validate, updateSchema, setFieldsValue, getFieldsValue }] = useForm({
    labelWidth: 120,
    schemas: initSchemas,
    showActionButtonGroup: false,
    baseColProps: { span: 24 },
  });
  console.log('[初始化] useForm 创建完成');

  // 考勤组列表缓存
  const groupList = ref<any[]>([]);

  // 考勤期限配置缓存（避免重复请求）
  const timeConfigRef = ref<any | null>(null);

  // 收文登记流程模板ID（考勤收文）
  const RECEIPT_TEMPLATE_ID = '762950882445793029';
  // 收文登记流程ID（从API动态获取）
  const RECEIPT_FLOW_ID = ref('');

  const selectedRowKeys = ref<string[]>([]);
  const selectedRows = ref<any[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);
  const canArchive = computed(() => {
    // 仅允许单选且未归档时可归档
    if (selectedRowKeys.value.length !== 1) return false;
    const row = selectedRows.value[0];
    if (!row) return false;
    // 管理列表使用 isArchive: 1=已归档, 2=未归档（或后端定义）
    if (activeTab.value === 'published') {
      return row.isArchive !== 1 && row.isArchive !== true;
    }
    // 其他tab可按需禁止归档，这里默认允许（若后续不需要，可直接 return false）
    return true;
  });

  // 将考勤时间戳或字符串格式化为 yyyy-MM
  function formatAttendanceMonth(value: any): string {
    if (value === null || value === undefined || value === '') return '-';
    let ts: number;
    if (typeof value === 'number') {
      ts = value;
    } else {
      ts = Number(value);
    }
    if (Number.isNaN(ts)) return String(value);
    const date = new Date(ts);
    if (Number.isNaN(date.getTime())) return String(value);
    const year = date.getFullYear();
    const monthStr = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}-${monthStr}`;
  }

  // 判断是否显示"收文管理"标签页
  // 只有当 programId 为 fe2b1ff9-359f-e6e8-def1-ab13eaf70928 时才显示
  const showManagementTab = computed(() => {
    const programId = route.query.programId as string;
    // return programId === 'fe2b1ff9-359f-e6e8-def1-ab13eaf70928';
    return true;
  });

  // 当前激活的tab
  // 如果不显示管理标签页，默认显示待办列表
  const activeTab = ref<string>(showManagementTab.value ? 'published' : 'pending');

  // 获取流程状态文本
  function getFlowStatusText(value: number) {
    const status = flowStatusList.find(item => item.id === value);
    return status ? status.fullName : '-';
  }

  // 获取任务状态文本 (根据实际业务需求定义)
  function getTaskStatusText(value: string | number) {
    const taskStatusMap = {
      0: '待处理',
      1: '处理中',
      2: '已完成',
      3: '已退回',
    };
    return taskStatusMap[value] || value || '-';
  }

  // 判断当前记录是否允许删除：仅当 flowStatus 等于 0（字符串或数字）时允许
  function canDeleteByFlowStatus(record: any): boolean {
    const status = record?.flowStatus ?? record?.applyStatus ?? record?.status ?? record?.docStatus;
    if (status === undefined || status === null) return false;
    return String(status) === '0';
  }

  // 字典数据
  const dictOptions = ref<{
    urgentOptions: any[];
    securityOptions: any[];
    typeOptions: any[];
    docStatusOptions: any[];
    fromUnitOptions: any[];
    attendanceFlowStatusOptions: any[];
  }>({
    urgentOptions: [],
    securityOptions: [],
    typeOptions: [],
    docStatusOptions: [],
    fromUnitOptions: [],
    attendanceFlowStatusOptions: [],
  });

  // 加载字典数据
  async function loadDictData() {
    try {
      const [urgentRes, securityRes, typeRes, docStatusRes, fromUnitRes, attendanceFlowStatusRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocStatus'),
        getDictionaryDataSelector('OaDocFromUnit'),
        getDictionaryDataSelector('attendanceFlowStatus'),
      ]);

      dictOptions.value = {
        urgentOptions: urgentRes?.data?.list?.map((item: any) => ({ enCode: item.enCode, fullName: item.fullName })) || [],
        securityOptions: securityRes?.data?.list?.map((item: any) => ({ enCode: item.enCode, fullName: item.fullName })) || [],
        typeOptions: typeRes?.data?.list?.map((item: any) => ({ enCode: item.enCode, fullName: item.fullName })) || [],
        docStatusOptions: docStatusRes?.data?.list?.map((item: any) => ({ enCode: item.enCode, fullName: item.fullName })) || [],
        fromUnitOptions: fromUnitRes?.data?.list?.map((item: any) => ({ enCode: item.enCode, fullName: item.fullName })) || [],
        attendanceFlowStatusOptions: attendanceFlowStatusRes?.data?.list?.map((item: any) => ({ enCode: item.enCode, fullName: item.fullName })) || [],
      };

      console.log('字典数据加载成功:', dictOptions.value);
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  // 加载收文流程ID
  async function loadReceiptFlowId() {
    try {
      const res = await defHttp.get({
        url: `/api/workflow/Engine/flowTemplate/FlowJsonList/${RECEIPT_TEMPLATE_ID}`,
      });

      if (res && res.data && res.data.length > 0) {
        RECEIPT_FLOW_ID.value = res.data[0].id;
        console.log('收文流程ID加载成功:', RECEIPT_FLOW_ID.value);
      } else {
        console.warn('未获取到收文流程ID');
      }
    } catch (error) {
      console.error('加载收文流程ID失败:', error);
    }
  }

  // 组件挂载时加载字典数据和流程ID
  onMounted(() => {
    loadDictData();
    loadReceiptFlowId();
  });

  // 动态计算表格列配置
  const columns = computed((): BasicColumn[] => {
    // 根据当前tab返回不同的列配置
    switch (activeTab.value) {
      case 'pending':
        // 待办列表的列配置（参考 flowTodo）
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
              // 检查是否有办理期限，如果有则添加【限时办结】标签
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
              // 根据紧急程度进行标红显示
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
        // 已办列表的列配置（参考 flowDone）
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
        // 我的发起列表的列配置（参考 flowLaunch）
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
        // 考勤收文管理（默认）的列配置
        return [
          {
            title: '考勤年月',
            dataIndex: 'attendanceDate',
            width: 150,
            customRender: ({ text }) => formatAttendanceMonth(text),
          },
          { title: '考勤组', dataIndex: 'groupName', width: 150 },
          { title: '上报人', dataIndex: 'creatorUser', width: 120 },
          {
            title: '创建时间',
            dataIndex: 'creatorTime',
            width: 180,
            customRender: ({ text }) => {
              if (!text) return '-';
              const date = typeof text === 'number' ? new Date(text) : new Date(text);
              if (isNaN(date.getTime())) return text;
              return date.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
              });
            },
          },
          {
            title: '最后修改时间',
            dataIndex: 'lastModifyTime',
            width: 180,
            customRender: ({ text }) => {
              if (!text) return '-';
              const date = typeof text === 'number' ? new Date(text) : new Date(text);
              if (isNaN(date.getTime())) return text;
              return date.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
              });
            },
          },
          {
            title: '考勤上报状态',
            dataIndex: 'flowStatus',
            width: 120,
            customRender: ({ text }) => {
              if (!text && text !== 0) return '-';
              const statusValue = String(text);
              const option = dictOptions.value.attendanceFlowStatusOptions.find((opt: any) => opt.enCode === statusValue);
              return option ? option.fullName : '-';
            },
          },
          {
            title: '流程状态',
            dataIndex: 'docStatus',
            width: 120,
            customRender: ({ text }) => {
              const map = {
                0: '草稿',
                1: '提交',
                2: '审核',
                3: '不通过',
                4: '通过',
              } as Record<number, string>;
              const key = Number(text);
              return map[key] || '-';
            },
          },
        ];
    }
  });

  const searchFormSchema: FormSchema[] = [
    {
      field: 'attendanceDate',
      label: '考勤年月',
      component: 'DatePicker',
      colProps: { span: 6 },
      componentProps: {
        picker: 'month',
        format: 'YYYY-MM',
        valueFormat: 'YYYY-MM',
        placeholder: '请选择考勤年月',
      },
    },
    { field: 'groupName', label: '考勤组', component: 'Input', colProps: { span: 6 } },
    { field: 'creatorUser', label: '上报人', component: 'Input', colProps: { span: 6 } },
  ];

  // 根据tab动态选择API
  const getApiByTab = params => {
    switch (activeTab.value) {
      case 'pending':
        // 待办列表使用 flowBefore API (category: 1)
        return getFlowBeforeList({ ...params, category: 1, templateId: RECEIPT_TEMPLATE_ID });
      case 'completed':
        // 已办列表使用 flowBefore API (category: 2)
        return getFlowBeforeList({ ...params, category: 2, templateId: RECEIPT_TEMPLATE_ID });
      case 'myDrafts':
        // 我的发起使用 flowLaunch API
        return getFlowLaunchList({ ...params, templateId: RECEIPT_TEMPLATE_ID });
      default:
        // 考勤收文管理使用考勤月报列表接口
        return getAttendanceMonthlyList(params);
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
    rowSelection: {
      type: 'checkbox',
      onChange: (keys: string[], rows: any[]) => {
        selectedRowKeys.value = keys;
        selectedRows.value = rows || [];
      },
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
          // 根据不同tab调用不同的查看方法
          switch (activeTab.value) {
            case 'pending':
              // 待办列表：执行审批
              handleFlowDetail(record, 1);
              break;
            case 'completed':
              // 已办列表：查看详情
              handleFlowDetail(record, 2);
              break;
            case 'myDrafts':
              // 我的发起：查看详情
              handleMyDraftDetail(record);
              break;
            default:
              // 收文管理：查看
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
          // 紧急程度转换
          if (record.flowUrgent !== undefined) {
            record.flowUrgent = getUrgentText(record.flowUrgent);
          }
          // 流程状态转换（仅对待办和已办列表）
          // 我的发起列表的 status 保留原始数值，用于模板中的判断逻辑
          if (activeTab.value !== 'myDrafts' && record.status !== undefined) {
            record.status = getFlowStatusText(record.status);
          }
          // 任务状态转换（仅已办列表）
          if (activeTab.value === 'completed' && record.taskStatus !== undefined) {
            record.taskStatus = getTaskStatusText(record.taskStatus);
          }
          return record;
        });
      }

      // 对收文管理列表进行字典转换
      if (activeTab.value === 'published') {
        return data.map(record => {
          // 来文单位转换
          if (record.docFromCompany) {
            const fromUnitOption = dictOptions.value.fromUnitOptions.find(opt => opt.enCode === record.docFromCompany);
            record.docFromCompany = fromUnitOption?.fullName || record.docFromCompany;
          }

          // 公文类型转换（docClass 是 ID，需要转换为名称）
          if (record.docClass) {
            const typeOption = dictOptions.value.typeOptions.find(opt => opt.enCode === record.docClass);
            record.docClass = typeOption?.fullName || record.docClass;
          }

          // 紧急程度转换
          if (record.docUrgent) {
            const urgentOption = dictOptions.value.urgentOptions.find(opt => opt.enCode === record.docUrgent);
            record.docUrgent = urgentOption?.fullName || record.docUrgent;
          }

          // 密级转换
          if (record.docSecurity) {
            const securityOption = dictOptions.value.securityOptions.find(opt => opt.enCode === record.docSecurity);
            record.docSecurity = securityOption?.fullName || record.docSecurity;
          }

          // 文档状态转换
          if (record.docStatus !== undefined && record.docStatus !== null) {
            const docStatusOption = dictOptions.value.docStatusOptions.find(opt => opt.enCode === record.docStatus);
            record.docStatus = docStatusOption?.fullName || record.docStatus;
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
        // 待办列表的操作按钮（参考 flowTodo）
        actions.push({
          label: '审批',
          onClick: () => handleFlowDetail(record, 1), // opType: 1 表示待办
        });
        break;

      case 'completed':
        // 已办列表的操作按钮（参考 flowDone）
        actions.push({
          label: '详情',
          onClick: () => handleFlowDetail(record, 2), // opType: 2 表示已办
        });
        break;

      case 'myDrafts':
        // 我的发起列表的操作按钮（参考 flowLaunch）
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
        );

        // 只有草稿状态才可以编辑和删除
        // if (record.flowStatus === 0) {
        actions.push(
          {
            label: '编辑',
            disabled: !canDeleteByFlowStatus(record),
            onClick: () => handleEdit(record),
          },
          {
            label: '删除',
            color: 'error',
            disabled: !canDeleteByFlowStatus(record),
            popConfirm: {
              title: '是否确认删除',
              confirm: () => handleDelete(record),
            },
          },
        );
        // }

        // 已提交但未通过的可以撤回
        if ((record.flowStatus === 1 || record.flowStatus === 2) && activeTab.value != 'published') {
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

  async function handleAdd() {
    isSupplement.value = false;
    await openInitForm();
  }

  async function handleAddSupplement() {
    isSupplement.value = true;
    await openInitForm();
  }

  async function openInitForm() {
    // 先加载考勤组数据
    let options: any[] = [];
    try {
      const res = await getAttendanceList();

      if (res.data && res.data.list) {
        groupList.value = res.data.list;

        options = res.data.list.map((item: any) => ({
          label: item.groupName,
          value: item.id,
        }));
      } else {
        console.warn('[openInitForm] getAttendanceList 返回数据为空:', { data: res.data });
      }
    } catch (error) {
      console.error('[openInitForm] 获取考勤组列表失败:', error);
      createMessage.error('获取考勤组列表失败');
    }

    // 先打开弹窗，让表单渲染
    openInitModal();

    // 等待弹窗和表单渲染完成后再更新 schema
    await nextTick();

    // 再等待一下确保表单完全渲染
    await new Promise(resolve => setTimeout(resolve, 100));

    // 计算当前月份，格式为 YYYY-MM
    const now = new Date();
    const year = now.getFullYear();
    const month = Number(now.getMonth() + 1);
    const currentMonth = `${year}-${String(month).padStart(2, '0')}`;

    // 默认考勤月份（根据考勤期限配置计算），仅正常上报时计算
    let attendanceDefaultMonth = currentMonth;
    if (!isSupplement.value) {
      try {
        const timeConfigRes = await getTimeConfig();
        const timeConfig = timeConfigRes.data;
        timeConfigRef.value = timeConfig;

        // 仅在启用时根据配置计算考勤期
        if (timeConfig.enable === 1) {
          const today = now;
          const currentYear = today.getFullYear();
          const currentMonthNum = today.getMonth() + 1;
          const currentDay = today.getDate();

          // 计算开始日期
          let startYear = currentYear;
          let startMonth = currentMonthNum;
          if (timeConfig.startTimeType === 2) {
            // 下月
            startMonth = currentMonthNum + 1;
            if (startMonth > 12) {
              startMonth = 1;
              startYear = currentYear + 1;
            }
          }
          const startDate = new Date(startYear, startMonth - 1, timeConfig.startTimeDay);
          startDate.setHours(0, 0, 0, 0);

          // 计算结束日期
          let endYear = currentYear;
          let endMonth = currentMonthNum;
          if (timeConfig.endTimeType === 2) {
            // 下月
            endMonth = currentMonthNum + 1;
            if (endMonth > 12) {
              endMonth = 1;
              endYear = currentYear + 1;
            }
          }
          const endDate = new Date(endYear, endMonth - 1, timeConfig.endTimeDay);
          endDate.setHours(0, 0, 0, 0);

          // 今日
          const todayDate = new Date(currentYear, currentMonthNum - 1, currentDay);
          todayDate.setHours(0, 0, 0, 0);

          const todayTimestamp = todayDate.getTime();
          const startTimestamp = startDate.getTime();
          const endTimestamp = endDate.getTime();

          // 规则：
          // - 如果今天 <= 本次考勤期开始日，则视为上一考勤月
          // - 否则视为当前月份
          if (todayTimestamp <= startTimestamp) {
            let prevYear = year;
            let prevMonth = month - 1;
            if (prevMonth < 1) {
              prevMonth = 12;
              prevYear -= 1;
            }
            attendanceDefaultMonth = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
          } else {
            attendanceDefaultMonth = currentMonth;
          }
        } else {
          attendanceDefaultMonth = currentMonth;
        }
      } catch (error) {
        console.error('[openInitForm] 获取考勤期限配置失败:', error);
        attendanceDefaultMonth = currentMonth;
      }
    }

    // 计算可选月份范围（补报时使用）
    // 规则：只能选择“今年且早于本月”的月份（动态按当前年份计算）
    const monthOptions: { label: string; value: string }[] = [];
    for (let m = 1; m < month; m++) {
      const monthStr = String(m).padStart(2, '0');
      const value = `${year}-${monthStr}`;
      monthOptions.push({
        label: `${year}年${m}月`,
        value,
      });
    }

    // 更新考勤组选项
    if (options.length > 0) {
      try {
        await updateSchema({
          field: 'groupId',
          componentProps: {
            placeholder: '请选择考勤组',
            showSearch: true,
            fieldNames: { label: 'label', value: 'value' },
            options: options,
          },
        });
      } catch (error) {
        console.error('[openInitForm] updateSchema 调用失败:', error);
      }
    }

    // 更新考勤日期字段
    try {
      if (isSupplement.value) {
        // 补报：使用下拉选择，可选之前的月份（可选）
        await updateSchema({
          field: 'attendanceDate',
          componentProps: {
            placeholder: '请选择考勤日期',
            showSearch: true,
            fieldNames: { label: 'label', value: 'value' },
            options: monthOptions,
            disabled: false,
          },
          defaultValue: undefined,
        });
        await setFieldsValue({ attendanceDate: undefined });
      } else {
        // 正常上报：使用下拉框，但禁用，仅显示根据考勤配置计算出的考勤月份
        await updateSchema({
          field: 'attendanceDate',
          componentProps: {
            placeholder: '考勤日期',
            showSearch: true,
            fieldNames: { label: 'label', value: 'value' },
            options: [
              {
                label: attendanceDefaultMonth,
                value: attendanceDefaultMonth,
              },
            ],
            disabled: true,
          },
          defaultValue: attendanceDefaultMonth,
        });
        await setFieldsValue({ attendanceDate: attendanceDefaultMonth });
      }
      const formValues = getFieldsValue ? getFieldsValue() : {};
      console.debug(
        '[openInitForm][debug] 设定考勤日期值:',
        isSupplement.value ? '可选' : attendanceDefaultMonth,
        '表单当前值:',
        formValues.attendanceDate,
        '完整表单:',
        formValues,
      );
    } catch (error) {
      console.error('[openInitForm][debug] 设置考勤日期失败:', error);
    }
  }

  // 初始化表单配置（attendanceDate 统一使用 Select，具体可选/禁用逻辑在 openInitForm 中处理）
  function getInitFormSchemas(): FormSchema[] {
    const schemas: FormSchema[] = [
      {
        field: 'groupId',
        label: '考勤组',
        component: 'Select',
        componentProps: {
          placeholder: '请选择考勤组',
          showSearch: true,
          fieldNames: { label: 'label', value: 'value' },
          options: [],
        },
        required: true,
      },
      {
        field: 'attendanceDate',
        label: '考勤日期',
        component: 'Select',
        componentProps: {
          placeholder: '请选择考勤日期',
          showSearch: true,
          fieldNames: { label: 'label', value: 'value' },
          options: [],
          disabled: false,
        },
        defaultValue: undefined,
        required: true,
      },
    ];
    console.debug('[initForm][debug] 初始化表单 schema:', schemas);
    return schemas;
  }

  // 处理初始化表单提交
  async function handleInitSubmit() {
    try {
      const values = await validate();
      if (!values) return;

      const { groupId, attendanceDate: formAttendanceDate } = values;

      // 默认使用表单中的考勤日期（文本框显示当前月份），如果为空则按当前时间计算
      let attendanceDate: string = formAttendanceDate;
      if (!attendanceDate) {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        attendanceDate = `${year}-${month}`;
      }

      // 从缓存中找到对应的考勤组信息
      const selectedGroup = groupList.value.find((item: any) => item.id === groupId);
      if (!selectedGroup) {
        createMessage.error('未找到选中的考勤组信息');
        return;
      }

      const groupName = selectedGroup.groupName;
      const finalGroupId = selectedGroup.id;

      console.log('选中的考勤组信息:', {
        groupName,
        groupId: finalGroupId,
        attendanceDate,
      });

      setInitModalProps({ confirmLoading: true });

      try {
        // 只有“考勤上报”模式才进行各种校验；补报模式跳过
        if (!isSupplement.value) {
          // 不检查考勤期限配置的补报模式已在外层通过 isSupplement 控制
          if (timeConfigRef.value) {
            const timeConfig = timeConfigRef.value;

            // 检查 enable 字段
            if (timeConfig.enable === 0) {
              createMessage.error('当前考勤未开启');
              setInitModalProps({ confirmLoading: false });
              return;
            }

            // 如果 enable 为 1，继续判断日期范围
            if (timeConfig.enable === 1) {
              const today = new Date();
              const currentYear = today.getFullYear();
              const currentMonth = today.getMonth() + 1; // 月份从 1 开始
              const currentDay = today.getDate();

              // 计算开始日期
              let startYear = currentYear;
              let startMonth = currentMonth;
              if (timeConfig.startTimeType === 2) {
                // 下月
                startMonth = currentMonth + 1;
                if (startMonth > 12) {
                  startMonth = 1;
                  startYear = currentYear + 1;
                }
              }
              const startDate = new Date(startYear, startMonth - 1, timeConfig.startTimeDay);
              startDate.setHours(0, 0, 0, 0);

              // 计算结束日期
              let endYear = currentYear;
              let endMonth = currentMonth;
              if (timeConfig.endTimeType === 2) {
                // 下月
                endMonth = currentMonth + 1;
                if (endMonth > 12) {
                  endMonth = 1;
                  endYear = currentYear + 1;
                }
              }
              const endDate = new Date(endYear, endMonth - 1, timeConfig.endTimeDay);
              endDate.setHours(0, 0, 0, 0);

              // 判断今天是否在范围内（包含边界）
              const todayDate = new Date(currentYear, currentMonth - 1, currentDay);
              todayDate.setHours(0, 0, 0, 0);

              // 比较时间戳（当前未启用具体限制逻辑）
              // const todayTimestamp = todayDate.getTime();
              // const startTimestamp = startDate.getTime();
              // const endTimestamp = endDate.getTime();
            }
          }

          // 先检查该考勤组当月是否已上报（仅上报模式检查，补报模式不检查）
          try {
            const resp = await checkHasReport(finalGroupId, attendanceDate);
            // 接口返回结构示例：{ code: 200, msg: 'Success', data: true/false }
            const hasReported = !!(resp && (resp as any).data);
            console.log('[AttendanceReceipt][checkHasReport]', {
              groupId: finalGroupId,
              month: attendanceDate,
              response: resp,
              hasReported,
            });

            if (hasReported) {
              createMessage.error('该考勤组本月已上报，无需重复上报');
              setInitModalProps({ confirmLoading: false });
              return;
            }
          } catch (error) {
            console.error('检查考勤上报状态失败:', error);
            createMessage.error('检查考勤上报状态失败，请重试');
            setInitModalProps({ confirmLoading: false });
            return;
          }

          // 补报模式不自动加载成员列表，需要用户手动添加
          // 上报模式这里预加载一次成员列表，便于后续表单使用
          await getMemberList(finalGroupId);
        }

        // 检查当前用户是否有权限进入该考勤组（上报和补报模式都需要检查）
        try {
          const groupDetailRes = await getGroupDetail(finalGroupId);
          const groupDetail = groupDetailRes.data;

          // 获取当前登录用户信息
          const currentUser = userStore.getUserInfo;
          const currentUserId = currentUser?.userId;

          if (!currentUserId) {
            createMessage.error('无法获取当前用户信息');
            setInitModalProps({ confirmLoading: false });
            return;
          }

          // 获取考勤员列表（使用 userId 字段）
          const reportList = groupDetail?.reportList || [];
          const reportUserIds = reportList.map((item: any) => item.userId).filter((id: string) => !!id);

          // 检查当前用户ID是否在考勤员列表中
          const hasPermission = reportUserIds.some((id: string) => String(id) === String(currentUserId));

          if (!hasPermission) {
            const errorMsg = isSupplement.value ? '您不是该考勤组的考勤员，无权进行考勤补报' : '您不是该考勤组的考勤员，无权进行考勤上报';
            createMessage.error(errorMsg);
            setInitModalProps({ confirmLoading: false });
            return;
          }
        } catch (error) {
          console.error('获取考勤组详情失败:', error);
          createMessage.error('获取考勤组信息失败，请重试');
          setInitModalProps({ confirmLoading: false });
          return;
        }

        // 存储到 localStorage
        localStorage.setItem('attendanceGroupId', finalGroupId);
        localStorage.setItem('attendanceGroupName', groupName);
        localStorage.setItem('attendanceDate', attendanceDate);
        localStorage.setItem('isSupplement', String(isSupplement.value));

        createMessage.success('初始化成功！');
        closeInitModal();
        // 完成后再调用手工登记
        handleManualRegistration();
      } catch (error) {
        console.error('操作失败:', error);
        createMessage.error('操作失败，请重试');
      }
    } catch (error) {
      console.error('提交失败:', error);
    } finally {
      setInitModalProps({ confirmLoading: false });
    }
  }

  // 处理登记方式选择
  function handleMethodSelect(method: string) {
    console.log('选择的登记方式:', method);

    switch (method) {
      case 'manual':
        // 手工登记：打开工作流表单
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
    // 使用 FlowParser 打开收文登记表单
    const data = {
      flowId: RECEIPT_FLOW_ID.value,
      opType: '-1', // -1 表示新建
    };
    openFlowParser(true, data);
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

        // 验证文件大小(50MB)
        if (file.size > 50 * 1024 * 1024) {
          createMessage.warning('文件大小不能超过50MB');
          return;
        }

        try {
          createMessage.loading({ content: '正在上传文件...', key: 'intelligentUpload', duration: 0 });

          // 使用项目的 upload 接口上传文件
          const uploadRes = await upload(file);

          if (!uploadRes || uploadRes.code !== 200 || !uploadRes.data) {
            throw new Error(uploadRes?.msg || '文件上传失败');
          }

          // 从返回数据中获取文件信息
          const fileData = uploadRes.data;
          const fileId = fileData.fileId || '';
          // 拼接完整文件路径: filePath + fileName
          const fullFilePath = fileData.filePath + fileData.fileName;

          console.log('文件上传成功:', {
            fileId,
            fullFilePath,
            originalName: fileData.originalName,
          });

          // 调用OCR识别接口
          createMessage.loading({ content: '正在智能识别文件内容，请稍候...', key: 'intelligentUpload', duration: 0 });

          const ocrRes = await defHttp.post({
            url: '/ocr-server/ocr/doc',
            data: { filePath: fullFilePath },
          });

          if (!ocrRes || ocrRes.code !== 200 || !ocrRes.data) {
            throw new Error(ocrRes?.msg || 'OCR识别失败');
          }

          createMessage.destroy('intelligentUpload');
          createMessage.success('识别成功，正在填充表单...');

          console.log('OCR识别结果:', ocrRes.data);

          // 打开流程表单，并传递OCR识别的数据
          const data = {
            flowId: RECEIPT_FLOW_ID.value,
            opType: '-1', // -1 表示新建
            ocrData: ocrRes.data, // 传递OCR数据
            uploadedFile: {
              fileId: fileId,
              filePath: fullFilePath,
              fileName: fileData.originalName || file.name,
            },
          };
          openFlowParser(true, data);
        } catch (error: any) {
          createMessage.destroy('intelligentUpload');
          createMessage.error(error.message || '智能识别失败，请重试');
          console.error('智能登记失败:', error);
        }
      };

      // 触发文件选择
      input.click();
    } catch (error) {
      console.error('智能登记功能异常:', error);
      createMessage.error('功能异常，请重试');
    }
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
    // 编辑时也走考勤上报流程：
    // 1. 将考勤组和考勤年月写入 localStorage
    if (record.groupId) {
      localStorage.setItem('attendanceGroupId', record.groupId);
    }
    if (record.groupName) {
      localStorage.setItem('attendanceGroupName', record.groupName);
    }
    if (record.attendanceDate !== undefined && record.attendanceDate !== null) {
      const monthStr = formatAttendanceMonth(record.attendanceDate);
      if (monthStr && monthStr !== '-') {
        localStorage.setItem('attendanceDate', monthStr);
      }
    }
    // 编辑视为正常上报流程，不是补报
    localStorage.setItem('isSupplement', 'false');

    // 2. 通过流程解析器打开当前记录对应的考勤表单（Form.vue），以编辑模式进入
    const data = {
      id: record.id,
      flowId: record.flowId,
      opType: '-1', // -1 表示编辑
    };
    openFlowParser(true, data);
  }

  function handleView(record) {
    // 进入本模块的考勤表单（Form.vue），并将考勤组和考勤年月写入 localStorage
    if (record.groupId) {
      localStorage.setItem('attendanceGroupId', record.groupId);
    }
    if (record.groupName) {
      localStorage.setItem('attendanceGroupName', record.groupName);
    }
    if (record.attendanceDate !== undefined && record.attendanceDate !== null) {
      const monthStr = formatAttendanceMonth(record.attendanceDate);
      if (monthStr && monthStr !== '-') {
        localStorage.setItem('attendanceDate', monthStr);
      }
    }
    // 查看不属于补报，显式标记
    localStorage.setItem('isSupplement', 'false');

    // 使用流程查看模式
    const data = {
      id: record.id,
      flowId: record.flowId,
      opType: '0', // 0 表示查看详情
    };
    openFlowParser(true, data);
  }

  function handleFlowInfo(record) {
    // 查看流程信息（详情模式）
    const data = {
      id: record.id,
      flowId: record.flowId,
      opType: '0', // 0 表示查看详情
    };
    openFlowParser(true, data);

    // const data = {
    //   id: record.id,
    //   flowId: record.flowId,
    //   opType: '0', // 0 表示详情
    //   parentId: record.parentId,
    // };
    // openFlowParser(true, data);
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
      // 调用流程删除 API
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

  async function handleDelete(record) {
    try {
      await deleteAttendance(record.id);
      createMessage.success('删除成功');
      reload();
    } catch (error) {
      createMessage.error('删除失败');
    }
  }

  function handleArchive() {
    if (!hasSelected.value) {
      createMessage.warning('请先选择要归档的数据');
      return;
    }

    // 只支持单个归档
    if (selectedRowKeys.value.length > 1) {
      createMessage.warning('只支持单个归档，请选择一条数据');
      return;
    }

    // 已归档不允许再次归档
    const row = selectedRows.value[0];
    if (row && (row.isArchive === 1 || row.isArchive === true)) {
      createMessage.warning('该记录已归档，无需重复归档');
      return;
    }

    // 打开归档弹窗，传递流程类型为收文
    openArchiveModal(true, {
      flowKey: 'receipt',
      docId: selectedRowKeys.value[0],
    });
  }

  // 处理归档确认
  async function handleArchiveConfirm(archiveData: any) {
    try {
      setArchiveModalProps({ confirmLoading: true });

      // 单个归档：调用收文归档API
      await archiveReceiptApi({
        docId: selectedRowKeys.value[0],
        directoryName: archiveData.archiveDirectory || '', // 归档目录名称
        docArchiveDirectory: archiveData.archiveDirectoryId || '',
        docKeepperiod: archiveData.docKeepperiod || '',
        bakStatus: archiveData.isArchive ? 1 : 2,
        // 新增归档字段
        archiveYear: archiveData.archiveYear || '',
        docCatagory: archiveData.docCatagory || '',
        fileNumber: archiveData.fileNumber || '',
      });

      createMessage.success('归档成功');
      setSelectedRowKeys([]);
      setArchiveModalProps({ confirmLoading: false });

      // 关闭弹窗
      setArchiveModalProps({ visible: false });

      // 重新加载列表
      reload();
    } catch (error) {
      createMessage.error('归档失败');
      setArchiveModalProps({ confirmLoading: false });
      console.error('归档失败:', error);
    }
  }

  // 处理归档点击 - 跳转到知识库
  async function handleArchiveClick(record: any) {
    try {
      // 查询详情获取归档信息
      const response = await getReceiptInfoApi(record.id);
      if (response.code === 200 && response.data) {
        const detail = response.data;

        // 获取归档目录ID
        const archiveDirectoryId = detail.docArchiveDirectory || detail.archiveDirectoryId;

        if (!archiveDirectoryId) {
          createMessage.warning('未找到归档目录信息');
          return;
        }

        // 跳转到知识库页面，传递归档目录ID
        router.push({
          path: '/system/knowledge',
          query: {
            isDept: '2', // 科室资料库
            folderId: archiveDirectoryId, // 归档目录ID
            from: 'receipt', // 标记来源
            docId: record.id, // 文档ID，用于定位具体文档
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
        // 待办列表：使用 flowBefore API (category: 1)
        // API 会在 getApiByTab 中自动切换
        searchParams = {};
        break;
      case 'completed':
        // 已办列表：使用 flowBefore API (category: 2)
        // API 会在 getApiByTab 中自动切换
        searchParams = {};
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
