<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="修改考评分数"
    width="900px"
    :showOkBtn="false"
    :showCancelBtn="false">
    <div class="assessment-table-wrapper">
      <table class="assessment-table">
        <thead>
          <tr>
            <th colspan="8" class="table-header">业务考核情况</th>
          </tr>
          <tr>
            <th rowspan="2" style="width: 60px">序号</th>
            <th rowspan="2" style="width: 120px">考核指标</th>
            <th rowspan="2" style="width: 60px">分数</th>
            <th colspan="5">考评等级与考评标准</th>
          </tr>
          <tr>
            <th style="width: 80px">熟悉<br />20</th>
            <th style="width: 80px">较系统掌握<br />17</th>
            <th style="width: 80px">基本掌握<br />13</th>
            <th style="width: 60px">差<br />10</th>
            <th style="width: 100px">考评</th>
          </tr>
        </thead>
        <tbody>
          <!-- 第1行：专业理论知识 -->
          <tr>
            <td class="center">1</td>
            <td>专业理论知识</td>
            <td class="center">20</td>
            <td class="center">20</td>
            <td class="center">17</td>
            <td class="center">13</td>
            <td class="center">10</td>
            <td>
              <a-input-number v-model:value="scoreItems[0].score" :min="0" :max="20" size="small" style="width: 80px" />
            </td>
          </tr>
          <!-- 第2行：学习、应用新技术的能力 -->
          <tr>
            <td class="center" rowspan="2">2</td>
            <td rowspan="2">学习、应用新<br />技术的能力</td>
            <td class="center" rowspan="2">25</td>
            <td class="center label-row">优</td>
            <td class="center label-row">良</td>
            <td class="center label-row">中</td>
            <td class="center label-row">差</td>
            <td class="center label-row">考评</td>
          </tr>
          <tr>
            <td class="center">25</td>
            <td class="center">21</td>
            <td class="center">16</td>
            <td class="center">12</td>
            <td>
              <a-input-number v-model:value="scoreItems[1].score" :min="0" :max="25" size="small" style="width: 80px" />
            </td>
          </tr>
          <!-- 第3行：解决业务技术问题的能力 -->
          <tr>
            <td class="center" rowspan="2">3</td>
            <td rowspan="2">解决业务技术<br />问题的能力</td>
            <td class="center" rowspan="2">25</td>
            <td class="center label-row">优</td>
            <td class="center label-row">良</td>
            <td class="center label-row">中</td>
            <td class="center label-row">差</td>
            <td class="center label-row">考评</td>
          </tr>
          <tr>
            <td class="center">25</td>
            <td class="center">21</td>
            <td class="center">16</td>
            <td class="center">12</td>
            <td>
              <a-input-number v-model:value="scoreItems[2].score" :min="0" :max="25" size="small" style="width: 80px" />
            </td>
          </tr>
          <!-- 第4行：工作成绩 -->
          <tr>
            <td class="center" rowspan="2">4</td>
            <td rowspan="2">工作成绩</td>
            <td class="center" rowspan="2">30</td>
            <td class="center label-row">突出</td>
            <td class="center label-row">较突出</td>
            <td class="center label-row">一般</td>
            <td class="center label-row">差</td>
            <td class="center label-row">考评</td>
          </tr>
          <tr>
            <td class="center">30</td>
            <td class="center">26</td>
            <td class="center">20</td>
            <td class="center">11</td>
            <td>
              <a-input-number v-model:value="scoreItems[3].score" :min="0" :max="30" size="small" style="width: 80px" />
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 考核结果 -->
      <table class="assessment-table result-table">
        <tr>
          <td rowspan="3" class="label-cell" style="width: 100px">考核结果</td>
          <td class="label-cell" style="width: 100px">加分</td>
          <td style="width: 150px">
            <a-input-number v-model:value="formData.addScore" :min="0" size="small" style="width: 100%" />
          </td>
          <td rowspan="3" class="label-cell" style="width: 80px">总分</td>
          <td rowspan="3" style="width: 100px" class="center total-score">{{ totalScore }}</td>
        </tr>
        <tr>
          <td class="label-cell">业务考核</td>
          <td class="center">{{ businessScore }}</td>
        </tr>
        <tr>
          <td class="label-cell">职业道德考核</td>
          <td>
            <a-select v-model:value="formData.professionalScore" style="width: 100%" size="small" placeholder="请选择">
              <a-select-option value="优">优</a-select-option>
              <a-select-option value="良">良</a-select-option>
              <a-select-option value="中">中</a-select-option>
              <a-select-option value="差">差</a-select-option>
            </a-select>
          </td>
        </tr>
      </table>

      <!-- 科室考评组综合评定意见 -->
      <table class="assessment-table">
        <tr>
          <td class="label-cell vertical-label" rowspan="2" style="width: 80px">
            <div class="vertical-text">科室考评组综合评定意见</div>
          </td>
          <td>
            <div class="rating-section">
              <span>等级：</span>
              <a-radio-group v-model:value="formData.scoreLevel">
                <a-radio value="0">优秀</a-radio>
                <a-radio value="1">合格</a-radio>
                <a-radio value="2">基本合格</a-radio>
                <a-radio value="3">不合格</a-radio>
              </a-radio-group>
            </div>
          </td>
        </tr>
        <tr>
          <td>
            <div class="sign-section">
              <span>考评组长（签章）</span>
              <span class="sign-date">年 &nbsp;&nbsp; 月 &nbsp;&nbsp; 日</span>
            </div>
          </td>
        </tr>
      </table>
    </div>

    <template #footer>
      <a-button @click="handleCancel">
        <template #icon><CloseCircleOutlined /></template>
        取消
      </a-button>
      <a-button type="primary" @click="handleSubmit">
        <template #icon><CheckCircleOutlined /></template>
        保存
      </a-button>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive, computed } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';
  import { CloseCircleOutlined, CheckCircleOutlined } from '@ant-design/icons-vue';
  import { getAssessmentMainDetailByUser, saveAssessmentMain } from '/@/api/hr/assessment';

  defineOptions({ name: 'UpdateAssessmentModal' });

  const emit = defineEmits(['register', 'success']);

  const currentRecord = ref<any>({});

  // 考核项目评分
  const scoreItems = ref([
    { score: undefined as number | undefined },
    { score: undefined as number | undefined },
    { score: undefined as number | undefined },
    { score: undefined as number | undefined },
  ]);

  const formData = reactive({
    id: '',
    addScore: undefined as number | undefined,
    professionalScore: undefined as string | undefined,
    scoreLevel: undefined as string | undefined,
  });

  // 业务考核分数
  const businessScore = computed(() => {
    return scoreItems.value.reduce((sum, item) => sum + (item.score || 0), 0);
  });

  // 总分
  const totalScore = computed(() => {
    return businessScore.value + (formData.addScore || 0);
  });

  const [registerModal, { closeModal, setModalProps }] = useModalInner(async (data) => {
    // 重置数据
    formData.id = '';
    formData.addScore = undefined;
    formData.professionalScore = undefined;
    formData.scoreLevel = undefined;
    scoreItems.value.forEach((item) => {
      item.score = undefined;
    });
    currentRecord.value = {};

    // 支持 records 数组或单条 record
    const records = data?.records || [];
    const record = records.length > 0 ? records[0] : data?.record;

    if (record) {
      formData.id = record.id || '';

      // 加载详情
      try {
        setModalProps({ confirmLoading: true });
        const res = await getAssessmentMainDetailByUser(record.assessmentYear || new Date().getFullYear(), record.userId);
        if (res?.data) {
          const detail = res.data;
          currentRecord.value = detail;

          // 填充考核分数
          formData.addScore = detail.addScore;
          formData.professionalScore = detail.professionalScore;
          formData.scoreLevel = detail.scoreLevel;

          // 填充各项评分
          if (detail.scoreItem1 !== undefined) scoreItems.value[0].score = detail.scoreItem1;
          if (detail.scoreItem2 !== undefined) scoreItems.value[1].score = detail.scoreItem2;
          if (detail.scoreItem3 !== undefined) scoreItems.value[2].score = detail.scoreItem3;
          if (detail.scoreItem4 !== undefined) scoreItems.value[3].score = detail.scoreItem4;
        }
      } catch (error) {
        console.error('加载详情失败:', error);
      } finally {
        setModalProps({ confirmLoading: false });
      }
    }
  });

  function handleCancel() {
    closeModal();
  }

  async function handleSubmit() {
    try {
      setModalProps({ confirmLoading: true });

      const payload = {
        ...currentRecord.value,
        addScore: formData.addScore,
        professionalScore: formData.professionalScore,
        scoreLevel: formData.scoreLevel,
        businessScore: businessScore.value,
        totalScore: totalScore.value,
        scoreItem1: scoreItems.value[0].score,
        scoreItem2: scoreItems.value[1].score,
        scoreItem3: scoreItems.value[2].score,
        scoreItem4: scoreItems.value[3].score,
      };

      await saveAssessmentMain(payload);
      message.success('保存成功');
      closeModal();
      emit('success');
    } catch (error) {
      console.error('保存失败:', error);
      message.error('保存失败');
    } finally {
      setModalProps({ confirmLoading: false });
    }
  }
</script>

<style lang="less" scoped>
  .assessment-table-wrapper {
    padding: 16px;
  }

  .assessment-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 0;
    font-size: 13px;

    th,
    td {
      border: 1px solid #333;
      padding: 8px;
      text-align: left;
      vertical-align: middle;
    }

    th {
      background-color: #fafafa;
      font-weight: 500;
      text-align: center;
    }

    .table-header {
      font-size: 14px;
      font-weight: 600;
      text-align: center;
      background-color: #f5f5f5;
    }

    .center {
      text-align: center;
    }

    .label-row {
      background-color: #fafafa;
      font-weight: 500;
    }

    .label-cell {
      background-color: #fafafa;
      font-weight: 500;
      text-align: center;
    }

    .vertical-label {
      writing-mode: vertical-lr;
      text-align: center;
      width: 40px;
    }

    .vertical-text {
      writing-mode: vertical-rl;
      text-orientation: mixed;
      letter-spacing: 2px;
    }

    .total-score {
      font-size: 16px;
      font-weight: 600;
      color: #1890ff;
    }
  }

  .result-table {
    margin-top: -1px;
  }

  .rating-section {
    padding: 12px 16px;

    :deep(.ant-radio-wrapper) {
      margin-right: 24px;
    }
  }

  .sign-section {
    display: flex;
    justify-content: space-between;
    padding: 20px 40px;

    .sign-date {
      color: #999;
    }
  }
</style>
