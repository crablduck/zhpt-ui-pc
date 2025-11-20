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
          </template>
        </BasicTable>
      </div>
    </div>
    <!-- 组织选择弹窗 -->
    <OrganizeSelectModal @register="registerOrganizeModal" @select="handleOrganizeSelect" />
    <!-- 附件表单弹窗 -->
    <AttachForm ref="attachFormRef" @register="registerAttachForm" @success="handleFormSuccess" :organize-id="organizeId" :organize-name="organizeName" />
  </div>
</template>
<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import dayjs from 'dayjs';
  import { getAttachList, deleteAttach } from '/@/api/pub/mail';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import type { FormProps } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useModal } from '/@/components/Modal';
  import OrganizeSelectModal from './OrganizeSelectModal.vue';
  import AttachForm from './AttachForm.vue';

  interface Props {
    organizeId?: string;
    organizeName?: string;
  }

  const props = defineProps<Props>();

  const { createMessage } = useMessage();
  const { t } = useI18n();

  // 组织选择弹窗
  const [registerOrganizeModal, { openModal: openOrganizeModal }] = useModal();
  // 附件表单弹窗
  const attachFormRef = ref();
  const [registerAttachForm] = useModal();

  // 选中的组织信息（如果传入了organizeId，则使用传入的值）
  const selectedOrganize = computed(() => {
    if (props.organizeId && props.organizeName) {
      return { id: props.organizeId, fullName: props.organizeName };
    }
    return null;
  });

  // 格式化时间戳为年月日
  function formatTimestamp(timestamp: string | number): string {
    if (!timestamp) return '-';
    const date = new Date(Number(timestamp));
    if (isNaN(date.getTime())) return '-';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  const columns: BasicColumn[] = [
    {
      title: '上传时间',
      dataIndex: 'creatorTime',
      width: 120,
      align: 'center',
      customRender: ({ record }) => formatTimestamp(record.creatorTime),
    },
    { title: '科室', dataIndex: 'organizeName', width: 150 },
    { title: '标题', dataIndex: 'attachmentTitle', ellipsis: true },
    { title: '类型', dataIndex: 'attachmentType', width: 100, align: 'center' },
    { title: '描述', dataIndex: 'description', ellipsis: true, width: 300 },
    { title: '操作人', dataIndex: 'creatorUserName', width: 120 },
  ];

  const [registerTable, { reload, getForm }] = useTable({
    api: getAttachList,
    columns,
    useSearchForm: !props.organizeId, // 如果传入了organizeId，则不显示搜索表单
    rowSelection: {
      type: 'checkbox',
    },
    beforeFetch: params => {
      // 如果传入了organizeId，强制使用传入的organizeId
      if (props.organizeId) {
        params.organizeId = props.organizeId;
      }
      // 处理单一时间参数
      if (params.creatorTime) {
        // 将时间戳转换为 yyyy-MM-DD HH:mm:ss 格式
        const formatDateTime = timestamp => {
          if (!timestamp) return '';
          const date = new Date(timestamp);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          const hours = String(date.getHours()).padStart(2, '0');
          const minutes = String(date.getMinutes()).padStart(2, '0');
          const seconds = String(date.getSeconds()).padStart(2, '0');
          return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
        };

        params.creatorTime = formatDateTime(params.creatorTime);
      }
      return params;
    },
    formConfig: getFormConfig(),
    actionColumn: {
      width: 150,
      title: '操作',
      dataIndex: 'action',
    },
  });

  function getFormConfig(): Partial<FormProps> {
    // 如果传入了organizeId，不显示搜索表单
    if (props.organizeId) {
      return { schemas: [] };
    }
    return {
      schemas: [
        {
          field: 'organizeId',
          label: '科室',
          component: 'Input',
          componentProps: {
            placeholder: selectedOrganize.value ? selectedOrganize.value.fullName : '请选择科室',
            readonly: true,
            allowClear: true,
            suffixIcon: 'ant-design:search-outlined',
            onClick: () => {
              openOrganizeModal(true);
            },
            onClear: () => {
              handleClearOrganize();
            },
          },
          renderComponentContent: () => {
            return selectedOrganize.value ? selectedOrganize.value.fullName : '';
          },
        },
        {
          field: 'creatorTime',
          label: '上传时间',
          component: 'DatePicker',
          componentProps: {
            format: 'YYYY-MM-DD HH:mm:ss',
            placeholder: '请选择上传时间',
            showTime: { defaultValue: dayjs('00:00:00', 'HH:mm:ss') },
          },
        },
      ],
    };
  }

  // 处理组织选择
  function handleOrganizeSelect(organize: any) {
    // 如果传入了organizeId，不允许修改
    if (props.organizeId) {
      return;
    }
    // 更新表单字段值
    const form = getForm();
    form?.setFieldsValue({ organizeId: organize.id });
    // 触发搜索
    reload();
  }

  // 清空组织选择
  function handleClearOrganize() {
    // 如果传入了organizeId，不允许清空
    if (props.organizeId) {
      return;
    }
    const form = getForm();
    form?.setFieldsValue({ organizeId: '' });
    reload();
  }

  // 表单成功回调
  function handleFormSuccess() {
    reload();
  }

  function getTableActions(record): ActionItem[] {
    return [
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
    attachFormRef.value?.open();
  }

  function handleEdit(record) {
    attachFormRef.value?.openEdit(record.id);
  }

  async function handleDelete(record) {
    try {
      await deleteAttach(record.id);
      createMessage.success('删除成功！');
      reload();
    } catch (error) {
      console.error('删除失败:', error);
      createMessage.error('删除失败，请重试');
    }
  }
</script>
