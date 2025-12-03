<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="设定分配比例" width="98%" :showOkBtn="true" :showCancelBtn="true" @ok="handleOk">
    <div class="ratio-config-modal">
      <div class="table-wrapper">
        <a-table :columns="columns" :data-source="dataSource" :pagination="false" :scroll="{ x: 2000, y: 400 }" bordered size="small">
          <template #headerCell="{ column }">
            <template v-if="column.key === 'period-prev'">
              <div class="header-group">{{ prevYearLabel }} 年度</div>
            </template>
            <template v-else-if="column.key === 'period-curr'">
              <div class="header-group">{{ currYearLabel }} 年度</div>
            </template>
            <template v-else-if="column.key === 'out-prev'">
              <div class="header-group">{{ prevYearLabel }} 年度</div>
            </template>
            <template v-else-if="column.key === 'out-curr'">
              <div class="header-group">{{ currYearLabel }} 年度</div>
            </template>
          </template>
          <template #bodyCell="{ column, record }">
            <!-- 可编辑的数字输入列（计划优秀人数） -->
            <template v-if="column.editable">
              <a-input-number
                v-model:value="record[column.dataIndex]"
                :min="0"
                size="small"
                style="width: 100%"
                @change="value => handlePlannedCountChange(value, record, column.dataIndex)" />
            </template>
          </template>
        </a-table>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';
  import { getAssessmentConfigItemListWithLastYear, saveAssessmentConfigItems } from '/@/api/hr/assessment';

  defineOptions({ name: 'RatioConfigModal' });

  const emit = defineEmits(['register', 'success']);

  // 当前配置年度（由外部传入），用于动态显示“上一年度 / 本年度”
  const configYear = ref<number | null>(null);
  const currYearLabel = computed(() => configYear.value ?? new Date().getFullYear());
  const prevYearLabel = computed(() => currYearLabel.value - 1);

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
          title: '上一年度',
          key: 'period-prev',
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
          title: '本年度',
          key: 'period-curr',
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
          title: '上一年度',
          key: 'out-prev',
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
          title: '本年度',
          key: 'out-curr',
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

  // 根据“计划优秀人数”与参评人数自动计算“计划优秀率(%)”
  function handlePlannedCountChange(value: number | null, record: any, dataIndex: string) {
    const count = Number(value ?? record[dataIndex] ?? 0);

    if (dataIndex === 'period2025PlannedCount') {
      const total = Number(record.period2025Participants ?? 0);
      record.period2025PlannedCount = count;
      record.period2025PlannedRate = total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0;
    } else if (dataIndex === 'out2025PlannedCount') {
      const total = Number(record.out2025Participants ?? 0);
      record.out2025PlannedCount = count;
      record.out2025PlannedRate = total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0;
    }
  }

  const [registerModal, { closeModal }] = useModalInner(async data => {
    console.log('分配比例弹窗数据:', data);
    const year = data?.configYear;
    configYear.value = typeof year === 'number' ? year : null;

    try {
      const res: any = await getAssessmentConfigItemListWithLastYear({
        configYear: year,
        pageSize: 999,
        currentPage: 1,
        sort: 'DESC',
        sidx: 'deptId',
      });
      console.log('配额配置列表（包含前一年数据）:', res);

      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];

      if (Array.isArray(list)) {
        dataSource.value = list.map((item: any) => {
          const joinNunber = Number(item.joinNunber ?? 0);
          const outJoinNunber = Number(item.outJoinNunber ?? 0);
          const totalParticipants = joinNunber + outJoinNunber;

          return {
            // 原始字段（用于保存）
            id: String(item.id || ''),
            configId: item.configId || '',
            configYear: item.configYear ?? null,
            deptId: item.deptId || '',
            userNumber: Number(item.userNumber ?? 0),
            joinNunber,
            deptuserNumber: Number(item.deptuserNumber ?? 0),
            outJoinNunber,
            innerRemainRatio: Number(item.innerRemainRatio ?? 0),
            outerRemainRatio: Number(item.outerRemainRatio ?? 0),

            // 展示字段
            department: item.deptName || '',
            totalParticipants,

            // 上一年（configYear-1）- 编内
            period2024PlannedRate: Number(item.lastYearRatio ?? 0),
            period2024ActualRate: Number(item.lastYearRealRatio ?? 0),
            period2024ActualCount: 0,
            period2024Remaining: Number(item.lastYearInnerRemainRatio ?? 0),
            period2024Participants: 0,
            period2024PlannedCount: 0,

            // 本年（configYear）- 编内
            period2025Participants: joinNunber,
            period2025PlannedRate: Number(item.ratio ?? 0),
            period2025PlannedCount: Number(item.excellentNumber ?? 0),
            period2025ActualRate: Number(item.realRatio ?? 0),
            period2025ActualCount: Number(item.realExcellentNumber ?? 0),

            // 上一年（configYear-1）- 编外
            out2024PlannedRate: Number(item.lastYearOutRatio ?? 0),
            out2024ActualRate: Number(item.lastYearOutRealRatio ?? 0),
            out2024ActualCount: 0,
            out2024Remaining: Number(item.lastYearOuterRemainRatio ?? 0),
            out2024Participants: 0,
            out2024PlannedRate2: 0,

            // 本年（configYear）- 编外
            out2025Participants: outJoinNunber,
            out2025PlannedRate: Number(item.outRatio ?? 0),
            out2025PlannedCount: Number(item.outExcellentNumber ?? 0),
            out2025ActualRate: Number(item.outRealRatio ?? 0),
            out2025ActualCount: Number(item.outRealExcellentNumber ?? 0),
          };
        });
      }
    } catch (error) {
      console.error('加载配额配置列表失败:', error);
      message.error('加载配额配置失败');
    }
  });

  // 确定按钮：批量保存当前年度配额配置
  async function handleOk() {
    try {
      if (!configYear.value) {
        message.error('缺少配置年度，无法保存');
        return;
      }

      const year = configYear.value;

      const items = dataSource.value.map((row: any) => ({
        id: row.id || undefined,
        configId: row.configId || undefined,
        configYear: year,
        deptId: row.deptId || undefined,
        userNumber: Number(row.userNumber ?? 0),
        joinNunber: Number(row.period2025Participants ?? row.joinNunber ?? 0),
        ratio: Number(row.period2025PlannedRate ?? 0),
        excellentNumber: Number(row.period2025PlannedCount ?? 0),
        realRatio: Number(row.period2025ActualRate ?? 0),
        realExcellentNumber: Number(row.period2025ActualCount ?? 0),
        deptuserNumber: Number(row.deptuserNumber ?? 0),
        outJoinNunber: Number(row.out2025Participants ?? row.outJoinNunber ?? 0),
        outRatio: Number(row.out2025PlannedRate ?? 0),
        outExcellentNumber: Number(row.out2025PlannedCount ?? 0),
        outRealRatio: Number(row.out2025ActualRate ?? 0),
        outRealExcellentNumber: Number(row.out2025ActualCount ?? 0),
        innerRemainRatio: Number(row.innerRemainRatio ?? 0),
        outerRemainRatio: Number(row.outerRemainRatio ?? 0),
      }));

      await saveAssessmentConfigItems({
        year,
        items,
      });

      message.success('保存成功');
      closeModal();
      emit('success');
    } catch (error) {
      console.error('保存配额配置失败:', error);
      message.error('保存失败');
    }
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
