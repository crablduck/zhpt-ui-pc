<template>
  <BasicModal @register="registerModal" title="人员详情" :width="800" :showOkBtn="false" :showCancelBtn="false">
    <div class="member-detail-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAddMember">新增</a-button>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>

    <!-- 人员选择弹窗 -->
    <AdvancedUsersSelectModal @register="registerUsersSelect" @select="handleUserSelect" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModal, useModalInner } from '/@/components/Modal';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { getMemberList, addMember, deleteMember } from '/@/api/hr/attendance';
  import AdvancedUsersSelectModal from '/@/views/system/knowledge/components/AdvancedUsersSelectModal.vue';

  const emit = defineEmits(['success']);

  const { createMessage } = useMessage();
  const { t } = useI18n();
  const [registerModal, { setModalProps, closeModal }] = useModalInner(init);
  const [registerUsersSelect, { openModal: openUsersSelectModal }] = useModal();

  const currentGroupId = ref<string>('');

  const columns: BasicColumn[] = [
    { title: '人员姓名', dataIndex: 'userName', width: 150 },
    { title: '科室', dataIndex: 'deptName', width: 200 },
  ];

  const [registerTable, { reload }] = useTable({
    api: async params => {
      if (!currentGroupId.value) {
        return { data: [] };
      }
      const res = await getMemberList(currentGroupId.value, params);
      console.log('res.data', res.data);
      // useTable 的 api 函数需要返回 { data: ... } 格式
      // 接口返回的 res.data 是数组，需要包装成对象
      if (Array.isArray(res.data)) {
        return { data: res.data };
      }
      // 如果返回的是对象格式 { list: [], pagination: {} }
      if (res.data && res.data.list && Array.isArray(res.data.list)) {
        return { data: res.data.list };
      }
      return { data: [] };
    },
    afterFetch: data => {
      // afterFetch 接收的是 res.data，即数组
      // 直接返回数组，useTable 会自动处理
      if (Array.isArray(data)) {
        return data;
      }
      return [];
    },
    columns,
    useSearchForm: false,
    pagination: false, // 禁用分页，因为接口返回的是数组
    actionColumn: {
      width: 100,
      title: '操作',
      dataIndex: 'action',
    },
  });

  // 初始化
  function init(data?: { groupId?: string }) {
    currentGroupId.value = data?.groupId || '';
    if (currentGroupId.value) {
      reload();
    }
  }

  // 获取表格操作
  function getTableActions(record): ActionItem[] {
    return [
      {
        label: t('common.delText'),
        color: 'error',
        modelConfirm: {
          onOk: handleDeleteMember.bind(null, record),
        },
      },
    ];
  }

  // 新增人员
  function handleAddMember() {
    openUsersSelectModal(true, { preSelectedIds: [] });
  }

  // 处理人员选择
  async function handleUserSelect(users: any[]) {
    if (users.length === 0) {
      return;
    }

    try {
      setModalProps({ confirmLoading: true });
      const userIds = users.map(user => ({
        userId: user.id,
        userName: user.fullName,
        deptId: user.parentId || user.organizeId || '',
        deptName: user.organize || '',
      }));

      await addMember(currentGroupId.value, userIds);
      createMessage.success('添加成功！');
      reload();
    } catch (error) {
      console.error('添加人员失败:', error);
      createMessage.error('添加人员失败，请重试');
    } finally {
      setModalProps({ confirmLoading: false });
    }
  }

  // 删除人员
  async function handleDeleteMember(record: any) {
    try {
      await deleteMember(record.id || record.userId);
      createMessage.success('删除成功！');
      reload();
    } catch (error) {
      console.error('删除失败:', error);
      createMessage.error('删除失败，请重试');
    }
  }
</script>
