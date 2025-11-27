<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="zhpt-content-wrapper-content">
        <BasicTable @register="registerTable">
          <template #tableTitle>
            <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleGoToReport"> 考勤上报 </a-button>
          </template>
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'flowStatus'">
              {{ getFlowStatusText(record.flowStatus) }}
            </template>
            <template v-if="column.key === 'action'">
              <TableAction :actions="getTableActions(record)" :dropDownActions="getDropDownActions(record)" />
            </template>
          </template>
        </BasicTable>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { onMounted } from 'vue';
  import { useRouter } from 'vue-router';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import type { FormProps } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useTabs } from '/@/hooks/web/useTabs';
  import { getAttendanceMonthlyList } from '/@/api/hr/attendance';

  defineOptions({ name: 'permission-attendance-monthly' });

  const { createMessage } = useMessage();
  const { t } = useI18n();
  const { setTitle } = useTabs();
  const router = useRouter();

  // 获取流程状态文本
  function getFlowStatusText(status: number | string): string {
    const statusMap: Record<string | number, string> = {
      0: '草稿',
      '0': '草稿',
      1: '提交',
      '1': '提交',
      2: '审核',
      '2': '审核',
      3: '不通过',
      '3': '不通过',
      4: '通过',
      '4': '通过',
    };
    return statusMap[status] || '-';
  }

  // 表格列配置
  const columns: BasicColumn[] = [
    {
      title: '考勤年月',
      dataIndex: 'attendanceDate',
      width: 120,
      align: 'center',
    },
    {
      title: '考勤组',
      dataIndex: 'groupName',
      width: 150,
    },
    {
      title: '考勤上报状态',
      dataIndex: 'flowStatus',
      width: 120,
      align: 'center',
    },
  ];

  // 表格配置
  const [registerTable, { reload }] = useTable({
    api: getAttendanceMonthlyList,
    columns,
    useSearchForm: true,
    formConfig: getFormConfig(),
    actionColumn: {
      width: 200,
      title: '操作',
      dataIndex: 'action',
    },
  });

  // 搜索表单配置
  function getFormConfig(): Partial<FormProps> {
    return {
      schemas: [
        {
          field: 'groupName',
          label: '考勤组',
          component: 'Input',
          componentProps: {
            placeholder: '请输入考勤组名称',
            submitOnPressEnter: true,
          },
          colProps: { span: 8 },
        },
        {
          field: 'attendanceDate',
          label: '考勤年月',
          component: 'DatePicker',
          componentProps: {
            picker: 'month',
            format: 'YYYY-MM',
            valueFormat: 'YYYY-MM',
            placeholder: '请选择考勤年月',
          },
          colProps: { span: 8 },
        },
        {
          field: 'keyword',
          label: '名称',
          component: 'Input',
          componentProps: {
            placeholder: '请输入名称',
            submitOnPressEnter: true,
          },
          colProps: { span: 8 },
        },
      ],
    };
  }

  // 表格操作按钮
  function getTableActions(record): ActionItem[] {
    return [
      {
        label: '查看',
        onClick: handleView.bind(null, record),
      },
      {
        label: '编辑',
        onClick: handleEdit.bind(null, record),
      },
    ];
  }

  // 下拉操作按钮
  function getDropDownActions(record): ActionItem[] {
    return [
      {
        label: '流程信息',
        onClick: handleFlowInfo.bind(null, record),
      },
      {
        label: '删除',
        color: 'error',
        onClick: handleDelete.bind(null, record),
      },
    ];
  }

  // 跳转到考勤上报页面
  function handleGoToReport() {
    router.push('/permission/attendanceReport');
  }

  // 查看
  function handleView(record: any) {
    createMessage.info('查看功能待开发');
  }

  // 编辑
  function handleEdit(record: any) {
    createMessage.info('编辑功能待开发');
  }

  // 流程信息
  function handleFlowInfo(record: any) {
    createMessage.info('流程信息功能待开发');
  }

  // 删除
  function handleDelete(record: any) {
    createMessage.info('删除功能待开发');
  }

  // 组件挂载时设置标题
  onMounted(() => {
    setTitle('考勤月报');
  });
</script>

<style lang="less" scoped>
  .zhpt-content-wrapper {
    overflow: hidden;
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .zhpt-content-wrapper-center {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .zhpt-content-wrapper-content {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
</style>
