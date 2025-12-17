<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="智能分析结果如下：" width="95%" :showOkBtn="false" :showCancelBtn="true" cancelText="关闭">
    <div class="intelligent-analysis-modal">
      <div class="action-buttons">
        <a-space>
          <a-button type="primary" @click="handleBatchAdjust"> 批量调整 </a-button>
          <a-button @click="handleReanalyze"> 重新分析 </a-button>
        </a-space>
      </div>

      <a-table
        :columns="columns"
        :data-source="dataSource"
        :pagination="false"
        :row-selection="rowSelection"
        :loading="loading"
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
  import {
    getAssessmentDeptpoolSmartAnalysis,
    batchAdjustAssessmentDeptpool,
    ignoreAnalysisAssessmentDeptpool,
    excludeUser,
    type SmartAnalysisItem,
  } from '/@/api/hr/assessment';

  defineOptions({ name: 'IntelligentAnalysisModal' });

  const emit = defineEmits(['register', 'success']);

  // 表格列定义
  const columns = [
    {
      title: '工号',
      dataIndex: 'staffNumber',
      key: 'staffNumber',
      width: 100,
      align: 'center',
    },
    {
      title: '姓名',
      dataIndex: 'realName',
      key: 'realName',
      width: 100,
      align: 'center',
    },
    {
      title: '建议考评方式',
      dataIndex: 'suggestedMethod',
      key: 'suggestedMethod',
      width: 120,
      align: 'center',
    },
    {
      title: '当前考评方式',
      dataIndex: 'currentMethod',
      key: 'currentMethod',
      width: 120,
      align: 'center',
    },
    {
      title: '智能分析依据',
      dataIndex: 'analysisBasis',
      key: 'analysisBasis',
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

  // 表格数据
  const dataSource = ref<(SmartAnalysisItem & { id: string })[]>([]);
  const loading = ref(false);

  // 保存参数，用于后续操作
  const currentParams = ref<{ assessmentYear: number; deptPoolId: string } | null>(null);

  // 选中的行
  const selectedRowKeys = ref<string[]>([]);
  const rowSelection = reactive({
    selectedRowKeys: selectedRowKeys,
    onChange: (keys: string[]) => {
      selectedRowKeys.value = keys;
    },
  });

  const [registerModal, { closeModal }] = useModalInner(async data => {
    console.log('智能分析弹窗数据:', data);
    // 调用接口获取智能分析结果
    if (data?.assessmentYear && data?.deptPoolId) {
      // 保存参数
      currentParams.value = {
        assessmentYear: data.assessmentYear,
        deptPoolId: data.deptPoolId,
      };
      await loadSmartAnalysisData(data.assessmentYear, data.deptPoolId);
    } else {
      message.error('缺少必要参数');
      dataSource.value = [];
      currentParams.value = null;
    }
  });

  // 加载智能分析数据
  async function loadSmartAnalysisData(assessmentYear: number, deptPoolId: string) {
    loading.value = true;
    try {
      const res = await getAssessmentDeptpoolSmartAnalysis(assessmentYear, deptPoolId);
      const list = res.data || [];
      // 为每条记录添加唯一 id（使用索引）
      dataSource.value = list.map((item, index) => ({
        ...item,
        id: `${deptPoolId}_${index}_${item.staffNumber}`,
      }));
      if (dataSource.value.length === 0) {
        message.info('暂无智能分析数据');
      }
    } catch (error) {
      console.error('加载智能分析数据失败:', error);
      message.error('加载智能分析数据失败');
      dataSource.value = [];
    } finally {
      loading.value = false;
    }
  }

  // 批量调整
  async function handleBatchAdjust() {
    if (!currentParams.value) {
      message.error('缺少必要参数');
      return;
    }

    try {
      await batchAdjustAssessmentDeptpool(currentParams.value.assessmentYear, currentParams.value.deptPoolId);
      message.success('批量调整成功');
      // 刷新智能分析表格
      await loadSmartAnalysisData(currentParams.value.assessmentYear, currentParams.value.deptPoolId);
    } catch (error) {
      console.error('批量调整失败:', error);
      message.error('批量调整失败');
    }
  }

  // 重新分析
  async function handleReanalyze() {
    if (!currentParams.value) {
      message.error('缺少必要参数');
      return;
    }

    // 刷新表格
    await loadSmartAnalysisData(currentParams.value.assessmentYear, currentParams.value.deptPoolId);
    message.success('已刷新');
  }

  // 调整单条
  async function handleAdjust(record: any) {
    if (!currentParams.value) {
      message.error('缺少必要参数');
      return;
    }

    try {
      // 直接将表格数据作为参数上传
      await excludeUser({
        ...record,
        assessmentYear: currentParams.value.assessmentYear,
        deptPoolId: currentParams.value.deptPoolId,
        // 如果 record 中没有这些字段，使用空字符串或默认值
        userId: record.userId || '',
        notJoinType: record.notJoinType || '',
        notJoinReason: record.notJoinReason || '',
        assessmentId: record.assessmentId || '',
      });
      message.success('调整成功');
      // 刷新表格
      await loadSmartAnalysisData(currentParams.value.assessmentYear, currentParams.value.deptPoolId);
    } catch (error) {
      console.error('调整失败:', error);
      message.error('调整失败');
    }
  }

  // 忽略
  async function handleIgnore(record: any) {
    if (!record.deptpoolUserId) {
      message.error('缺少必要参数 deptpoolUserId');
      return;
    }

    try {
      await ignoreAnalysisAssessmentDeptpool(record.deptpoolUserId);
      message.success('已忽略');
      // 刷新表格
      if (currentParams.value) {
        await loadSmartAnalysisData(currentParams.value.assessmentYear, currentParams.value.deptPoolId);
      }
    } catch (error) {
      console.error('忽略失败:', error);
      message.error('忽略失败');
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
