<template>
  <BasicModal @register="registerModal" title="变更信息" :width="1200" :showOkBtn="false" :showCancelBtn="false">
    <div class="change-info-content">
      <BasicTable @register="registerTable">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'changeTime'">
            {{ formatDate(record.changeTime) }}
          </template>
          <template v-else-if="column.key === 'operationType'">
            {{ formatOperationType(record.operationType) }}
          </template>
        </template>
      </BasicTable>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { BasicTable, useTable, BasicColumn } from '/@/components/Table';
  import { getChangeList } from '/@/api/permission/change';

  const [registerModal, { openModal }] = useModal();

  const organizeId = ref('');

  // 格式化时间戳为年月日
  function formatDate(timestamp: string | number | undefined): string {
    if (!timestamp) return '-';
    const date = new Date(Number(timestamp));
    if (isNaN(date.getTime())) return '-';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // 格式化变更类型
  function formatOperationType(type: number | string | undefined): string {
    if (type === undefined || type === null || type === '') return '-';
    const numValue = Number(type);
    if (numValue === 1) return '更名';
    if (numValue === 2) return '删除';
    if (numValue === 3) return '合并';
    return '-';
  }

  const columns: BasicColumn[] = [
    {
      title: '变更时间',
      dataIndex: 'changeTime',
      width: 120,
      align: 'center',
      key: 'changeTime',
    },
    {
      title: '变更类型',
      dataIndex: 'operationType',
      width: 100,
      align: 'center',
      key: 'operationType',
    },
    { title: '原科室名称', dataIndex: 'oldName', width: 200, ellipsis: true },
    { title: '现科室名称', dataIndex: 'newName', width: 200, ellipsis: true },
    { title: '描述', dataIndex: 'description', ellipsis: true },
  ];

  const [registerTable, { reload }] = useTable({
    api: async params => {
      if (!organizeId.value) {
        return { list: [], pagination: null };
      }
      const res = await getChangeList({
        ...params,
        organizeId: organizeId.value,
      });
      // 处理返回数据格式
      if (res.data) {
        if (res.data.list && Array.isArray(res.data.list)) {
          return res.data;
        }
        if (Array.isArray(res.data)) {
          return { list: res.data, pagination: null };
        }
      }
      return { list: [], pagination: null };
    },
    columns,
    useSearchForm: false,
    pagination: false,
    immediate: false, // 不立即加载，等待手动触发
  });

  function open(id: string) {
    organizeId.value = id;
    openModal(true);
    // 打开弹窗后加载数据
    reload();
  }

  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .change-info-content {
    height: calc(100vh - 200px);
    overflow: hidden;
  }
</style>
