<template>
  <div class="record-summary-container">
    <a-table
      :columns="columns"
      :data-source="list"
      :loading="loading"
      :pagination="false"
      :scroll="{ y: 'calc(100% - 55px)' }"
      size="small"
      bordered
      row-key="id">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'handleStatus'">
          <a-tag :color="getTagType(record.handleStatus)">{{ record.statusText }}</a-tag>
        </template>
        <template v-if="column.key === 'fileList'">
          <zhpt-upload-file v-if="record.fileList?.length" v-model:value="record.fileList" type="workFlow" detailed disabled simple />
        </template>
      </template>
    </a-table>
  </div>
</template>

<script lang="ts" setup>
  import { ref, reactive, toRefs } from 'vue';
  import { getRecordList } from '/@/api/workFlow/flowBefore';
  import { formatToDateTime } from '/@/utils/dateUtil';

  interface State {
    loading: boolean;
    list: any[];
  }

  const props = defineProps({
    id: { type: String, default: '' },
    summaryType: { default: 0 },
  });

  const columns = [
    { title: '到达时间', dataIndex: 'creatorTime', key: 'creatorTime', width: 160 },
    { title: '办理人员', dataIndex: 'userName', key: 'userName', width: 100 },
    { title: '办理时间', dataIndex: 'handleTime', key: 'handleTime', width: 160 },
    { title: '办理步骤', dataIndex: 'nodeName', key: 'nodeName', width: 120 },
    { title: '办理结果', dataIndex: 'statusText', key: 'handleStatus', width: 100 },
    { title: '办理意见标题', dataIndex: 'opinionTitle', key: 'opinionTitle', width: 140 },
    { title: '办理意见', dataIndex: 'handleOpinion', key: 'handleOpinion', ellipsis: true },
    { title: '签名时间', dataIndex: 'signTime', key: 'signTime', width: 160 },
  ];

  const state = reactive<State>({
    loading: false,
    list: [],
  });
  const { loading, list } = toRefs(state);

  defineExpose({ init });

  function init() {
    if (!props.id) return;
    state.loading = true;
    const query = { category: '1', type: props.summaryType };
    getRecordList(props.id, query)
      .then(res => {
        const data = res.data || [];
        // 将分组数据展平为列表
        const flatList: any[] = [];
        data.forEach(group => {
          if (group.list && group.list.length) {
            group.list.forEach(item => {
              flatList.push({
                ...item,
                statusText: getStatusText(item.handleStatus),
                fileList: item.fileList ? JSON.parse(item.fileList) : [],
                creatorTime: item.creatorTime ? formatToDateTime(item.creatorTime, 'YYYY-MM-DD HH:mm') : '',
                handleTime: item.handleTime ? formatToDateTime(item.handleTime, 'YYYY-MM-DD HH:mm') : '',
                signTime: item.signTime ? formatToDateTime(item.signTime, 'YYYY-MM-DD HH:mm') : '',
              });
            });
          }
        });
        state.list = flatList;
        state.loading = false;
      })
      .catch(() => {
        state.loading = false;
      });
  }

  function getStatusText(status) {
    const statusMap = {
      0: '退回',
      1: '同意',
      2: '发起',
      3: '撤回',
      4: '终止',
      5: '指派',
      6: '后加签',
      7: '转办',
      8: '变更',
      9: '复活',
      10: '前加签',
      11: '挂起',
      12: '恢复',
      13: '审批人为空自动通过',
      14: '审批人为空自动驳回',
      15: '审批人和发起人相同自动通过',
      16: '审批人审批过自动通过',
      17: '相邻节点审批人相同自动通过',
      18: '进行中',
      19: '委派',
      20: '委派人完成',
      21: '任务完成',
      22: '流程结束',
      23: '节点撤回',
      24: '不同意',
      25: '弃权',
      26: '锁定',
      27: '协办',
    };
    return statusMap[status] || '转审';
  }

  function getTagType(status) {
    if (status == 0 || status == 24) return 'error';
    if (status == 1) return 'success';
    if ([3, 4, 8, 13].includes(status)) return 'warning';
    return 'processing';
  }
</script>

<style lang="less" scoped>
  .record-summary-container {
    height: 100%;
    width: 100%;
    padding: 16px;
    :deep(.ant-table-wrapper) {
      height: 100%;
      .ant-spin-nested-loading,
      .ant-spin-container,
      .ant-table,
      .ant-table-container {
        height: 100%;
      }
    }
  }
</style>
