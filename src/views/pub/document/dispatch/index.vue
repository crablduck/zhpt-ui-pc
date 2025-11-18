<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <div class="table-header-wrapper">
            <!-- 操作按钮 -->
            <div class="action-buttons">
              <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd()">起草公文</a-button>
              <a-button type="primary" ghost preIcon="icon-zhpt icon-zhpt-archive" @click="handleArchive" :disabled="!canArchive">归档</a-button>
            </div>

            <!-- Tab栏导航 -->
            <div class="tab-navigation">
              <a-tabs v-model:activeKey="activeTab" @change="handleTabChange" class="dispatch-tabs" size="small">
                <a-tab-pane v-if="showManagementTab" key="published" tab="发文管理" />
                <a-tab-pane key="pending" tab="待办列表" />
                <a-tab-pane key="completed" tab="已办列表" />
                <a-tab-pane key="myDrafts" tab="我的发起" />
              </a-tabs>
            </div>
          </div>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'docTitle' && activeTab === 'published'">
            <a style="color: #1890ff; cursor: pointer;" @click="handleView(record)">{{ record.docTitle || '-' }}</a>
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
    <ArchiveModal doc-type="DISPATCH" @register="registerArchiveModal" @confirm="handleArchiveConfirm" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted, h } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { usePopup } from '/@/components/Popup';
  import { useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useDefineSetting } from '/@/hooks/setting/useDefineSetting';
  import { getDictionaryDataSelector } from '../../../../api/systemData/dictionary';
  import { getDispatchListApi, deleteDispatchApi, archiveDispatchApi, getDispatchInfoApi } from '../../../../api/pub/document/dispatch';
  import { getFlowBeforeList } from '/@/api/workFlow/flowBefore';
  import { getFlowLaunchList, delFlowLaunch } from '/@/api/workFlow/flowLaunch';
  import { defHttp } from '/@/utils/http/axios';
  import FormStandalone from './FormStandalone.vue';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';
  import ArchiveModal from '/@/views/workFlow/components/modal/ArchiveModal.vue';

  defineOptions({ name: 'DispatchManagement' });

  const route = useRoute();
  const router = useRouter();
  const { createMessage } = useMessage();
  const { flowStatusList, getUrgentText } = useDefineSetting();

  const [registerFormStandalone, { openPopup: openFormStandalone }] = usePopup();
  const [registerFlowParser, { openPopup: openFlowParser }] = usePopup();
  const [registerArchiveModal, { openModal: openArchiveModal, setModalProps: setArchiveModalProps }] = useModal();

  // 发文管理流程模板ID
  const DISPATCH_TEMPLATE_ID = '752445186281322245';
  // 发文管理流程ID（从API动态获取）
  const DISPATCH_FLOW_ID = ref('');

  const selectedRowKeys = ref<string[]>([]);
  const selectedRows = ref<any[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);
  const canArchive = computed(() => {
    // 仅允许单选且未归档时可归档
    if (selectedRowKeys.value.length !== 1) return false;
    const row = selectedRows.value[0];
    if (!row) return false;
    // 管理列表字段为 hasArchived: boolean
    if (activeTab.value === 'published') {
      return row.hasArchived !== 1;
    }
    // 其他tab默认允许（如不需要支持，可改为 return false）
    return true;
  });

  // 判断是否显示"发文管理"标签页
  // 只有当 programId 为 fe2b1ff9-359f-e6e8-def1-ab13eaf70928 时才显示
  const showManagementTab = computed(() => {
    const programId = route.query.programId as string;
    return programId === 'fe2b1ff9-359f-e6e8-def1-ab13eaf70928';
  });

  // 当前激活的tab
  // 如果不显示管理标签页，默认显示待办列表
  const activeTab = ref<string>(showManagementTab.value ? 'published' : 'pending');

  // 获取流程状态文本
  function getFlowStatusText(value: number) {
    const status = flowStatusList.find(item => item.id === value);
    return status ? status.fullName : '-';
  }

  // 获取任务状态文本
  function getTaskStatusText(value: string | number) {
    const taskStatusMap = {
      0: '待处理',
      1: '处理中',
      2: '已完成',
      3: '已退回',
    };
    return taskStatusMap[value] || value || '-';
  }

  // 字典数据
  const dictOptions = ref<{
    urgentOptions: any[];
    securityOptions: any[];
    typeOptions: any[];
  }>({
    urgentOptions: [],
    securityOptions: [],
    typeOptions: [],
  });

  // 加载字典数据
  async function loadDictData() {
    try {
      const [urgentRes, securityRes, typeRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocType'),
      ]);

      dictOptions.value = {
        urgentOptions: urgentRes?.data?.list || [],
        securityOptions: securityRes?.data?.list || [],
        typeOptions: typeRes?.data?.list || [],
      };

      console.log('字典数据加载成功:', dictOptions.value);
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  // 加载发文流程ID
  async function loadDispatchFlowId() {
    try {
      const res = await defHttp.get({
        url: `/api/workflow/Engine/flowTemplate/FlowJsonList/${DISPATCH_TEMPLATE_ID}`,
      });

      if (res && res.data && res.data.length > 0) {
        DISPATCH_FLOW_ID.value = res.data[0].id;
        console.log('发文流程ID加载成功:', DISPATCH_FLOW_ID.value);
      } else {
        console.warn('未获取到发文流程ID');
      }
    } catch (error) {
      console.error('加载发文流程ID失败:', error);
    }
  }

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
        // 发文管理（默认）的列配置
        return [
          {
            title: '公文标题',
            dataIndex: 'docTitle',
            ellipsis: true,
            width: 200,
          },
          {
            title: '起草时间',
            dataIndex: 'docTime',
            width: 160,
            customRender: ({ text }) => {
              if (!text) return '-';
              return new Date(text).toLocaleString('zh-CN', {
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
            title: '文号',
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
            title: '拟稿部门',
            dataIndex: 'docDeptName',
            width: 150,
            ellipsis: true,
          },
          {
            title: '拟稿人',
            dataIndex: 'docUserName',
            width: 90,
          },
          {
            title: '公文状态',
            dataIndex: 'docStatus',
            width: 90,
            customRender: ({ text }) => {
              const statusMap = {
                0: '草稿',
                1: '已发布',
                2: '审核中',
                3: '已退回',
                5: '已办结',
                6: '已归档'
              };
              return statusMap[text] || text || '-';
            },
          },
          {
            title: '流程状态',
            dataIndex: 'flowStatus',
            width: 90,
            customRender: ({ text }) => {
              const flowStatusMap = {
                0: '待办',
                1: '在办',
                2: '已办结',
                3: '已退回',
              };
              return flowStatusMap[text] || text || '-';
            },
          },
          // {
          //   title: '流程节点',
          //   dataIndex: 'flowStepName',
          //   width: 110,
          //   customRender: ({ text }) => text || '-',
          // },
          {
            title: '是否归档',
            dataIndex: 'hasArchived',
            width: 90,
            customRender: ({ text, record }) => {
              if (text) {
                return h('a', {
                  style: { color: '#1890ff', cursor: 'pointer' },
                  onClick: () => handleArchiveClick(record),
                }, '已归档');
              }
              return '未归档';
            },
          },
        ];
    }
  });

  const searchFormSchema: FormSchema[] = [
    { field: 'docTitle', label: '公文标题', component: 'Input', colProps: { span: 6 } },
    { field: 'docTime', label: '起草时间', component: 'DateRange', colProps: { span: 6 } },
    { field: 'docNo', label: '文号', component: 'Input', colProps: { span: 6 } },
    { field: 'docDeptName', label: '拟稿部门', component: 'Input', colProps: { span: 6 } },
    { field: 'docUserName', label: '拟稿人', component: 'Input', colProps: { span: 6 } },
    {
      field: 'docUrgent',
      label: '缓急程度',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: computed(() => ({
        options: dictOptions.value.urgentOptions,
        fieldNames: { label: 'fullName', value: 'enCode' },
        placeholder: '请选择缓急程度',
      })),
    },
    {
      field: 'docStatus',
      label: '公文状态',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: [
          { id: 0, fullName: '草稿' },
          { id: 1, fullName: '已发布' },
          { id: 2, fullName: '审核中' },
          { id: 3, fullName: '已退回' },
        ],
        fieldNames: { label: 'fullName', value: 'id' },
        placeholder: '请选择公文状态',
      },
    },
    {
      field: 'flowStatus',
      label: '流程状态',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: [
          { id: 0, fullName: '待办' },
          { id: 1, fullName: '在办' },
          { id: 2, fullName: '已办结' },
          { id: 3, fullName: '已退回' },
        ],
        fieldNames: { label: 'fullName', value: 'id' },
        placeholder: '请选择流程状态',
      },
    },
    {
      field: 'hasArchived',
      label: '是否归档',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: [
          { id: 1, fullName: '已归档' },
          { id: 0, fullName: '未归档' },
        ],
        fieldNames: { label: 'fullName', value: 'id' },
        placeholder: '请选择归档状态',
      },
    },
  ];

  // 根据tab动态选择API
  const getApiByTab = params => {
    switch (activeTab.value) {
      case 'pending':
        // 待办列表使用 flowBefore API (category: 1)
        return getFlowBeforeList({ ...params, category: 1, templateId: DISPATCH_TEMPLATE_ID });
      case 'completed':
        // 已办列表使用 flowBefore API (category: 2)
        return getFlowBeforeList({ ...params, category: 2, templateId: DISPATCH_TEMPLATE_ID });
      case 'myDrafts':
        // 我的发起使用 flowLaunch API
        return getFlowLaunchList({ ...params, templateId: DISPATCH_TEMPLATE_ID });
      default:
        // 发文管理使用原有API
        return getDispatchListApi(params);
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
      width: 280,
      title: '操作',
      dataIndex: 'action',
    },
    customRow: (record) => {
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
              // 发文管理：查看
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

      // 发文管理列表：转换缓急程度
      if (activeTab.value === 'published') {
        return data.map(record => {
          // 缓急程度转换：从 enCode 转换为 fullName
          if (record.docUrgent && dictOptions.value.urgentOptions.length > 0) {
            const urgentOption = dictOptions.value.urgentOptions.find(opt => opt.enCode === record.docUrgent);
            if (urgentOption) {
              record.docUrgent = urgentOption.fullName;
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
        // 发文管理（默认）的操作按钮
        actions.push(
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
            label: '删除',
            color: 'error',
            popConfirm: {
              title: '是否确认删除',
              confirm: () => handleDelete(record),
            },
          },
        );
        break;
    }

    return actions;
  }

  function handleAdd() {
    // 使用 FlowParser 打开发文起草表单（新建）
    const data = {
      flowId: DISPATCH_FLOW_ID.value,
      opType: '-1', // -1 表示新建
    };
    openFlowParser(true, data);
  }

  function handleEdit(record) {
    // 使用独立表单打开编辑模式（不走流程）
    openFormStandalone(true, {
      id: record.id,
      mode: 'edit',
    });
  }

  function handleView(record) {
    // 使用独立表单打开查看模式（不走流程）
    openFormStandalone(true, {
      id: record.id,
      mode: 'view',
    });
  }

  function handleFlowInfo(record) {
    // 查看流程信息（详情模式）
    const data = {
      id: record.id,
      flowId: record.flowId,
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
      await deleteDispatchApi(record.id);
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
    if (row && row.hasArchived === true) {
      createMessage.warning('该记录已归档，无需重复归档');
      return;
    }

    // 打开归档弹窗，传递流程类型为发文
    openArchiveModal(true, {
      flowKey: 'dispatch',
      docId: selectedRowKeys.value[0],
    });
  }

  // 处理归档确认
  async function handleArchiveConfirm(archiveData: any) {
    try {
      setArchiveModalProps({ confirmLoading: true });

      // 单个归档：调用归档API
      await archiveDispatchApi({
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
      const response = await getDispatchInfoApi(record.id);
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
            isDept: '1', // 科室资料库
            folderId: archiveDirectoryId, // 归档目录ID
            from: 'dispatch', // 标记来源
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

  // 处理Tab切换
  function handleTabChange(key: string) {
    console.log('切换到Tab:', key);
    activeTab.value = key;

    // 根据不同的tab类型设置不同的查询参数
    let searchParams: any = {};

    switch (key) {
      case 'published':
        // 发文管理：显示已发布的公文
        searchParams = { status: 'published' };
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
        // 我的发起：使用 flowLaunch API
        // API 会在 getApiByTab 中自动切换
        searchParams = {};
        break;
    }

    // 重新加载数据
    reload({ searchInfo: searchParams });
  }

  // 组件挂载时加载字典数据和流程ID
  onMounted(() => {
    loadDictData();
    loadDispatchFlowId();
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

      .dispatch-tabs {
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
