<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <div class="table-header-wrapper">
            <!-- 操作按钮 -->
            <div class="action-buttons">
              <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd()">收文登记</a-button>
            </div>

            <!-- Tab栏导航 -->
            <div class="tab-navigation">
              <a-tabs v-model:activeKey="activeTab" @change="handleTabChange" class="receipt-tabs" size="small">
                <a-tab-pane key="myDrafts" tab="我的发起" />
                <a-tab-pane key="pending" tab="待办列表" />
                <a-tab-pane key="inProgress" tab="在办列表" />
                <a-tab-pane key="completed" tab="办结列表" />
              </a-tabs>
            </div>
          </div>
        </template>
        <template #bodyCell="{ column, record }">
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
    <RegistrationMethodModal @register="registerMethodModal" @select="handleMethodSelect" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';

  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { usePopup } from '/@/components/Popup';
  import { useModal } from '/@/components/Modal';
  import { useUserStore } from '/@/store/modules/user';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useDefineSetting } from '/@/hooks/setting/useDefineSetting';


  import { getFlowBeforeList } from '/@/api/workFlow/flowBefore';
  import { getFlowLaunchList, delFlowLaunch } from '/@/api/workFlow/flowLaunch';
  import { upload } from '/@/api/common';
  import { defHttp } from '/@/utils/http/axios';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';
  import RegistrationMethodModal from './RegistrationMethodModal.vue';

  defineOptions({ name: 'ReceiptFlow' });

  // 字典数据
  const dictOptions = ref<{
    fromCompanyOptions: any[];
  }>({
    fromCompanyOptions: [],
  });

  // 加载字典数据
  async function loadDictData() {
    try {
      const [fromCompanyRes] = await Promise.all([
        getDictionaryDataSelector('OaDocFromCompany'), // 来文单位字典
      ]);

      dictOptions.value = {
        fromCompanyOptions: fromCompanyRes?.data?.list || [],
      };

      console.log('字典数据加载成功:', dictOptions.value);
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  // 根据字典值获取显示文本
  function getDictText(options: any[], value: string | number) {
    if (!value && value !== 0) return '-';
    const item = options.find(opt => opt.enCode == value || opt.id == value);
    return item?.fullName || value || '-';
  }


  const userStore = useUserStore();
  const { createMessage } = useMessage();
  const { flowStatusList, getUrgentText } = useDefineSetting();

  const [registerFlowParser, { openPopup: openFlowParser }] = usePopup();
  const [registerMethodModal, { openModal: openMethodModal }] = useModal();

  // 收文登记流程模板ID
  const RECEIPT_TEMPLATE_ID = '752445426279397125';
  // 收文登记流程ID（从API动态获取）
  const RECEIPT_FLOW_ID = ref('');



  // 当前激活的tab，默认显示待办列表
  const activeTab = ref<string>('pending');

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

  // 组件挂载时加载流程ID和字典数据
  onMounted(() => {
    loadReceiptFlowId();
    loadDictData();
  });

  // 渲染紧急程度（标红显示）
  function renderUrgent({ text }) {
    const urgentText = text || '';
    if (urgentText.includes('特提') || urgentText.includes('特急') || urgentText.includes('加急')) {
      return `<span style="color: #ff4d4f; font-weight: bold;">${urgentText}</span>`;
    }
    return urgentText || '-';
  }

  // 动态计算表格列配置
  const columns = computed((): BasicColumn[] => {
    // 根据当前tab返回不同的列配置
    switch (activeTab.value) {
      case 'pending':
        // 待办列表：当前节点、当前办理人、缓急程度、公文标题、起草时间、收文编号、来文单位、文件字号、上一节点、上一办理人、操作
        return [
          { title: '当前节点', dataIndex: 'thisStep', width: 120 },
          { title: '当前办理人', dataIndex: 'handleUserName', width: 100 },
          { title: '缓急程度', dataIndex: 'flowUrgent', width: 80, align: 'center', customRender: renderUrgent },
          { title: '公文标题', dataIndex: ['variables', 'docTitle'], width: 200 },
          { title: '起草时间', dataIndex: 'startTime', width: 150, format: 'date|YYYY-MM-DD HH:mm' },
          { title: '收文编号', dataIndex: ['variables', 'docNumber'], width: 120 },
          { title: '来文单位', dataIndex: ['variables', 'docFromCompany'], width: 150 },
          { title: '文件字号', dataIndex: ['variables', 'docNo'], width: 120 },
          { title: '上一节点', dataIndex: 'prevStep', width: 120 },
          { title: '上一办理人', dataIndex: 'prevUserName', width: 100 },
        ];

      case 'inProgress':
        // 在办列表：当前节点、当前办理人、缓急程度、公文标题、起草时间、收文编号、来文单位、文件字号、流程状态、上一办理人、办理时间、操作
        return [
          { title: '当前节点', dataIndex: 'thisStep', width: 120 },
          { title: '当前办理人', dataIndex: 'handleUserName', width: 100 },
          { title: '缓急程度', dataIndex: 'flowUrgent', width: 80, align: 'center', customRender: renderUrgent },
          { title: '公文标题', dataIndex: ['variables', 'docTitle'], width: 200 },
          { title: '起草时间', dataIndex: 'startTime', width: 150, format: 'date|YYYY-MM-DD HH:mm' },
          { title: '收文编号', dataIndex: ['variables', 'docNumber'], width: 120 },
          { title: '来文单位', dataIndex: ['variables', 'docFromCompany'], width: 150 },
          { title: '文件字号', dataIndex: ['variables', 'docNo'], width: 120 },
          { title: '流程状态', dataIndex: 'status', width: 100, align: 'center' },
          { title: '上一办理人', dataIndex: 'prevUserName', width: 100 },
          { title: '办理时间', dataIndex: 'creatorTime', width: 150, format: 'date|YYYY-MM-DD HH:mm' },
        ];

      case 'completed':
        // 办结列表：缓急程度、公文标题、起草时间、收文编号、来文单位、文件字号、流程状态、上一办理人、办理时间、任务用时、操作
        return [
          { title: '缓急程度', dataIndex: 'flowUrgent', width: 80, align: 'center', customRender: renderUrgent },
          { title: '公文标题', dataIndex: ['variables', 'docTitle'], width: 200 },
          { title: '起草时间', dataIndex: 'startTime', width: 150, format: 'date|YYYY-MM-DD HH:mm' },
          { title: '收文编号', dataIndex: ['variables', 'docNumber'], width: 120 },
          { title: '来文单位', dataIndex: ['variables', 'docFromCompany'], width: 150 },
          { title: '文件字号', dataIndex: ['variables', 'docNo'], width: 120 },
          { title: '流程状态', dataIndex: 'status', width: 100, align: 'center' },
          { title: '上一办理人', dataIndex: 'prevUserName', width: 100 },
          { title: '办理时间', dataIndex: 'creatorTime', width: 150, format: 'date|YYYY-MM-DD HH:mm' },
          { title: '任务用时', dataIndex: 'duration', width: 100 },
        ];

      case 'myDrafts':
      default:
        // 我的发起：缓急程度、公文标题、起草时间、收文编号、来文单位、文件字号、当前节点、当前办理人、流程状态、操作
        return [
          { title: '缓急程度', dataIndex: 'flowUrgent', width: 80, align: 'center', customRender: renderUrgent },
          { title: '公文标题', dataIndex: ['variables', 'docTitle'], width: 200 },
          { title: '起草时间', dataIndex: 'startTime', width: 150, format: 'date|YYYY-MM-DD HH:mm' },
          { title: '收文编号', dataIndex: ['variables', 'docNumber'], width: 120 },
          { title: '来文单位', dataIndex: ['variables', 'docFromCompany'], width: 150 },
          { title: '文件字号', dataIndex: ['variables', 'docNo'], width: 120 },
          { title: '当前节点', dataIndex: 'thisStep', width: 120 },
          { title: '当前办理人', dataIndex: 'handleUserName', width: 100 },
          { title: '流程状态', dataIndex: 'status', key: 'status', width: 100, align: 'center' },
        ];
    }
  });

  // 搜索表单配置（流程相关）
  const searchFormSchema: FormSchema[] = [
    { field: 'keyword', label: '关键词', component: 'Input', colProps: { span: 6 }, componentProps: { placeholder: '请输入流程标题' } },
  ];

  // 根据tab动态选择API
  const getApiByTab = params => {
    switch (activeTab.value) {
      case 'pending':
        // 待办列表：流程到当前用户的单据 (category: 1)
        return getFlowBeforeList({ ...params, category: 1, templateId: RECEIPT_TEMPLATE_ID });
      case 'inProgress':
        // 在办列表：当前用户办理过且流程正在办理的单据 (category: 2 + status: 1)
        return getFlowBeforeList({ ...params, category: 2, status: 1, templateId: RECEIPT_TEMPLATE_ID });
      case 'completed':
        // 办结列表：当前用户办理过且流程结束的单据 (category: 2 + status: 2)
        return getFlowBeforeList({ ...params, category: 2, status: 2, templateId: RECEIPT_TEMPLATE_ID });
      case 'myDrafts':
      default:
        // 我的发起使用 flowLaunch API
        return getFlowLaunchList({ ...params, templateId: RECEIPT_TEMPLATE_ID });
    }
  };

  const [registerTable, { reload }] = useTable({
    api: getApiByTab,
    columns,
    useSearchForm: true,
    formConfig: {
      schemas: searchFormSchema,
      labelWidth: 80,
    },
    actionColumn: {
      width: 150,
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
            case 'inProgress':
              // 在办列表：查看详情
              handleFlowDetail(record, 2);
              break;
            case 'completed':
              // 已办列表：查看详情
              handleFlowDetail(record, 2);
              break;
            case 'myDrafts':
            default:
              // 我的发起：查看详情
              handleMyDraftDetail(record);
              break;
          }
        },
        style: { cursor: 'pointer' },
      };
    },
    afterFetch: data => {
      // 对待办、在办、已办和我的发起列表进行字典转换
      return data.map(record => {
        // 紧急程度转换
        if (record.flowUrgent !== undefined) {
          record.flowUrgent = getUrgentText(record.flowUrgent);
        }
        // 流程状态转换（仅对待办、在办和已办列表）
        // 我的发起列表的 status 保留原始数值，用于模板中的判断逻辑
        if (activeTab.value !== 'myDrafts' && record.status !== undefined) {
          record.status = getFlowStatusText(record.status);
        }
        // 任务状态转换（仅已办列表）
        if (activeTab.value === 'completed' && record.taskStatus !== undefined) {
          record.taskStatus = getTaskStatusText(record.taskStatus);
        }
        // 来文单位字典转换
        if (record.variables?.docFromCompany !== undefined) {
          record.variables.docFromCompany = getDictText(dictOptions.value.fromCompanyOptions, record.variables.docFromCompany);
        }
        return record;
      });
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

      case 'inProgress':
        // 在办列表的操作按钮（查看正在处理中的流程任务）
        actions.push({
          label: '详情',
          onClick: () => handleFlowDetail(record, 2), // opType: 2 表示查看详情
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
      default:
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
    }

    return actions;
  }

  function handleAdd() {
    // 打开登记方式选择Modal
    openMethodModal(true, {});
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

  // 处理流程详情（待办/已办/在办）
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

  // 处理Tab切换
  function handleTabChange(key: string) {
    console.log('切换到Tab:', key);
    activeTab.value = key;

    // 根据不同的tab类型设置不同的查询参数
    let searchParams: any = {};

    switch (key) {
      case 'pending':
        // 待办列表：流程到当前用户的单据
        searchParams = {};
        break;
      case 'inProgress':
        // 在办列表：当前用户办理过且流程正在办理的单据
        searchParams = {};
        break;
      case 'completed':
        // 办结列表：当前用户办理过且流程结束的单据
        searchParams = {};
        break;
      case 'myDrafts':
      default:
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
