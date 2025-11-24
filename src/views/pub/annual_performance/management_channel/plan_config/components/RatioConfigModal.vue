<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="设定分配比例"
    width="98%"
    :showOkBtn="true"
    :showCancelBtn="true"
    @ok="handleOk">
    <div class="ratio-config-modal">
      <div class="table-wrapper">
        <a-table
          :columns="columns"
          :data-source="dataSource"
          :pagination="false"
          :scroll="{ x: 2000 }"
          bordered
          size="small">
          <template #headerCell="{ column }">
            <template v-if="column.key === 'period-2024'">
              <div class="header-group">2024 年度</div>
            </template>
            <template v-else-if="column.key === 'period-2025'">
              <div class="header-group">2025 年度</div>
            </template>
            <template v-else-if="column.key === 'out-2024'">
              <div class="header-group">2024 年度</div>
            </template>
            <template v-else-if="column.key === 'out-2025'">
              <div class="header-group">2025 年度</div>
            </template>
          </template>
          <template #bodyCell="{ column, record, index }">
            <!-- 可编辑的数字输入列 -->
            <template v-if="column.editable">
              <a-input-number
                v-model:value="record[column.dataIndex]"
                :min="0"
                :max="column.dataIndex.includes('率') ? 100 : undefined"
                :precision="1"
                size="small"
                style="width: 100%" />
            </template>
          </template>
        </a-table>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';

  defineOptions({ name: 'RatioConfigModal' });

  const emit = defineEmits(['register', 'success']);

  // 表格列定义
  const columns = ref([
    {
      title: '科室',
      dataIndex: 'department',
      key: 'department',
      width: 120,
      fixed: 'left',
      align: 'center',
    },
    {
      title: '总参评人数',
      dataIndex: 'totalParticipants',
      key: 'totalParticipants',
      width: 100,
      fixed: 'left',
      align: 'center',
    },
    {
      title: '编内',
      key: 'period',
      align: 'center',
      children: [
        {
          title: '2024 年度',
          key: 'period-2024',
          align: 'center',
          children: [
            {
              title: '计划优秀率(%)',
              dataIndex: 'period2024PlannedRate',
              key: 'period2024PlannedRate',
              width: 100,
              align: 'center',
            },
            {
              title: '实际优秀率(%)',
              dataIndex: 'period2024ActualRate',
              key: 'period2024ActualRate',
              width: 100,
              align: 'center',
            },
            {
              title: '剩余(%)',
              dataIndex: 'period2024Remaining',
              key: 'period2024Remaining',
              width: 80,
              align: 'center',
            },
          ],
        },
        {
          title: '2025 年度',
          key: 'period-2025',
          align: 'center',
          children: [
            {
              title: '参评人数',
              dataIndex: 'period2025Participants',
              key: 'period2025Participants',
              width: 90,
              align: 'center',
            },
            {
              title: '计划优秀率(%)',
              dataIndex: 'period2025PlannedRate',
              key: 'period2025PlannedRate',
              width: 100,
              align: 'center',
            },
            {
              title: '计划优秀人数',
              dataIndex: 'period2025PlannedCount',
              key: 'period2025PlannedCount',
              width: 110,
              align: 'center',
              editable: true,
            },
            {
              title: '实际优秀率(%)',
              dataIndex: 'period2025ActualRate',
              key: 'period2025ActualRate',
              width: 100,
              align: 'center',
            },
            {
              title: '实际优秀人数',
              dataIndex: 'period2025ActualCount',
              key: 'period2025ActualCount',
              width: 110,
              align: 'center',
            },
          ],
        },
      ],
    },
    {
      title: '编外',
      key: 'out',
      align: 'center',
      children: [
        {
          title: '2024 年度',
          key: 'out-2024',
          align: 'center',
          children: [
            {
              title: '计划优秀率(%)',
              dataIndex: 'out2024PlannedRate',
              key: 'out2024PlannedRate',
              width: 100,
              align: 'center',
            },
            {
              title: '实际优秀率(%)',
              dataIndex: 'out2024ActualRate',
              key: 'out2024ActualRate',
              width: 100,
              align: 'center',
            },
            {
              title: '剩余(%)',
              dataIndex: 'out2024Remaining',
              key: 'out2024Remaining',
              width: 80,
              align: 'center',
            },
          ],
        },
        {
          title: '2025 年度',
          key: 'out-2025',
          align: 'center',
          children: [
            {
              title: '参评人数',
              dataIndex: 'out2025Participants',
              key: 'out2025Participants',
              width: 90,
              align: 'center',
            },
            {
              title: '计划优秀率(%)',
              dataIndex: 'out2025PlannedRate',
              key: 'out2025PlannedRate',
              width: 100,
              align: 'center',
            },
            {
              title: '计划优秀人数',
              dataIndex: 'out2025PlannedCount',
              key: 'out2025PlannedCount',
              width: 110,
              align: 'center',
              editable: true,
            },
            {
              title: '实际优秀率(%)',
              dataIndex: 'out2025ActualRate',
              key: 'out2025ActualRate',
              width: 100,
              align: 'center',
            },
            {
              title: '实际优秀人数',
              dataIndex: 'out2025ActualCount',
              key: 'out2025ActualCount',
              width: 110,
              align: 'center',
            },
          ],
        },
      ],
    },
  ]);

  // Mock 数据
  const dataSource = ref([
    {
      id: '1',
      department: '党委办公室',
      totalParticipants: 1,
      period2024PlannedRate: 0.0,
      period2024ActualRate: 0.0,
      period2024ActualCount: 0,
      period2024Remaining: 0.0,
      period2024Participants: 1,
      period2024PlannedCount: 0,
      period2025PlannedRate: 0.0,
      period2025ActualRate: 0.0,
      period2025ActualCount: 0,
      out2024PlannedRate: 0.0,
      out2024ActualRate: 0.0,
      out2024ActualCount: 0,
      out2024Remaining: 0.0,
      out2024Participants: 0,
      out2024PlannedRate2: 0.0,
      out2025PlannedRate: 0.0,
      out2025ActualRate: 0.0,
      out2025ActualCount: 0,
    },
    {
      id: '2',
      department: '党委组织部',
      totalParticipants: 2,
      period2024PlannedRate: 0.0,
      period2024ActualRate: 0.0,
      period2024ActualCount: 0,
      period2024Remaining: 0.0,
      period2024Participants: 2,
      period2024PlannedCount: 0,
      period2025PlannedRate: 0.0,
      period2025ActualRate: 0.0,
      period2025ActualCount: 0,
      out2024PlannedRate: 0.0,
      out2024ActualRate: 0.0,
      out2024ActualCount: 0,
      out2024Remaining: 0.0,
      out2024Participants: 0,
      out2024PlannedRate2: 0.0,
      out2025PlannedRate: 0.0,
      out2025ActualRate: 0.0,
      out2025ActualCount: 0,
    },
    {
      id: '3',
      department: '党委宣传部',
      totalParticipants: 2,
      period2024PlannedRate: 0.0,
      period2024ActualRate: 0.0,
      period2024ActualCount: 0,
      period2024Remaining: 0.0,
      period2024Participants: 2,
      period2024PlannedCount: 0,
      period2025PlannedRate: 0.0,
      period2025ActualRate: 0.0,
      period2025ActualCount: 0,
      out2024PlannedRate: 0.0,
      out2024ActualRate: 0.0,
      out2024ActualCount: 0,
      out2024Remaining: 0.0,
      out2024Participants: 0,
      out2024PlannedRate2: 0.0,
      out2025PlannedRate: 0.0,
      out2025ActualRate: 0.0,
      out2025ActualCount: 0,
    },
    {
      id: '4',
      department: '纪检办公室',
      totalParticipants: 3,
      period2024PlannedRate: 0.0,
      period2024ActualRate: 0.0,
      period2024ActualCount: 0,
      period2024Remaining: 0.0,
      period2024Participants: 3,
      period2024PlannedCount: 0,
      period2025PlannedRate: 0.0,
      period2025ActualRate: 0.0,
      period2025ActualCount: 0,
      out2024PlannedRate: 0.0,
      out2024ActualRate: 0.0,
      out2024ActualCount: 0,
      out2024Remaining: 0.0,
      out2024Participants: 0,
      out2024PlannedRate2: 0.0,
      out2025PlannedRate: 0.0,
      out2025ActualRate: 0.0,
      out2025ActualCount: 0,
    },
    {
      id: '5',
      department: '廉政性工作办公室',
      totalParticipants: 4,
      period2024PlannedRate: 0.0,
      period2024ActualRate: 0.0,
      period2024ActualCount: 0,
      period2024Remaining: 0.0,
      period2024Participants: 4,
      period2024PlannedCount: 0,
      period2025PlannedRate: 0.0,
      period2025ActualRate: 0.0,
      period2025ActualCount: 0,
      out2024PlannedRate: 0.0,
      out2024ActualRate: 0.0,
      out2024ActualCount: 0,
      out2024Remaining: 0.0,
      out2024Participants: 0,
      out2024PlannedRate2: 0.0,
      out2025PlannedRate: 0.0,
      out2025ActualRate: 0.0,
      out2025ActualCount: 0,
    },
    {
      id: '6',
      department: '工资与办公室',
      totalParticipants: 2,
      period2024PlannedRate: 100.0,
      period2024ActualRate: 100.0,
      period2024ActualCount: 0,
      period2024Remaining: 0.0,
      period2024Participants: 1,
      period2024PlannedCount: 4,
      period2025PlannedRate: 0.0,
      period2025ActualRate: 0.0,
      period2025ActualCount: 0,
      out2024PlannedRate: 400.0,
      out2024ActualRate: 0.0,
      out2024ActualCount: 0,
      out2024Remaining: 400.0,
      out2024Participants: 1,
      out2024PlannedRate2: 4.0,
      out2025PlannedRate: 0.0,
      out2025ActualRate: 0.0,
      out2025ActualCount: 0,
    },
    {
      id: '7',
      department: '幼儿园',
      totalParticipants: 20,
      period2024PlannedRate: 0.0,
      period2024ActualRate: 0.0,
      period2024ActualCount: 0,
      period2024Remaining: 0.0,
      period2024Participants: 0,
      period2024PlannedCount: 0,
      period2025PlannedRate: 0.0,
      period2025ActualRate: 0.0,
      period2025ActualCount: 0,
      out2024PlannedRate: 154.0,
      out2024ActualRate: 19.0,
      out2024ActualCount: 0,
      out2024Remaining: 135.0,
      out2024Participants: 20,
      out2024PlannedRate2: 31.0,
      out2025PlannedRate: 0.0,
      out2025ActualRate: 0.0,
      out2025ActualCount: 0,
    },
    {
      id: '8',
      department: '院办公室',
      totalParticipants: 22,
      period2024PlannedRate: 20.0,
      period2024ActualRate: 0.0,
      period2024ActualCount: 0,
      period2024Remaining: 20.0,
      period2024Participants: 14,
      period2024PlannedCount: 5,
      period2025PlannedRate: 0.0,
      period2025ActualRate: 0.0,
      period2025ActualCount: 0,
      out2024PlannedRate: 12.0,
      out2024ActualRate: 0.0,
      out2024ActualCount: 0,
      out2024Remaining: 12.0,
      out2024Participants: 8,
      out2024PlannedRate2: 2.0,
      out2025PlannedRate: 0.0,
      out2025ActualRate: 0.0,
      out2025ActualCount: 0,
    },
    {
      id: '9',
      department: '人力资源处',
      totalParticipants: 11,
      period2024PlannedRate: 18.0,
      period2024ActualRate: 0.0,
      period2024ActualCount: 0,
      period2024Remaining: 18.0,
      period2024Participants: 11,
      period2024PlannedCount: 4,
      period2025PlannedRate: 0.0,
      period2025ActualRate: 0.0,
      period2025ActualCount: 0,
      out2024PlannedRate: 0.0,
      out2024ActualRate: 0.0,
      out2024ActualCount: 0,
      out2024Remaining: 0.0,
      out2024Participants: 0,
      out2024PlannedRate2: 0.0,
      out2025PlannedRate: 0.0,
      out2025ActualRate: 0.0,
      out2025ActualCount: 0,
    },
  ]);

  const [registerModal, { closeModal }] = useModalInner((data) => {
    console.log('分配比例弹窗数据:', data);
    // TODO: 根据传入的数据加载分配比例
  });

  // 确定按钮
  function handleOk() {
    console.log('保存分配比例:', dataSource.value);
    // TODO: 调用接口保存数据
    message.success('保存成功');
    closeModal();
    emit('success');
  }

  defineExpose({});
</script>

<style lang="less" scoped>
  .ratio-config-modal {
    .table-wrapper {
      :deep(.ant-table) {
        font-size: 12px;

        .header-group {
          font-weight: 600;
          text-align: center;
        }

        .ant-table-thead > tr > th {
          padding: 8px 4px;
          text-align: center;
        }

        .ant-table-tbody > tr > td {
          padding: 4px;
        }

        .ant-input-number {
          width: 100%;
        }
      }
    }
  }
</style>
