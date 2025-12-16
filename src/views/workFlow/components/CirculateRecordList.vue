<template>
  <div class="circulate-record-list">
    <a-spin :spinning="loading">
      <div class="record-section">
        <div class="section-title">
          <span class="title-text">未阅记录</span>
          <span class="count">({{ unreadList.length }})</span>
        </div>
        <a-table
          :columns="unreadColumns"
          :data-source="unreadList"
          :pagination="false"
          size="small"
          row-key="userId"
          :locale="{ emptyText: '暂无未阅记录' }">
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'arriveTime'">
              {{ formatTime(record.arriveTime) }}
            </template>
          </template>
        </a-table>
      </div>

      <div class="record-section">
        <div class="section-title">
          <span class="title-text">已阅记录</span>
          <span class="count">({{ readList.length }})</span>
        </div>
        <a-table
          :columns="readColumns"
          :data-source="readList"
          :pagination="false"
          size="small"
          row-key="userId"
          :locale="{ emptyText: '暂无已阅记录' }">
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'arriveTime'">
              {{ formatTime(record.arriveTime) }}
            </template>
            <template v-if="column.dataIndex === 'readTime'">
              {{ formatTime(record.readTime) }}
            </template>
          </template>
        </a-table>
      </div>
    </a-spin>
  </div>
</template>

<script lang="ts" setup>
  import { ref, watch } from 'vue';
  import { getCirculationBizUsersApi } from '/@/api/workFlow/withFlow/circulation';
  import dayjs from 'dayjs';

  interface Props {
    taskId: string;
    flowId?: string;
  }

  const props = defineProps<Props>();

  const loading = ref(false);
  const unreadList = ref<any[]>([]);
  const readList = ref<any[]>([]);

  const unreadColumns = [
    { title: '用户名称', dataIndex: 'userName', key: 'userName', width: 150 },
    { title: '到达时间', dataIndex: 'arriveTime', key: 'arriveTime' },
  ];

  const readColumns = [
    { title: '用户名称', dataIndex: 'userName', key: 'userName', width: 150 },
    { title: '到达时间', dataIndex: 'arriveTime', key: 'arriveTime' },
    { title: '阅读时间', dataIndex: 'readTime', key: 'readTime' },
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
      const res = await getCirculationBizUsersApi({
        bizId: props.taskId,
        bizType: 'workflow',
      });
      const data = res.data || {};
      // 根据接口返回的数据结构处理
      unreadList.value = (data.unreadList || data.pendingList || []).map((item: any) => ({
        userId: item.userId || item.id,
        userName: item.userName || item.fullName || item.name,
        arriveTime: item.arriveTime || item.circulateTime || item.createTime,
      }));
      readList.value = (data.readList || []).map((item: any) => ({
        userId: item.userId || item.id,
        userName: item.userName || item.fullName || item.name,
        arriveTime: item.arriveTime || item.circulateTime || item.createTime,
        readTime: item.readTime || item.viewTime,
      }));
    } catch (error) {
      console.error('加载传阅记录失败:', error);
      unreadList.value = [];
      readList.value = [];
    } finally {
      loading.value = false;
    }
  }

  function formatTime(time: any) {
    if (!time) return '-';
    return dayjs(time).format('YYYY-MM-DD HH:mm:ss');
  }

  defineExpose({ refresh: loadData });
</script>

<style lang="less" scoped>
  .circulate-record-list {
    padding: 16px;

    .record-section {
      margin-bottom: 24px;

      &:last-child {
        margin-bottom: 0;
      }

      .section-title {
        margin-bottom: 12px;
        font-size: 14px;
        font-weight: 500;
        color: #333;

        .title-text {
          margin-right: 4px;
        }

        .count {
          color: #999;
          font-weight: normal;
        }
      }
    }
  }
</style>
