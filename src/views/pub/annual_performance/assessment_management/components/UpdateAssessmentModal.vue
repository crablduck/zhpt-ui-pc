<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="修改考评分数" width="900px" :showOkBtn="false" :showCancelBtn="false">
    <Spin :spinning="loading">
      <div class="assessment-table-wrapper">
        <table class="assessment-table">
          <thead>
            <tr>
              <th colspan="8" class="table-header">业务考核情况</th>
            </tr>
            <tr>
              <th style="width: 60px">序号</th>
              <th style="width: 120px">考核指标</th>
              <th style="width: 60px">分数</th>
              <th colspan="5">考评等级与考评标准</th>
            </tr>
          </thead>
          <tbody>
            <!-- 动态渲染考核指标 -->
            <template v-for="(item, index) in quotasItems" :key="'quotas-' + index">
              <!-- 第一行：等级名称 -->
              <tr>
                <td class="center" rowspan="2">{{ item.index }}</td>
                <td rowspan="2">{{ item.title }}</td>
                <td class="center" rowspan="2">{{ item.score }}</td>
                <td v-for="(child, cIdx) in item.children.slice(0, 4)" :key="'name-' + cIdx" class="center label-row">
                  {{ child.title }}
                </td>
                <td v-for="n in Math.max(0, 4 - item.children.length)" :key="'empty-name-' + n" class="center label-row"></td>
                <td class="center label-row">考评</td>
              </tr>
              <!-- 第二行：分数值 + 输入框 -->
              <tr>
                <td v-for="(child, cIdx) in item.children.slice(0, 4)" :key="'score-' + cIdx" class="center">
                  {{ child.score }}
                </td>
                <td v-for="n in Math.max(0, 4 - item.children.length)" :key="'empty-score-' + n" class="center"></td>
                <td>
                  <a-input-number
                    v-model:value="scoreMap[item.id]"
                    :min="0"
                    :max="item.score"
                    size="small"
                    style="width: 80px"
                  />
                </td>
              </tr>
            </template>
            <!-- 如果没有数据 -->
            <tr v-if="quotasItems.length === 0">
              <td colspan="8" class="center">暂无考核指标数据</td>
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
              <zhpt-dict-select
                v-model:value="formData.professionalLevel"
                dictCode="ProfessionalLevel"
                placeholder="请选择"
                size="small"
                style="width: 100%"
              />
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
                  <a-radio v-for="item in ratingOptions" :key="item.enCode" :value="item.enCode">
                    {{ item.fullName }}
                  </a-radio>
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
    </Spin>

    <template #footer>
      <a-button @click="handleCancel">
        <template #icon><CloseCircleOutlined /></template>
        取消
      </a-button>
      <a-button type="primary" @click="handleSubmit" :loading="submitting">
        <template #icon><CheckCircleOutlined /></template>
        保存
      </a-button>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive, computed, onMounted } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Spin, message } from 'ant-design-vue';
  import { CloseCircleOutlined, CheckCircleOutlined } from '@ant-design/icons-vue';
  import { getAuditPersonAllInfo, updatePersonScore } from '/@/api/hr/assessment';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';

  defineOptions({ name: 'UpdateAssessmentModal' });

  const emit = defineEmits(['register', 'success']);

  const loading = ref(false);
  const submitting = ref(false);
  const detailData = ref<any>({});
  const ratingOptions = ref<any[]>([]);
  const scoreMap = reactive<Record<string, number | undefined>>({});

  const formData = reactive({
    addScore: undefined as number | undefined,
    professionalLevel: undefined as string | undefined,
    scoreLevel: undefined as string | undefined,
  });

  // 从 templateTree 提取考核指标
  const quotasItems = computed(() => {
    const templateTree = detailData.value?.templateTree?.templateTree || [];
    if (!templateTree.length) return [];

    const templateId = detailData.value?.templateTree?.id;
    const parentItems = templateTree
      .filter((item: any) => item.parentId === templateId)
      .sort((a: any, b: any) => (a.sortSeq || 0) - (b.sortSeq || 0));

    return parentItems.map((parent: any, index: number) => {
      const children = templateTree
        .filter((item: any) => item.parentId === parent.id)
        .sort((a: any, b: any) => (a.sortSeq || 0) - (b.sortSeq || 0));

      return {
        index: index + 1,
        id: parent.id,
        title: parent.title || '',
        score: parent.score || 0,
        children: children,
      };
    });
  });

  // 业务考核分数
  const businessScore = computed(() => {
    const values = Object.values(scoreMap) as (number | undefined)[];
    return values.reduce((sum, val) => sum + (val || 0), 0);
  });

  // 总分
  const totalScore = computed(() => {
    return businessScore.value + (formData.addScore || 0);
  });

  // 加载字典
  async function loadRatingDict() {
    try {
      const res = await getDictionaryDataSelector('PerformanceRating');
      ratingOptions.value = (res as any)?.data?.list || (res as any)?.data || [];
    } catch (error) {
      console.error('加载考评等级字典失败:', error);
    }
  }

  onMounted(() => {
    loadRatingDict();
  });

  const [registerModal, { closeModal }] = useModalInner(async (data) => {
    // 重置数据
    detailData.value = {};
    Object.keys(scoreMap).forEach((key) => delete scoreMap[key]);
    formData.addScore = undefined;
    formData.professionalLevel = undefined;
    formData.scoreLevel = undefined;

    const records = data?.records || [];
    const record = records.length > 0 ? records[0] : data?.record;

    if (!record) return;

    loading.value = true;
    try {
      const res = await getAuditPersonAllInfo(record.assessmentYear || new Date().getFullYear(), record.id);
      detailData.value = (res as any)?.data || res || {};

      // 填充表单数据
      const auditMember = detailData.value?.auditMember || {};
      formData.addScore = auditMember.addScore;
      formData.professionalLevel = auditMember.professionalLevel || detailData.value?.professionalLevel;
      formData.scoreLevel = auditMember.scoreLevel || detailData.value?.scoreLevel;

      // 填充已有评分
      const quotascoreList = auditMember.quotascoreList || [];
      quotascoreList.forEach((item: any) => {
        if (item.quotasId) {
          scoreMap[item.quotasId] = item.score;
        }
      });
    } catch (error) {
      console.error('加载详情失败:', error);
      message.error('加载详情失败');
    } finally {
      loading.value = false;
    }
  });

  function handleCancel() {
    closeModal();
  }

  async function handleSubmit() {
    submitting.value = true;
    try {
      const auditMember = detailData.value?.auditMember || {};

      // 构建 quotascoreList
      const quotascoreList = quotasItems.value.map((item: any) => ({
        assessmentId: detailData.value?.id,
        quotasId: item.id,
        quotasName: item.title,
        score: scoreMap[item.id] || 0,
      }));

      const payload = {
        assessmentId: detailData.value?.id,
        Id: auditMember.assessmentId || detailData.value?.id,
        deptName: detailData.value?.deptName,
        assessmentYear: detailData.value?.assessmentYear,
        userId: detailData.value?.userId,
        staffNumber: detailData.value?.staffNumber,
        realName: detailData.value?.realName,
        assessmentType: detailData.value?.assessmentType,
        assessmentTypeName: detailData.value?.assessmentTypeName || auditMember.assessmentTypeName,
        templateId: detailData.value?.templateId,
        businessScore: businessScore.value,
        addScore: formData.addScore || 0,
        professionalScore: auditMember.professionalScore || 0,
        professionalLevel: formData.professionalLevel,
        totalScore: totalScore.value,
        scoreLevel: formData.scoreLevel,
        scoreLevelName: ratingOptions.value.find((r) => r.enCode === formData.scoreLevel)?.fullName || '',
        note: auditMember.note,
        isScored: true,
        flowStatus: detailData.value?.flowStatus,
        quotascoreList: quotascoreList,
      };

      await updatePersonScore(payload);
      message.success('保存成功');
      closeModal();
      emit('success');
    } catch (error) {
      console.error('保存失败:', error);
      message.error('保存失败');
    } finally {
      submitting.value = false;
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
