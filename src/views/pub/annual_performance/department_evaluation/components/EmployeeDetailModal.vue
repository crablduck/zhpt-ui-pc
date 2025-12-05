<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="人员详情" :footer="null" width="90%">
    <Spin :spinning="loading">
      <div class="employee-detail">
      <!-- 标题 -->
      <div class="detail-title">福州大学附属省立医院合同制专技人员年度业务考核表</div>

      <!-- 考核年度 -->
      <table class="detail-table" border="1" cellspacing="0" cellpadding="0">
        <tr>
          <td colspan="6" class=""></td>
          <td colspan="1" class="text-right">
            <strong>考核年度:</strong>
          </td>
          <td colspan="1" class="text-left">
            <strong>{{ assessmentYear }}</strong></td
          >
        </tr>
        <!-- 基本信息行 -->
        <tr>
          <td class="label-cell">姓名</td>
          <td>{{ employeeData.name }}</td>
          <td class="label-cell">科室</td>
          <td>{{ employeeData.department }}</td>
          <td class="label-cell">出生年月</td>
          <td>{{ employeeData.birthDate }}</td>
          <td class="label-cell">职务职称</td>
          <td>{{ employeeData.position }}</td>
        </tr>
        <!-- 本年度主要工作成绩 -->
        <tr>
          <td class="label-cell vertical-label">本年度主要工作成绩</td>
          <td colspan="7" class="content-cell">
            <div class="work-content">
              <p v-if="detailData?.workPerformance" style="white-space: pre-wrap;">{{ detailData.workPerformance }}</p>
              <p v-else style="color: #999;">暂无工作成绩</p>
            </div>
          </td>
        </tr>
        <!-- 本年度发表的主要论文、著作情况 -->
        <tr>
          <td :rowspan="paperRows" class="label-cell vertical-label">本年度发表的主要论文、著作情况</td>
          <td colspan="4" class="sub-header">题目</td>
          <td colspan="2" class="sub-header">何时何刊物发表或出版</td>
          <td class="sub-header">第几作者</td>
        </tr>
        <tr v-if="paperList.length === 0">
          <td colspan="7" class="empty-cell" style="text-align: center; color: #999;">暂无论文</td>
        </tr>
        <tr v-for="(paper, index) in paperList" :key="`paper-${index}`">
          <td colspan="4">{{ paper.title || '-' }}</td>
          <td colspan="2">{{ formatPublishInfo(paper) }}</td>
          <td>{{ paper.authorOrder || '-' }}</td>
        </tr>
        <tr v-for="i in emptyPaperRows" :key="`empty-paper-${i}`">
          <td colspan="4" class="empty-cell"></td>
          <td colspan="2" class="empty-cell"></td>
          <td class="empty-cell"></td>
        </tr>
        <!-- 本年度奖项情况 -->
        <tr>
          <td :rowspan="awardRows" class="label-cell vertical-label">本年度奖项情况（含科技奖、综合奖及主要建议）</td>
          <td colspan="4" class="sub-header">项目名称</td>
          <td colspan="2" class="sub-header">获奖等级、批准机关</td>
          <td class="sub-header">第几作者</td>
        </tr>
        <tr v-if="awardList.length === 0">
          <td colspan="7" class="empty-cell" style="text-align: center; color: #999;">暂无奖项</td>
        </tr>
        <tr v-for="(award, index) in awardList" :key="`award-${index}`">
          <td colspan="4">{{ award.title || '-' }}</td>
          <td colspan="2">{{ [award.awardLevel, award.approvingAuthority].filter(Boolean).join('、') || '-' }}</td>
          <td>{{ award.authorOrder || '-' }}</td>
        </tr>
        <tr v-for="i in emptyAwardRows" :key="`empty-award-${i}`">
          <td colspan="4" class="empty-cell"></td>
          <td colspan="2" class="empty-cell"></td>
          <td class="empty-cell"></td>
        </tr>
      </table>
      </div>
    </Spin>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Spin, message } from 'ant-design-vue';
  import { getAssessmentMainDetailByUser } from '/@/api/hr/assessment';
  import dayjs from 'dayjs';

  defineOptions({ name: 'EmployeeDetailModal' });

  const emit = defineEmits(['register']);

  const assessmentYear = ref<string | number>(2025);
  const currentRecord = ref<any>(null);
  const detailData = ref<any>(null);
  const loading = ref(false);

  const [registerModal] = useModalInner(async (data) => {
    // 接收传入的数据
    currentRecord.value = data?.record || null;
    assessmentYear.value = new Date().getFullYear();
    //data?.assessmentYear || 
    // 加载详情数据
    if (currentRecord.value?.userId) {
      await loadDetailData();
    }
  });

  // 加载详情数据
  async function loadDetailData() {
    try {
      loading.value = true;
      const res = await getAssessmentMainDetailByUser(
        Number(assessmentYear.value),
        currentRecord.value.userId
      );
      detailData.value = res.data;
      console.log('人员详情数据:', detailData.value);
    } catch (error) {
      console.error('加载人员详情失败:', error);
      message.error('加载人员详情失败');
    } finally {
      loading.value = false;
    }
  }

  // 员工数据
  const employeeData = computed(() => {
    if (!detailData.value) {
      return {
        name: currentRecord.value?.name || '-',
        department: currentRecord.value?.department || '-',
        birthDate: '-',
        position: '-',
      };
    }

    // 根据接口返回的数据结构调整
    return {
      name: detailData.value.realName || '-',
      department: detailData.value.deptName || '-',
      birthDate: detailData.value.birthDate ? dayjs(detailData.value.birthDate).format('YYYY-MM') : '-',
      position: detailData.value.appointTitles || detailData.value.title || '-',
    };
  });

  // 论文列表（extraType === '1' 表示论文）
  const paperList = computed(() => {
    const list = detailData.value?.paperList || [];
    return list.filter((item: any) => item.extraType === '1' || item.extraType === 'paper' || item.extraType === '论文');
  });

  // 奖项列表（extraType === '2' 表示奖项）
  const awardList = computed(() => {
    const list = detailData.value?.paperList || [];
    return list.filter((item: any) => item.extraType === '2' || item.extraType === 'award' || item.extraType === '奖项');
  });

  // 论文行数（标题行 + 数据行）
  const paperRows = computed(() => {
    const count = paperList.value.length;
    return count === 0 ? 2 : Math.max(count + 1, 6); // 最少显示 6 行
  });

  // 空论文行数
  const emptyPaperRows = computed(() => {
    const count = paperList.value.length;
    if (count === 0) return 0;
    return Math.max(5 - count, 0); // 总共 5 行数据，减去已有的
  });

  // 奖项行数
  const awardRows = computed(() => {
    const count = awardList.value.length;
    return count === 0 ? 2 : Math.max(count + 1, 6);
  });

  // 空奖项行数
  const emptyAwardRows = computed(() => {
    const count = awardList.value.length;
    if (count === 0) return 0;
    return Math.max(5 - count, 0);
  });

  // 格式化发表信息
  function formatPublishInfo(paper: any) {
    const parts = [];
    if (paper.publishYear) parts.push(paper.publishYear);
    if (paper.publishInfo) parts.push(paper.publishInfo);
    return parts.length > 0 ? parts.join(' ') : '-';
  }
</script>

<style lang="less" scoped>
  .employee-detail {
    padding: 20px;

    .detail-title {
      text-align: center;
      font-size: 18px;
      font-weight: 600;
      margin-bottom: 20px;
      color: #333;
    }

    .detail-table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #000;

      td {
        border: 1px solid #000;
        padding: 8px 12px;
        font-size: 13px;
        line-height: 1.6;
        vertical-align: top;
      }

      .text-right {
        text-align: right;
        padding: 10px 16px;
      }

      .text-left {
        text-align: left;
        padding: 10px 16px;
      }

      .label-cell {
        background-color: #f5f5f5;
        font-weight: 500;
        text-align: center;
        white-space: nowrap;
        min-width: 80px;
      }

      .vertical-label {
        padding: 16px 12px;
        width: 60px;
        min-width: 60px;
        max-width: 60px;
        vertical-align: middle;
        text-align: center;
        font-size: 13px;
        font-weight: 500;
        background-color: #f5f5f5;
        line-height: 1.5;
        white-space: normal;
      }

      .content-cell {
        text-align: left;
        padding: 12px 16px;

        .work-content {
          p {
            margin: 0 0 8px 0;
            line-height: 1.8;
            text-indent: 0;

            &.indent {
              text-indent: 2em;
            }
          }
        }
      }

      .sub-header {
        background-color: #fafafa;
        font-weight: 500;
        text-align: center;
        padding: 10px 8px;
      }

      .empty-cell {
        height: 40px;
        background-color: #fff;
      }
    }
  }
</style>
