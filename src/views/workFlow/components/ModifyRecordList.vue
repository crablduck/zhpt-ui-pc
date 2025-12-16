<template>
  <div class="modify-record-list">
    <a-spin :spinning="loading">
      <a-table
        :columns="columns"
        :data-source="treeData"
        :pagination="false"
        size="small"
        row-key="id"
        :expandedRowKeys="expandedKeys"
        @expand="handleExpand"
        :locale="{ emptyText: '暂无修改记录' }">
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'oldValue'">
            <span v-if="record.children" class="field-name">{{ record.fieldName }}</span>
            <span v-else class="old-value">{{ record.oldValue || '-' }}</span>
          </template>
          <template v-if="column.dataIndex === 'newValue'">
            <span v-if="record.children">-</span>
            <span v-else class="new-value">{{ record.newValue || '-' }}</span>
          </template>
          <template v-if="column.dataIndex === 'modifyUser'">
            <span v-if="record.children">-</span>
            <span v-else>{{ record.modifyUser || '-' }}</span>
          </template>
          <template v-if="column.dataIndex === 'modifyTime'">
            <span v-if="record.children">-</span>
            <span v-else>{{ formatTime(record.modifyTime) }}</span>
          </template>
        </template>
      </a-table>
    </a-spin>
  </div>
</template>

<script lang="ts" setup>
  import { ref, watch } from 'vue';
  import dayjs from 'dayjs';

  interface Props {
    taskId: string;
    flowId?: string;
  }

  const props = defineProps<Props>();

  const loading = ref(false);
  const treeData = ref<any[]>([]);
  const expandedKeys = ref<string[]>([]);

  const columns = [
    { title: '字段/原内容', dataIndex: 'oldValue', key: 'oldValue', width: '25%' },
    { title: '修改内容', dataIndex: 'newValue', key: 'newValue', width: '25%' },
    { title: '修改人', dataIndex: 'modifyUser', key: 'modifyUser', width: '120px' },
    { title: '修改时间', dataIndex: 'modifyTime', key: 'modifyTime', width: '180px' },
  ];

  watch(
    () => props.taskId,
    (val) => {
      if (val) loadData();
    },
    { immediate: true },
  );

  async function loadData() {
    if (!props.taskId) return;
    loading.value = true;
    try {
      // TODO: 替换为真实接口
      // const res = await getModifyRecordApi({ taskId: props.taskId });
      // treeData.value = transformData(res.data || []);
      
      // Mock 数据
      await new Promise(resolve => setTimeout(resolve, 300));
      treeData.value = getMockData();
      // 默认展开所有父节点
      expandedKeys.value = treeData.value.map(item => item.id);
    } catch (error) {
      console.error('加载修改记录失败:', error);
      treeData.value = [];
    } finally {
      loading.value = false;
    }
  }

  function getMockData() {
    return [
      {
        id: 'field_1',
        fieldName: '文件标题',
        children: [
          {
            id: 'record_1_1',
            oldValue: '关于开展2024年度工作总结的通知',
            newValue: '关于开展2024年度工作总结的通知（修订版）',
            modifyUser: '张三',
            modifyTime: '2024-12-15 10:30:00',
          },
          {
            id: 'record_1_2',
            oldValue: '关于开展2024年度工作总结',
            newValue: '关于开展2024年度工作总结的通知',
            modifyUser: '李四',
            modifyTime: '2024-12-14 15:20:00',
          },
        ],
      },
      {
        id: 'field_2',
        fieldName: '紧急程度',
        children: [
          {
            id: 'record_2_1',
            oldValue: '普通',
            newValue: '紧急',
            modifyUser: '王五',
            modifyTime: '2024-12-15 09:00:00',
          },
        ],
      },
      {
        id: 'field_3',
        fieldName: '主送单位',
        children: [
          {
            id: 'record_3_1',
            oldValue: '办公室',
            newValue: '办公室、财务科',
            modifyUser: '张三',
            modifyTime: '2024-12-15 11:00:00',
          },
          {
            id: 'record_3_2',
            oldValue: '',
            newValue: '办公室',
            modifyUser: '李四',
            modifyTime: '2024-12-14 16:00:00',
          },
        ],
      },
    ];
  }

  function handleExpand(expanded: boolean, record: any) {
    if (expanded) {
      expandedKeys.value = [...expandedKeys.value, record.id];
    } else {
      expandedKeys.value = expandedKeys.value.filter(key => key !== record.id);
    }
  }

  function formatTime(time: any) {
    if (!time) return '-';
    return dayjs(time).format('YYYY-MM-DD HH:mm:ss');
  }

  defineExpose({ refresh: loadData });
</script>

<style lang="less" scoped>
  .modify-record-list {
    padding: 16px;

    .field-name {
      font-weight: 500;
      color: #333;
    }

    .old-value {
      color: #999;
    }

    .new-value {
      color: #1890ff;
    }
  }
</style>
