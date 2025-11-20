<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="zhpt-content-wrapper-content">
        <BasicTable @register="registerTable">
          <template #tableTitle>
            <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd">{{ t('common.addText') }}</a-button>
          </template>
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'action'">
              <TableAction :actions="getTableActions(record)" />
            </template>
            <template v-else-if="column.key === 'isNursing'">
              {{ formatIsNursing(record.isNursing) }}
            </template>
            <template v-else-if="column.key === 'enable'">
              {{ formatEnable(record.enable) }}
            </template>
          </template>
        </BasicTable>
      </div>
    </div>
    <!-- 考勤组表单弹窗 -->
    <GroupFormModal @register="registerGroupForm" @success="handleFormSuccess" />
    <!-- 人员详情弹窗 -->
    <MemberDetailModal @register="registerMemberDetail" />
  </div>
</template>
<script lang="ts" setup>
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import type { FormProps } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useModal } from '/@/components/Modal';
  import { getGroupList, deleteGroup } from '/@/api/hr/attendance';
  import GroupFormModal from './GroupFormModal.vue';
  import MemberDetailModal from './MemberDetailModal.vue';

  const { createMessage } = useMessage();
  const { t } = useI18n();

  // 考勤组表单弹窗
  const [registerGroupForm, { openModal: openGroupFormModal }] = useModal();
  // 人员详情弹窗
  const [registerMemberDetail, { openModal: openMemberDetailModal }] = useModal();

  // 格式化是否护理
  function formatIsNursing(value: number | string | undefined): string {
    if (value === undefined || value === null || value === '') return '-';
    const numValue = Number(value);
    return numValue === 1 ? '是' : '否';
  }

  // 格式化是否有效
  function formatEnable(value: number | string | undefined): string {
    if (value === undefined || value === null || value === '') return '-';
    const numValue = Number(value);
    return numValue === 1 ? '启用' : '禁用';
  }

  const columns: BasicColumn[] = [
    { title: '考勤组名称', dataIndex: 'groupName', width: 150, ellipsis: true },
    { title: '对应人事科室', dataIndex: 'deptStr', width: 200, ellipsis: true },
    { title: '考勤员', dataIndex: 'reportStr', width: 150, ellipsis: true },
    { title: '审核员', dataIndex: 'leaderStr', width: 150, ellipsis: true },
    {
      title: '是否护理',
      dataIndex: 'isNursing',
      width: 100,
      align: 'center',
      key: 'isNursing',
    },
    {
      title: '是否有效',
      dataIndex: 'enable',
      width: 100,
      align: 'center',
      key: 'enable',
    },
  ];

  const [registerTable, { reload }] = useTable({
    api: getGroupList,
    columns,
    useSearchForm: true,
    formConfig: getFormConfig(),
    actionColumn: {
      width: 200,
      title: '操作',
      dataIndex: 'action',
    },
  });

  function getFormConfig(): Partial<FormProps> {
    return {
      schemas: [
        {
          field: 'groupName',
          label: '考勤组名称',
          component: 'Input',
          componentProps: {
            placeholder: '请输入考勤组名称',
          },
        },
      ],
    };
  }

  function getTableActions(record): ActionItem[] {
    return [
      {
        label: '人员详情',
        onClick: handleDetail.bind(null, record),
      },
      {
        label: t('common.editText'),
        onClick: handleEdit.bind(null, record),
      },
      {
        label: t('common.delText'),
        color: 'error',
        modelConfirm: {
          onOk: handleDelete.bind(null, record),
        },
      },
    ];
  }

  function handleAdd() {
    openGroupFormModal(true, {});
  }

  function handleDetail(record) {
    openMemberDetailModal(true, { groupId: record.id });
  }

  function handleEdit(record) {
    openGroupFormModal(true, { id: record.id });
  }

  async function handleDelete(record) {
    try {
      await deleteGroup(record.id);
      createMessage.success('删除成功！');
      reload();
    } catch (error) {
      console.error('删除失败:', error);
      createMessage.error('删除失败，请重试');
    }
  }

  // 表单成功回调
  function handleFormSuccess() {
    reload();
  }
</script>
