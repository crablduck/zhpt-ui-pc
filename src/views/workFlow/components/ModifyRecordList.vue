<template>
  <div class="modify-record-list">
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
  </div>
</template>

<script lang="ts" setup>
  import { ref, watch, computed } from 'vue';
  import dayjs from 'dayjs';

  interface Props {
    taskId: string;
    flowId?: string;
    fieldRecords?: any[];
  }

  const props = withDefaults(defineProps<Props>(), {
    fieldRecords: () => [],
  });

  const expandedKeys = ref<string[]>([]);

  const columns = [
    { title: '字段/原内容', dataIndex: 'oldValue', key: 'oldValue', width: '25%' },
    { title: '修改内容', dataIndex: 'newValue', key: 'newValue', width: '25%' },
    { title: '修改人', dataIndex: 'modifyUser', key: 'modifyUser', width: '120px' },
    { title: '修改时间', dataIndex: 'modifyTime', key: 'modifyTime', width: '180px' },
  ];

  // 将接口返回的 fieldRecords 转换为树形结构
  const treeData = computed(() => {
    if (!props.fieldRecords || !props.fieldRecords.length) return [];
    return transformData(props.fieldRecords);
  });

  // 监听数据变化，自动展开所有父节点
  watch(
    () => treeData.value,
    (val) => {
      if (val.length) {
        expandedKeys.value = val.map(item => item.id);
      }
    },
    { immediate: true },
  );

  /**
   * 将接口返回的数据转换为树形结构
   * 接口返回格式：
   * [
   *   {
   *     fieldName, fieldLabel,
   *     records: [{ id, oldValueDisplay, newValueDisplay, modifyUserName, modifyTime }, ...]
   *   },
   *   ...
   * ]
   */
  function transformData(fieldList: any[]) {
    return fieldList.map((field, index) => {
      const fieldKey = field.fieldName || `field_${index}`;
      const fieldLabel = field.fieldLabel || field.fieldName || fieldKey;
      const records = field.records || [];
      
      return {
        id: `field_${fieldKey}`,
        fieldName: fieldLabel,
        children: records.map((record: any, rIndex: number) => ({
          id: record.id || `record_${fieldKey}_${rIndex}`,
          oldValue: record.oldValueDisplay ?? record.oldValue ?? '',
          newValue: record.newValueDisplay ?? record.newValue ?? '',
          modifyUser: record.modifyUserName || record.modifyUser || '',
          modifyTime: record.modifyTime || record.creatorTime,
        })),
      };
    }).filter(item => item.children.length > 0);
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

  defineExpose({ refresh: () => {} });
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
