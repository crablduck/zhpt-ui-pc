<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="智能分析结果如下："
    width="95%"
    :showOkBtn="false"
    :showCancelBtn="true"
    cancelText="关闭">
    <div class="intelligent-analysis-modal">
      <div class="action-buttons">
        <a-space>
          <a-button type="primary" @click="handleBatchAdjust">
            批量调整
          </a-button>
          <a-button @click="handleReanalyze">
            重新分析
          </a-button>
        </a-space>
      </div>

      <a-table
        :columns="columns"
        :data-source="dataSource"
        :pagination="false"
        :row-selection="rowSelection"
        bordered
        size="middle"
        row-key="id">
        <template #bodyCell="{ column, record }">
          <!-- 操作列 -->
          <template v-if="column.key === 'action'">
            <a-space>
              <a @click="handleAdjust(record)">调整</a>
              <a @click="handleIgnore(record)">忽略</a>
            </a-space>
          </template>
        </template>
      </a-table>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';

  defineOptions({ name: 'IntelligentAnalysisModal' });

  const emit = defineEmits(['register', 'success']);

  // 表格列定义
  const columns = [
    {
      title: '工号',
      dataIndex: 'employeeNo',
      width: 100,
      align: 'center',
    },
    {
      title: '姓名',
      dataIndex: 'name',
      width: 100,
      align: 'center',
    },
    {
      title: '建议考评方式',
      dataIndex: 'suggestedMethod',
      width: 120,
      align: 'center',
    },
    {
      title: '当前考评方式',
      dataIndex: 'currentMethod',
      width: 120,
      align: 'center',
    },
    {
      title: '智能分析依据',
      dataIndex: 'analysisBasis',
      width: 400,
      align: 'left',
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      align: 'center',
      fixed: 'right',
    },
  ];

  // Mock 数据
  const dataSource = ref([
    {
      id: '1',
      employeeNo: 'XXX',
      name: 'XXX',
      suggestedMethod: '不定等次',
      currentMethod: '正常考评',
      analysisBasis:
        '对初次就业的事业单位工作人员，在本单位工作不满考核年度半年的（含试用期），参加年度考核，只写评语，不确定档次。',
    },
    {
      id: '2',
      employeeNo: 'XXX',
      name: 'XXX',
      suggestedMethod: '不定等次',
      currentMethod: '正常考评',
      analysisBasis:
        '对非初次就业的工作人员，当年在其他单位工作时间与本单位工作时间合并计算，不满考核年度半年的（含试用期），参加年度考核，只写评语，不确定档次',
    },
    {
      id: '3',
      employeeNo: 'XXX',
      name: 'XXX',
      suggestedMethod: '不定等次',
      currentMethod: '正常考评',
      analysisBasis:
        '病假、事假、非单位派出外出学习培训累计超过考核年度半年的事业单位工作人员，参加年度考核，不确定档次',
    },
    {
      id: '4',
      employeeNo: 'XXX',
      name: 'XXX',
      suggestedMethod: '正常考评',
      currentMethod: '不定等次',
      analysisBasis: '女职工按规定休体产假超过考核年度半年的，参加年度考核，确定档次',
    },
  ]);

  // 选中的行
  const selectedRowKeys = ref<string[]>([]);
  const rowSelection = reactive({
    selectedRowKeys: selectedRowKeys,
    onChange: (keys: string[]) => {
      selectedRowKeys.value = keys;
    },
  });

  const [registerModal, { closeModal }] = useModalInner((data) => {
    console.log('智能分析弹窗数据:', data);
    // TODO: 根据传入的数据进行智能分析
    // 这里可以调用接口获取分析结果
  });

  // 批量调整
  function handleBatchAdjust() {
    if (selectedRowKeys.value.length === 0) {
      message.warning('请先选择要调整的人员');
      return;
    }
    console.log('批量调整:', selectedRowKeys.value);
    message.success(`已批量调整 ${selectedRowKeys.value.length} 条记录`);
    // TODO: 实现批量调整逻辑
  }

  // 重新分析
  function handleReanalyze() {
    console.log('重新分析');
    message.info('正在重新分析...');
    // TODO: 调用接口重新分析
  }

  // 调整单条
  function handleAdjust(record: any) {
    console.log('调整:', record);
    message.success('已调整');
    // TODO: 实现单条调整逻辑
  }

  // 忽略
  function handleIgnore(record: any) {
    console.log('忽略:', record);
    // 从列表中移除该记录
    const index = dataSource.value.findIndex((item) => item.id === record.id);
    if (index !== -1) {
      dataSource.value.splice(index, 1);
      message.success('已忽略');
    }
  }

  defineExpose({});
</script>

<style lang="less" scoped>
  .intelligent-analysis-modal {
    .action-buttons {
      margin-bottom: 16px;
    }

    :deep(.ant-table) {
      font-size: 13px;
    }
  }
</style>
