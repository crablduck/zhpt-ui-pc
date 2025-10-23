<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <div class="table-header-wrapper">
            <!-- 操作按钮 -->
            <div class="action-buttons">
              <Button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleShowCirculationRecords"> 传阅记录 </Button>
              <Button type="primary" ghost preIcon="icon-zhpt icon-zhpt-message" @click="handleShowFeedbackRecords"> 反馈记录 </Button>
            </div>
          </div>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'title'">
            <a @click="handleViewDocument(record)" class="document-link">{{ record.title }}</a>
          </template>
          <template v-if="column.key === 'circulationStatus'">
            <Tag :color="getStatusColor(record.circulationStatus)">
              {{ record.circulationStatus }}
            </Tag>
          </template>
          <template v-if="column.key === 'needFeedback'">
            {{ record.needFeedback ? '是' : '否' }}
          </template>
          <template v-if="column.key === 'feedbackStatus'">
            {{ record.feedbackStatus || '未反馈' }}
          </template>
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>

    <!-- 传阅详情弹窗 -->
    <CirculationDetail @register="registerCirculationDetail" />

    <!-- 反馈详情弹窗 -->
    <FeedbackDetail @register="registerFeedbackDetail" />

    <!-- 传阅记录弹窗 -->
    <CirculationRecords @register="registerCirculationRecords" />

    <!-- 反馈记录弹窗 -->
    <FeedbackRecords @register="registerFeedbackRecords" />

    <!-- 反馈表单弹窗 -->
    <FeedbackForm @register="registerFeedbackForm" @refresh="reload" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';
  import { Tag, Button } from 'ant-design-vue';
  import { BasicTable, useTable, TableAction, ActionItem, FormSchema } from '/@/components/Table';
  import type { BasicColumn } from '/@/components/Table';
  import { useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import CirculationDetail from './CirculationDetail.vue';
  import FeedbackDetail from './FeedbackDetail.vue';
  import CirculationRecords from './CirculationRecords.vue';
  import FeedbackRecords from './FeedbackRecords.vue';
  import FeedbackForm from './FeedbackForm.vue';
  import type { CirculationRecord, SearchFormData } from './types';
  import { getCirculationListApi } from '/@/api/pub/document/circulation';

  defineOptions({ name: 'CirculationManagement' });

  const { createMessage } = useMessage();

  // 添加调试信息
  console.log('传阅管理组件已加载');

  // 修复下拉选项样式问题
  onMounted(() => {
    // 动态添加样式来修复下拉选项显示问题
    const style = document.createElement('style');
    style.textContent = `
      .ant-select-dropdown .ant-select-item {
        color: #000 !important;
      }
      .ant-select-dropdown .ant-select-item-option {
        color: #000 !important;
      }
      .ant-select-dropdown .ant-select-item-option-content {
        color: #000 !important;
      }
      .ant-select-dropdown .ant-select-item:hover {
        background-color: #f5f5f5 !important;
      }
      .ant-select-dropdown .ant-select-item-option-selected {
        background-color: #e6f7ff !important;
        color: #1890ff !important;
      }
    `;
    document.head.appendChild(style);

    // 手动触发一次数据加载
    console.log('组件挂载完成，手动触发数据加载');
    setTimeout(() => {
      reload();
    }, 100);
  });

  // 表格列配置
  const columns: BasicColumn[] = [
    { title: '公文标题', dataIndex: 'title', key: 'title', ellipsis: true, width: 200 },
    { title: '传阅人', dataIndex: 'circulator', width: 120 },
    { title: '传阅时间', dataIndex: 'circulationTime', width: 180, format: 'date|YYYY-MM-DD HH:mm:ss' },
    { title: '传阅状态', dataIndex: 'circulationStatus', key: 'circulationStatus', width: 100, align: 'center' },
    { title: '是否需要反馈', dataIndex: 'needFeedback', key: 'needFeedback', width: 120, align: 'center' },
    { title: '反馈状态', dataIndex: 'feedbackStatus', key: 'feedbackStatus', width: 100, align: 'center' },
  ];

  // 搜索表单配置
  const searchFormSchema: FormSchema[] = [
    {
      field: 'title',
      label: '公文标题',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入公文标题',
      },
    },
    {
      field: 'circulator',
      label: '传阅人',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请选择传阅人',
        allowClear: true,
        showSearch: false,
        optionFilterProp: 'label',
        options: [
          { label: '张三', value: '张三' },
          { label: '李四', value: '李四' },
          { label: '王五', value: '王五' },
          { label: '赵六', value: '赵六' },
        ],
      },
    },
    {
      field: 'circulationTime',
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
      field: 'circulationStatus',
      label: '传阅状态',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请选择传阅状态',
        allowClear: true,
        showSearch: false,
        optionFilterProp: 'label',
        options: [
          { label: '待阅', value: '待阅' },
          { label: '已阅', value: '已阅' },
        ],
      },
    },
    {
      field: 'feedbackStatus',
      label: '反馈状态',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请选择反馈状态',
        allowClear: true,
        showSearch: false,
        optionFilterProp: 'label',
        options: [
          { label: '未反馈', value: '未反馈' },
          { label: '已反馈', value: '已反馈' },
        ],
      },
    },
  ];

  // 表格配置
  const [registerTable, { reload }] = useTable({
    api: getCirculationListApi,
    columns,
    useSearchForm: true,
    formConfig: {
      schemas: searchFormSchema,
      labelWidth: 80,
    },
    showTableSetting: true,
    tableSetting: { fullScreen: true },
    showIndexColumn: false,
    rowKey: 'id',

    actionColumn: {
      width: 350,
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
    // 启用行选择功能，支持单选
    rowSelection: {
      type: 'radio', // 单选模式
      onChange: (selectedRowKeys: string[], selectedRows: CirculationRecord[]) => {
        console.log('选中的行:', selectedRowKeys, selectedRows);
      },
    },
  });

  // 弹窗配置
  const [registerCirculationDetail, { openModal: openCirculationDetailModal }] = useModal();
  const [registerFeedbackDetail, { openModal: openFeedbackDetailModal }] = useModal();
  const [registerCirculationRecords, { openModal: openCirculationRecordsModal }] = useModal();
  const [registerFeedbackRecords, { openModal: openFeedbackRecordsModal }] = useModal();
  const [registerFeedbackForm, { openModal: openFeedbackFormModal }] = useModal();

  // 获取表格操作按钮
  function getTableActions(record: CirculationRecord): ActionItem[] {
    const actions: ActionItem[] = [
      {
        label: '查看',
        onClick: () => handleViewDocument(record),
      },
      {
        label: '传阅',
        onClick: () => handleViewCirculation(record),
      },
    ];

    // 如果需要反馈，添加反馈按钮
    if (record.needFeedback) {
      actions.push({
        label: '反馈',
        onClick: () => handleSubmitFeedback(record),
      });
    }

    return actions;
  }

  // 状态颜色映射
  function getStatusColor(status: string): string {
    const colorMap = {
      待阅: 'orange',
      已阅: 'blue',
      已完成: 'green',
    };
    return colorMap[status] || 'default';
  }

  // 查看文档
  function handleViewDocument(record: CirculationRecord) {
    try {
      console.log('查看文档:', record);
      // 这里可以跳转到文档详情页面或打开文档预览
      createMessage.info('文档查看功能开发中');
    } catch (error) {
      console.error('查看文档失败:', error);
      createMessage.error('查看文档失败，请重试');
    }
  }

  // 查看传阅
  function handleViewCirculation(record: CirculationRecord) {
    try {
      openCirculationDetailModal(true, { id: record.id });
    } catch (error) {
      console.error('查看传阅详情失败:', error);
      createMessage.error('查看传阅详情失败，请重试');
    }
  }

  // 查看传阅反馈
  function handleViewFeedback(record: CirculationRecord) {
    try {
      if (!record.needFeedback) {
        createMessage.warning('该文档不需要反馈');
        return;
      }
      openFeedbackDetailModal(true, { id: record.id });
    } catch (error) {
      console.error('查看反馈详情失败:', error);
      createMessage.error('查看反馈详情失败，请重试');
    }
  }

  // 提交反馈
  function handleSubmitFeedback(record: CirculationRecord) {
    try {
      if (!record.needFeedback) {
        createMessage.warning('该文档不需要反馈');
        return;
      }
      openFeedbackFormModal(true, { record });
    } catch (error) {
      console.error('打开反馈表单失败:', error);
      createMessage.error('打开反馈表单失败，请重试');
    }
  }

  // 显示传阅记录弹窗（通用）
  function handleShowCirculationRecords() {
    try {
      openCirculationRecordsModal(true, {});
    } catch (error) {
      console.error('打开传阅记录弹窗失败:', error);
      createMessage.error('打开传阅记录失败，请重试');
    }
  }

  // 显示特定文档的传阅记录弹窗
  function handleShowCirculationRecordsForDocument(record: CirculationRecord) {
    try {
      openCirculationRecordsModal(true, {
        documentId: record.id,
        documentTitle: record.title,
      });
    } catch (error) {
      console.error('打开传阅记录弹窗失败:', error);
      createMessage.error('打开传阅记录失败，请重试');
    }
  }

  // 显示反馈记录弹窗（通用）
  function handleShowFeedbackRecords() {
    try {
      openFeedbackRecordsModal(true, {});
    } catch (error) {
      console.error('打开反馈记录弹窗失败:', error);
      createMessage.error('打开反馈记录失败，请重试');
    }
  }

  // 显示特定文档的反馈记录弹窗
  function handleShowFeedbackRecordsForDocument(record: CirculationRecord) {
    try {
      openFeedbackRecordsModal(true, {
        documentId: record.id,
        documentTitle: record.title,
      });
    } catch (error) {
      console.error('打开反馈记录弹窗失败:', error);
      createMessage.error('打开反馈记录失败，请重试');
    }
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
    justify-content: flex-start;
    align-items: center;
    width: 100%;
    gap: 16px;

    .action-buttons {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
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

  .document-link {
    color: #1890ff;
    cursor: pointer;
    text-decoration: none;

    &:hover {
      color: #40a9ff;
      text-decoration: underline;
    }
  }

  // 修复下拉选项样式问题
  :deep(.ant-select-dropdown) {
    .ant-select-item-option-content {
      color: #000 !important;
    }

    .ant-select-item-option {
      color: #000 !important;

      &:hover {
        background-color: #f5f5f5;
      }

      &.ant-select-item-option-selected {
        background-color: #e6f7ff;
        color: #1890ff !important;
      }
    }
  }

  :deep(.ant-form-item-label > label) {
    color: #000;
  }

  // 修复搜索表单中的下拉选项样式
  :deep(.ant-form) {
    .ant-select-dropdown {
      .ant-select-item {
        color: #000 !important;
      }

      .ant-select-item-option-content {
        color: #000 !important;
      }
    }
  }

  // 确保下拉菜单的背景色正确
  :deep(.ant-select-dropdown .ant-select-item) {
    background-color: #fff;
    color: #000 !important;
  }

  :deep(.ant-select-dropdown .ant-select-item:hover) {
    background-color: #f5f5f5;
  }

  :deep(.ant-select-dropdown .ant-select-item-option-selected) {
    background-color: #e6f7ff;
    color: #1890ff !important;
  }

  // 强制修复所有下拉选项的文字颜色
  :global(.ant-select-dropdown) {
    .ant-select-item {
      color: #000 !important;
    }

    .ant-select-item-option {
      color: #000 !important;
    }

    .ant-select-item-option-content {
      color: #000 !important;
    }
  }
</style>
