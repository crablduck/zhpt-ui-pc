<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="zhpt-content-wrapper-content">
        <BasicTable @register="registerTable">
          <template #tableTitle>
            <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd()"> 发布公告 </a-button>
            <a-button type="primary" ghost preIcon="icon-zhpt icon-zhpt-setting" @click="handleSetFloating" :disabled="!hasSelected"> 设为漂浮公告 </a-button>
            <a-button type="primary" ghost preIcon="icon-zhpt icon-zhpt-eye" @click="handleTrackFeedback" :disabled="!hasSelected"> 跟踪反馈 </a-button>
          </template>
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'type'">
              <a-tag color="blue">{{ record.typeName }}</a-tag>
            </template>
            <template v-if="column.key === 'isTop'">
              <a-tag :color="record.isTop ? 'success' : 'default'">
                {{ record.isTop ? '是' : '否' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'needFeedback'">
              <a-tag :color="record.needFeedback ? 'warning' : 'default'">
                {{ record.needFeedback ? '是' : '否' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'status'">
              <a-tag :color="record.status === 1 ? 'success' : record.status === 0 ? 'warning' : 'error'">
                {{ record.statusName }}
              </a-tag>
            </template>
            <template v-if="column.key === 'viewRecord'">
              <a-button type="link" @click="handleViewRecord(record)"> 浏览记录 ({{ record.viewCount }}) </a-button>
            </template>
            <template v-if="column.key === 'action'">
              <TableAction :actions="getTableActions(record)" />
            </template>
          </template>
        </BasicTable>
      </div>
    </div>
    <Form @register="registerForm" @reload="reload" />
    <ViewRecord @register="registerViewRecord" />
    <Preview @register="registerPreview" />
    <TopManage @register="registerTopManage" @success="reload" />
    <FloatingModal @register="registerFloating" @success="reload" />
    <TrackFeedback @register="registerTrackFeedback" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useModal } from '/@/components/Modal';
  import { usePopup } from '/@/components/Popup';
  import { getAnnouncementListApi } from '/@/api/system/announcement';
  import Form from './Form.vue';
  import ViewRecord from './ViewRecord.vue';
  import Preview from './Preview.vue';
  import TopManage from './TopManage.vue';
  import FloatingModal from './FloatingModal.vue';
  import TrackFeedback from './TrackFeedback.vue';

  defineOptions({ name: 'system-announcement' });
  
  // 声明组件可能发出的事件
  defineEmits(['register', 'reload', 'success']);

  const { t } = useI18n();
  const { createMessage } = useMessage();

  const [registerForm, { openPopup: openFormPopup }] = usePopup();
  const [registerViewRecord, { openModal: openViewRecordModal }] = useModal();
  const [registerPreview, { openModal: openPreviewModal }] = useModal();
  const [registerTopManage, { openModal: openTopManageModal }] = useModal();
  const [registerFloating, { openModal: openFloatingModal }] = useModal();
  const [registerTrackFeedback, { openModal: openTrackFeedbackModal }] = useModal();

  // 选中的行
  const selectedRowKeys = ref<string[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);
  const selectedRowKey = computed(() => selectedRowKeys.value.length > 0 ? selectedRowKeys.value[0] : '');

  const columns: BasicColumn[] = [
    { title: '公告类型', dataIndex: 'type', width: 120, align: 'center' },
    { title: '标题', dataIndex: 'title', ellipsis: true },
    { title: '发布处室', dataIndex: 'department', width: 120 },
    { title: '发布人', dataIndex: 'publisher', width: 100 },
    { title: '发起时间', dataIndex: 'publishTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
    { title: '是否置顶', dataIndex: 'isTop', width: 100, align: 'center' },
    { title: '是否需要反馈', dataIndex: 'needFeedback', width: 120, align: 'center' },
    { title: '公告状态', dataIndex: 'status', width: 100, align: 'center' },
    { title: '浏览记录', dataIndex: 'viewRecord', width: 120, align: 'center' },
  ];

  const [registerTable, { reload, getSelectRows }] = useTable({
    api: getAnnouncementListApi,
    columns,
    useSearchForm: true,
    rowSelection: {
      type: 'checkbox',
      selectedRowKeys: selectedRowKeys,
      onChange: (keys: string[]) => {
        // 实现单选效果：只保留最后一个选中的项
        if (keys.length > 1) {
          selectedRowKeys.value = [keys[keys.length - 1]];
        } else {
          selectedRowKeys.value = keys;
        }
      },
    },
    formConfig: {
      schemas: [
        {
          field: 'type',
          label: '公告类型',
          component: 'Select',
          componentProps: {
            placeholder: '请选择',
            allowClear: true,
            options: [
              { id: '1', fullName: '重要公告' },
              { id: '2', fullName: '一般公告' },
              { id: '3', fullName: '通知' },
            ],
          },
          colProps: { span: 6 },
        },
        {
          field: 'publishTime',
          label: '发起时间',
          component: 'DateRange',
          componentProps: {
            format: 'YYYY-MM-DD',
            placeholder: ['开始时间', '结束时间'],
          },
          colProps: { span: 6 },
        },
        {
          field: 'title',
          label: '标题',
          component: 'Input',
          componentProps: {
            placeholder: '请输入标题关键字',
            submitOnPressEnter: true,
          },
          colProps: { span: 6 },
        },
        {
          field: 'department',
          label: '发布处室',
          component: 'Input',
          componentProps: {
            placeholder: '请输入发布处室',
            submitOnPressEnter: true,
          },
          colProps: { span: 6 },
        },
        {
          field: 'publisher',
          label: '发布人',
          component: 'Input',
          componentProps: {
            placeholder: '请输入发布人',
            submitOnPressEnter: true,
          },
          colProps: { span: 6 },
        },
        {
          field: 'isTop',
          label: '是否置顶',
          component: 'Select',
          componentProps: {
            placeholder: '请选择',
            allowClear: true,
            options: [
              { id: true, fullName: '是' },
              { id: false, fullName: '否' },
            ],
          },
          colProps: { span: 6 },
        },
        {
          field: 'needFeedback',
          label: '是否需要反馈',
          component: 'Select',
          componentProps: {
            placeholder: '请选择',
            allowClear: true,
            options: [
              { id: true, fullName: '是' },
              { id: false, fullName: '否' },
            ],
          },
          colProps: { span: 6 },
        },
        {
          field: 'status',
          label: '公告状态',
          component: 'Select',
          componentProps: {
            placeholder: '请选择',
            allowClear: true,
            options: [
              { id: 0, fullName: '草稿' },
              { id: 1, fullName: '已发布' },
              { id: 2, fullName: '已下架' },
            ],
          },
          colProps: { span: 6 },
        },
      ],
    },
    actionColumn: {
      width: 180,
      title: '操作',
      dataIndex: 'action',
    },
  });

  // 表格操作按钮
  function getTableActions(record): ActionItem[] {
    return [
      {
        label: '置顶',
        color: record.isTop ? 'warning' : undefined,
        onClick: handleToggleTop.bind(null, record),
      },
      {
        label: '预览',
        onClick: handlePreview.bind(null, record.id),
      },
      {
        label: t('common.editText'),
        onClick: handleEdit.bind(null, record.id),
      },
      {
        label: t('common.delText'),
        color: 'error',
        modelConfirm: {
          onOk: handleDelete.bind(null, record.id),
        },
      },
    ];
  }

  // 新增/编辑
  function handleAdd() {
    openFormPopup(true, { id: '' });
  }

  function handleEdit(id: string) {
    openFormPopup(true, { id });
  }

  // 删除
  function handleDelete(_id: string) {
    // 实际项目中调用真实API
    createMessage.success('删除成功');
    reload();
  }

  // 置顶/取消置顶
  function handleToggleTop(record) {
    openTopManageModal(true, {
      id: record.id,
      title: record.title,
    });
    // if (record.isTop) {
    //   // 取消置顶，直接操作
    //   // 实际项目中调用真实API
    //   // createMessage.success('取消置顶成功');
    //   // reload();

    // } else {
    //   // 开启置顶，打开管理弹窗
    //   openTopManageModal(true, {
    //     id: record.id,
    //     title: record.title
    //   });
    // }
  }

  // 预览
  function handlePreview(id: string) {
    openPreviewModal(true, { id });
  }

  // 设为漂浮公告
  function handleSetFloating() {
    if (!hasSelected.value) {
      createMessage.warning('请先选择要设为漂浮公告的记录');
      return;
    }
    // 获取选中的行数据
    const selectedRows = getSelectRows();
    if (selectedRows && selectedRows.length > 0) {
      // 打开漂浮公告弹窗，并传递真实标题
      openFloatingModal(true, {
        id: selectedRowKey.value,
        title: selectedRows[0].title || '选中的公告',
        floatingDeadline: '', // 初始化有效期为空
      });
    }
  }

  // 跟踪反馈
  function handleTrackFeedback() {
    if (!hasSelected.value) {
      createMessage.warning('请先选择要跟踪反馈的记录');
      return;
    }
    // 获取选中的行数据
    const selectedRows = getSelectRows();
    if (selectedRows && selectedRows.length > 0) {
      // 打开跟踪反馈弹窗
      openTrackFeedbackModal(true, {
        id: selectedRowKey.value,
        title: selectedRows[0].title || '公告',
      });
    }
  }

  // 查看浏览记录
  function handleViewRecord(record) {
    openViewRecordModal(true, { id: record.id, title: record.title });
  }
</script>
