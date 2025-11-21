<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="zhpt-content-wrapper-content">
        <BasicTable @register="registerTable">
          <template #tableTitle>
            <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd">{{ t('common.addText') }}</a-button>
          </template>
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'operationType'">
              {{ getOperationTypeText(record.operationType) }}
            </template>
            <template v-if="column.key === 'deleteUserId'">
              {{ getUserName(record.deleteUserId) }}
            </template>
            <template v-if="column.key === 'action'">
              <TableAction :actions="getTableActions(record)" />
            </template>
          </template>
        </BasicTable>
      </div>
    </div>
    <!-- 变更表单弹窗 -->
    <ChangeForm ref="changeFormRef" @register="registerChangeForm" @success="handleFormSuccess" />
  </div>
</template>
<script lang="ts" setup>
  import { ref, reactive } from 'vue';
  import dayjs from 'dayjs';
  import { getChangeList, deleteChange } from '/@/api/permission/change';
  import { getUserInfoList } from '/@/api/permission/user';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import type { FormProps } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useModal } from '/@/components/Modal';
  import ChangeForm from './components/ChangeForm.vue';

  defineOptions({ name: 'permission-change-manage' });

  const { createMessage } = useMessage();
  const { t } = useI18n();

  // 变更表单弹窗
  const changeFormRef = ref();
  const [registerChangeForm] = useModal();

  // 用户信息缓存（用于显示操作人）- 使用reactive对象以便响应式更新
  const userMap = reactive<Record<string, string>>({});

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

  // 获取变更类型文本
  function getOperationTypeText(type: string | number): string {
    const typeMap: Record<string | number, string> = {
      1: '更名',
      '1': '更名',
      2: '删除',
      '2': '删除',
      3: '合并',
      '3': '合并',
    };
    return typeMap[type] || '-';
  }

  // 获取用户名（从缓存或API）
  function getUserName(userId: string): string {
    if (!userId) return '-';
    if (userMap[userId]) {
      return userMap[userId];
    }
    // 异步加载用户信息
    loadUserInfo(userId);
    return '-';
  }

  // 加载用户信息
  async function loadUserInfo(userId: string) {
    if (userMap[userId]) return;
    try {
      const res = await getUserInfoList([userId]);
      if (res.data && res.data.list && res.data.list.length > 0) {
        const user = res.data.list[0];
        const userName = user.realName || user.userName || user.account || '-';
        userMap[userId] = userName;
      }
    } catch (error) {
      console.error('加载用户信息失败:', error);
    }
  }

  // 批量加载用户信息
  async function loadUsersInfo(userIds: string[]) {
    const missingIds = userIds.filter(id => id && !userMap[id]);
    if (missingIds.length === 0) return;

    try {
      const res = await getUserInfoList(missingIds);
      if (res.data && res.data.list) {
        res.data.list.forEach((user: any) => {
          const userName = user.realName || user.userName || user.account || '-';
          userMap[user.id] = userName;
        });
      }
    } catch (error) {
      console.error('批量加载用户信息失败:', error);
    }
  }

  const columns: BasicColumn[] = [
    {
      title: '变更时间',
      dataIndex: 'changeTime',
      width: 120,
      align: 'center',
      customRender: ({ record }) => formatTimestamp(record.changeTime),
    },
    { title: '变更类型', dataIndex: 'operationType', width: 100, align: 'center' },
    { title: '批准文号', dataIndex: 'approvalDoc', width: 150 },
    { title: '原科室名称', dataIndex: 'oldName', width: 150 },
    { title: '现科室名称', dataIndex: 'newName', width: 150 },
    { title: '描述', dataIndex: 'description', ellipsis: true, width: 400 },
    { title: '操作人', dataIndex: 'deleteUserId', width: 120 },
  ];

  const [registerTable, { reload }] = useTable({
    api: getChangeList,
    columns,
    useSearchForm: true,
    rowSelection: {
      type: 'checkbox',
    },
    beforeFetch: params => {
      // 处理时间区间参数
      if (params.changeTime && Array.isArray(params.changeTime) && params.changeTime.length === 2) {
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

        params.startTime = formatDateTime(params.changeTime[0]);
        params.endTime = formatDateTime(params.changeTime[1]);
        delete params.changeTime; // 删除原始字段
      }
      return params;
    },
    afterFetch: data => {
      // 批量加载用户信息
      const userIds = data.map((item: any) => item.deleteUserId).filter((id: string) => id);
      if (userIds.length > 0) {
        loadUsersInfo(userIds);
      }
      return data;
    },
    formConfig: getFormConfig(),
    actionColumn: {
      width: 100,
      title: '操作',
      dataIndex: 'action',
    },
  });

  function getFormConfig(): Partial<FormProps> {
    return {
      schemas: [
        {
          field: 'organizeName',
          label: '原科室名称',
          component: 'Input',
          componentProps: {
            placeholder: '请输入原科室名称',
            submitOnPressEnter: true,
          },
        },
        {
          field: 'changeTime',
          label: '变更时间',
          component: 'DateRange',
          componentProps: {
            format: 'YYYY-MM-DD HH:mm:ss',
            placeholder: ['开始时间', '结束时间'],
            showTime: { defaultValue: [dayjs('00:00:00', 'HH:mm:ss'), dayjs('23:59:59', 'HH:mm:ss')] },
          },
        },
      ],
    };
  }

  function getTableActions(record): ActionItem[] {
    return [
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
    changeFormRef.value?.open();
  }

  // 表单操作成功后的回调
  function handleFormSuccess() {
    reload();
  }

  async function handleDelete(record) {
    try {
      await deleteChange(record.id);
      createMessage.success('删除成功！');
      reload();
    } catch (error) {
      console.error('删除失败:', error);
      createMessage.error('删除失败，请重试');
    }
  }
</script>
