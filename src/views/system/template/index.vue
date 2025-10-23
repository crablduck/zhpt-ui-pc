<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="zhpt-content-wrapper-content">
        <BasicTable @register="registerTable">
          <template #tableTitle>
            <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd()"> 新建模板 </a-button>
          </template>
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'isLimit'">
              <a-tag :color="record.isLimit === 1 ? 'success' : 'default'">
                {{ record.isLimit === 1 ? '是' : '否' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'isSms'">
              <a-tag :color="record.isSms === 1 ? 'success' : 'default'">
                {{ record.isSms === 1 ? '是' : '否' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'isEditTimer'">
              <a-tag :color="record.isEditTimer === 1 ? 'success' : 'default'">
                {{ record.isEditTimer === 1 ? '是' : '否' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'hasPushMessage'">
              <a-tag :color="record.hasPushMessage ? 'success' : 'default'">
                {{ record.hasPushMessage ? '是' : '否' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'enableFlow'">
              <a-tag :color="record.enableFlow === 1 ? 'success' : 'default'">
                {{ record.enableFlow === 1 ? '是' : '否' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'enabledMark'">
              <a-tag :color="record.enabledMark === 1 ? 'success' : 'error'">
                {{ record.enabledMark === 1 ? '启用' : '禁用' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'action'">
              <TableAction :actions="getTableActions(record)" />
            </template>
          </template>
        </BasicTable>
      </div>
    </div>
    <Form @register="registerForm" @success="reload" />
    <PermissionManage @register="registerPermissionModal" @success="reload" />
  </div>
</template>

<script lang="ts" setup>
import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
import { useI18n } from '/@/hooks/web/useI18n';
import { useMessage } from '/@/hooks/web/useMessage';
import { useModal } from '/@/components/Modal';
import { usePopup } from '/@/components/Popup';
import { getBulletinConfigListApi, deleteBulletinConfigApi } from '/@/api/system/bulletinConfig';
import type { BulletinConfigListVO } from '/@/api/system/bulletinConfig';
import Form from './Form.vue';
import PermissionManage from './PermissionManage.vue';

defineOptions({ name: 'system-template' });

// 声明组件可能发出的事件
defineEmits(['register', 'reload', 'success']);

const { t } = useI18n();
const { createMessage } = useMessage();

const [registerForm, { openPopup: openFormPopup }] = usePopup();
const [registerPermissionModal, { openModal: openPermissionModal }] = useModal();

const columns: BasicColumn[] = [
  { title: '模块代码', dataIndex: 'modCode', width: 100, align: 'center' },
  { title: '模块名称', dataIndex: 'modName', width: 120 },
  { title: '是否设置有限期', dataIndex: 'isLimit', width: 140, align: 'center', key: 'isLimit' },
  { title: '发布时间是否可修改', dataIndex: 'isEditTimer', width: 160, align: 'center', key: 'isEditTimer' },
  { title: '是否发送推送消息', dataIndex: 'hasPushMessage', width: 160, align: 'center', key: 'hasPushMessage' },
  { title: '是否设置发短信', dataIndex: 'isSms', width: 140, align: 'center', key: 'isSms' },
  { title: '是否启用流程', dataIndex: 'enableFlow', width: 140, align: 'center', key: 'enableFlow' },
  { title: '流程名称', dataIndex: 'flowTemplateName', width: 200 },
  { title: '启用状态', dataIndex: 'enabledMark', width: 100, align: 'center', key: 'enabledMark' },
  { title: '排序码', dataIndex: 'sortCode', width: 80, align: 'center' },
  { title: '描述', dataIndex: 'description', width: 200 },
];

const [registerTable, { reload }] = useTable({
  api: getBulletinConfigListApi,
  columns,
  useSearchForm: true,
  formConfig: {
    schemas: [
      {
        field: 'modCode',
        label: '模块代码',
        component: 'Input',
        componentProps: {
          placeholder: '请输入模块代码',
          submitOnPressEnter: true,
        },
        colProps: { span: 6 },
      },
      {
        field: 'modName',
        label: '模块名称',
        component: 'Input',
        componentProps: {
          placeholder: '请输入模块名称',
          submitOnPressEnter: true,
        },
        colProps: { span: 6 },
      },
    ],
  },
  actionColumn: {
    width: 280,
    title: '操作',
    dataIndex: 'action',
  },
});

// 表格操作按钮
function getTableActions(record): ActionItem[] {
  return [
    {
      label: '操作权限',
      onClick: handleOperationPermission.bind(null, record),
    },
    {
      label: '查阅权限',
      onClick: handleViewPermission.bind(null, record),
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
  openFormPopup(true, { isUpdate: false, record: {} });
}

function handleEdit(id: string) {
  openFormPopup(true, { isUpdate: true, record: { id } });
}

// 删除
async function handleDelete(id: string) {
  try {
    const res = await deleteBulletinConfigApi(id);
    createMessage.success('删除成功');
    reload();
  } catch (error) {
    createMessage.error('删除失败');
  }
}

// 操作权限
function handleOperationPermission(record) {
  openPermissionModal(true, { ...record, type: 'operation' });
}

// 查阅权限
function handleViewPermission(record) {
  openPermissionModal(true, { ...record, type: 'view' });
}
</script>
