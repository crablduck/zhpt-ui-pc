<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleOpenAnnualLeaveModal">年休假管理</a-button>
        </template>
      </BasicTable>
    </div>
    <!-- 年休假管理弹窗 -->
    <BasicModal @register="registerAnnualLeaveModal" title="年休假管理" :width="1400" :footer="false" :minHeight="650" :bodyStyle="{ height: '800px' }">
      <BasicTable @register="registerAnnualLeaveTable" />
    </BasicModal>
  </div>
</template>

<script lang="ts" setup>
  import { nextTick, onMounted } from 'vue';
  import { BasicTable, useTable, BasicColumn } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { defHttp } from '/@/utils/http/axios';
  import { useMessage } from '/@/hooks/web/useMessage';
  import dayjs from 'dayjs';

  const { createMessage } = useMessage();

  defineOptions({ name: 'YearLeaveManagement' });

  // 获取职工休假统计列表API
  async function getUserLeaveList(params: any) {
    return defHttp.get({
      url: '/api/workflow/Form/LeaveApply/userLeave',
      params,
    });
  }

  // 获取当前年份的时间戳（DatePicker的year picker需要时间戳）
  const currentYear = dayjs().startOf('year').valueOf();

  // 搜索表单配置
  const searchFormSchema: FormSchema[] = [
    {
      field: 'year',
      label: '年份',
      component: 'DatePicker',
      colProps: { span: 6 },
      componentProps: {
        picker: 'year',
        format: 'YYYY',
        valueFormat: 'YYYY',
        placeholder: '请选择年份',
      },
    },
    {
      field: 'staffNumber',
      label: '工号',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入工号',
      },
    },
    {
      field: 'keyword',
      label: '姓名',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入姓名',
      },
    },
    {
      field: 'annualLeaveStatStart',
      label: '年度请假统计（开始）',
      component: 'InputNumber',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入开始值',
        min: 0,
        precision: 0,
      },
    },
    {
      field: 'annualLeaveStatEnd',
      label: '年度请假统计（结束）',
      component: 'InputNumber',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入结束值',
        min: 0,
        precision: 0,
      },
    },
  ];

  // 表格列配置
  const columns: BasicColumn[] = [
    { title: '姓名', dataIndex: 'userName', width: 120 },
    {
      title: '年度请假统计',
      dataIndex: 'totalLeave',
      width: 140,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '事假',
      dataIndex: 'personalLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '病假',
      dataIndex: 'sickLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '年休假',
      dataIndex: 'annualLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '调休',
      dataIndex: 'compensatoryLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '补休',
      dataIndex: 'makeUpLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '探亲假',
      dataIndex: 'homeLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '婚假',
      dataIndex: 'marriageLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '产假',
      dataIndex: 'maternityLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '陪产假',
      dataIndex: 'paternityLeave',
      width: 110,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '陪护假',
      dataIndex: 'careLeave',
      width: 110,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '丧假',
      dataIndex: 'bereavementLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '节育避孕休假',
      dataIndex: 'contraceptionLeave',
      width: 130,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '工伤假',
      dataIndex: 'workInjuryLeave',
      width: 110,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '周休',
      dataIndex: 'weeklyRest',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '外出',
      dataIndex: 'outLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '会议',
      dataIndex: 'meetingLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '进修',
      dataIndex: 'trainingLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '其他',
      dataIndex: 'otherLeave',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
  ];

  const [registerTable, { getForm }] = useTable({
    api: getUserLeaveList,
    columns,
    useSearchForm: true,
    formConfig: {
      schemas: searchFormSchema,
      labelWidth: 120,
      submitOnReset: true,
    },
    handleSearchInfoFn: (searchInfo: any) => {
      const { annualLeaveStatStart, annualLeaveStatEnd } = searchInfo;

      // 如果只有一个值存在，清除该搜索条件
      const params: any = { ...searchInfo };
      if (annualLeaveStatStart === undefined || annualLeaveStatStart === null || annualLeaveStatEnd === undefined || annualLeaveStatEnd === null) {
        delete params.annualLeaveStatStart;
        delete params.annualLeaveStatEnd;
      }

      return params;
    },
    beforeFetch: (params: any) => {
      const { annualLeaveStatStart, annualLeaveStatEnd, year } = params;

      // 处理年份字段：如果是时间戳，转换为字符串格式 YYYY
      if (year !== undefined && year !== null) {
        if (typeof year === 'number') {
          // 如果是时间戳，转换为 YYYY 格式字符串
          const date = new Date(year);
          if (!isNaN(date.getTime())) {
            params.year = String(date.getFullYear());
          }
        } else if (typeof year === 'string' && /^\d{13}$/.test(year)) {
          // 如果是字符串格式的时间戳，转换为 YYYY 格式字符串
          const date = new Date(Number(year));
          if (!isNaN(date.getTime())) {
            params.year = String(date.getFullYear());
          }
        }
        // 如果已经是 YYYY 格式的字符串，保持不变
      }

      // 验证年度请假统计区间：只有两个值都存在时才进行验证
      if (annualLeaveStatStart !== undefined && annualLeaveStatStart !== null && annualLeaveStatEnd !== undefined && annualLeaveStatEnd !== null) {
        if (Number(annualLeaveStatStart) >= Number(annualLeaveStatEnd)) {
          createMessage.error('年度请假统计开始值必须小于结束值');
          // 删除这两个参数，不进行区间搜索
          delete params.annualLeaveStatStart;
          delete params.annualLeaveStatEnd;
        }
      }

      return params;
    },
    pagination: {
      current: 1,
      pageSize: 10,
      showSizeChanger: true,
      showQuickJumper: true,
      showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
    },
  });

  // 年休假管理弹窗
  const [registerAnnualLeaveModal, { openModal: openAnnualLeaveModal }] = useModal();

  // 获取年休假管理列表API
  async function getUserLeavePublicQuotaList(params: any) {
    return defHttp.get({
      url: '/api/workflow/Form/LeaveApply/userLeavePublicQuota',
      params,
    });
  }

  // 年休假管理搜索表单配置
  const annualLeaveSearchFormSchema: FormSchema[] = [
    {
      field: 'year',
      label: '年份',
      component: 'DatePicker',
      colProps: { span: 6 },
      componentProps: {
        picker: 'year',
        format: 'YYYY',
        valueFormat: 'YYYY',
        placeholder: '请选择年份',
      },
    },
    {
      field: 'keyword',
      label: '姓名',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入姓名',
      },
    },
    {
      field: 'staffNumber',
      label: '工号',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入工号',
      },
    },
  ];

  // 年休假管理表格列配置
  const annualLeaveColumns: BasicColumn[] = [
    {
      title: '序号',
      dataIndex: 'serialNumber',
      width: 80,
      align: 'center',
    },
    {
      title: '科室',
      dataIndex: 'department',
      width: 150,
    },
    {
      title: '工号',
      dataIndex: 'staffNumber',
      width: 120,
    },
    {
      title: '姓名',
      dataIndex: 'userName',
      width: 120,
    },
    {
      title: '公休假起算时间',
      dataIndex: 'publicLeaveStartDate',
      width: 150,
      align: 'center',
      customRender: ({ text }) => {
        if (!text) return '-';
        // 如果是时间戳（数字），转换为日期字符串
        if (typeof text === 'number') {
          const date = new Date(text);
          if (isNaN(date.getTime())) return '-';
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        }
        // 如果是字符串，尝试解析
        if (typeof text === 'string') {
          const date = new Date(text);
          if (isNaN(date.getTime())) return text; // 如果解析失败，返回原始值
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        }
        return text || '-';
      },
    },
    {
      title: '年假天数',
      dataIndex: 'annualLeaveDays',
      width: 120,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
    {
      title: '年假额度',
      dataIndex: 'annualLeaveQuota',
      width: 120,
      align: 'center',
      customRender: ({ text }) => {
        return text !== undefined && text !== null ? `${text}天` : '-';
      },
    },
  ];

  // 年休假管理表格
  const [registerAnnualLeaveTable, { getForm: getAnnualLeaveForm, reload: reloadAnnualLeaveTable }] = useTable({
    api: getUserLeavePublicQuotaList,
    columns: annualLeaveColumns,
    useSearchForm: true,
    formConfig: {
      schemas: annualLeaveSearchFormSchema,
      labelWidth: 80,
      submitOnReset: true,
    },
    beforeFetch: (params: any) => {
      const { year } = params;
      // 处理年份字段：如果是时间戳，转换为字符串格式 YYYY
      if (year !== undefined && year !== null) {
        if (typeof year === 'number') {
          // 如果是时间戳，转换为 YYYY 格式字符串
          const date = new Date(year);
          if (!isNaN(date.getTime())) {
            params.year = String(date.getFullYear());
          }
        } else if (typeof year === 'string' && /^\d{13}$/.test(year)) {
          // 如果是字符串格式的时间戳，转换为 YYYY 格式字符串
          const date = new Date(Number(year));
          if (!isNaN(date.getTime())) {
            params.year = String(date.getFullYear());
          }
        }
        // 如果已经是 YYYY 格式的字符串，保持不变
      }
      return params;
    },
    pagination: {
      current: 1,
      pageSize: 10,
      showSizeChanger: true,
      showQuickJumper: true,
      showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
    },
    showIndexColumn: false,
  });

  // 打开年休假管理弹窗
  async function handleOpenAnnualLeaveModal() {
    // 打开弹窗
    openAnnualLeaveModal();

    // 等待弹窗渲染完成后，设置年休假管理表格的年份默认值（使用dayjs对象）
    await nextTick();
    const annualLeaveForm = getAnnualLeaveForm();
    if (annualLeaveForm) {
      await annualLeaveForm.setFieldsValue({ year: currentYear });
    }

    // 重新加载年休假管理表格数据
    reloadAnnualLeaveTable();
  }

  // 组件挂载后设置默认年份值
  onMounted(async () => {
    await nextTick();
    try {
      // 设置主表格的年份默认值（使用dayjs对象）
      const form = getForm();
      if (form) {
        await form.setFieldsValue({ year: currentYear });
      }
    } catch (error) {
      console.error('设置年份默认值失败:', error);
    }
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

  // 弹窗内表格样式调整
  :deep(.ant-modal-body) {
    .zhpt-basic-table-form-container {
      position: relative;

      .ant-form {
        position: absolute;
        left: 0;
        top: 4px;
        z-index: 1;
        width: calc(100% - 150px) !important;
        margin-bottom: 0;
        padding-bottom: 0;
      }
    }

    .ant-table-wrapper {
      .ant-table-body {
        height: 0 !important; // 移除固定高度
      }

      .ant-pagination {
        margin: 8px 0 0; // 减小上边距，让分页紧贴表格
        padding: 0 16px;
      }

      .ant-table-title {
        min-height: 48px;
        padding: 8px 16px;
      }
    }
  }
</style>
