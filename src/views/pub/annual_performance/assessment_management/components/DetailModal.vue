<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="查看个人上报"
    width="900px"
    :footer="null">
    <Spin :spinning="loading">
      <div class="assessment-form">
        <!-- 表头 -->
        <div class="form-header">
          <div class="header-right">工号: {{ detailData.staffNumber }} 档案编号:</div>
          <div class="form-title">福州大学附属省立医院合同制专技人员年度业务考核表</div>
          <div class="header-year">考核年度：{{ detailData.assessmentYear }}</div>
        </div>

        <!-- 基本信息行 -->
        <table class="info-table" border="1">
          <tr>
            <td class="label-cell">姓名</td>
            <td class="value-cell">{{ detailData.realName }}</td>
            <td class="label-cell">科室</td>
            <td class="value-cell">{{ detailData.deptName }}</td>
            <td class="label-cell">出生年月</td>
            <td class="value-cell">{{ formatDate(detailData.birthDate) }}</td>
            <td class="label-cell">职务职称</td>
            <td class="value-cell">{{ detailData.appointTitles }}</td>
          </tr>
        </table>

        <!-- 主要工作内容 -->
        <table class="content-table" border="1">
          <tr>
            <td class="label-cell vertical-label" rowspan="2">
              <div class="vertical-text">本年度主要工作成绩</div>
            </td>
            <td class="content-cell">
              <div class="content-text">{{ detailData.workSummary || detailData.workPerformance }}</div>
            </td>
          </tr>
        </table>

        <!-- 论文发表 -->
        <table class="content-table" border="1">
          <tr>
            <td class="label-cell vertical-label" rowspan="3">
              <div class="vertical-text">本年度发表论文情况及获奖情况</div>
            </td>
            <td class="sub-label">题目</td>
            <td class="sub-content">刊登何刊物及发表出版</td>
            <td class="sub-label-small">第几作者</td>
          </tr>
          <tr v-for="(paper, index) in paperList" :key="'paper-' + index">
            <td>{{ paper.title }}</td>
            <td>{{ paper.publishInfo }}</td>
            <td class="center-text">{{ paper.authorOrder }}</td>
          </tr>
          <tr v-if="paperList.length === 0">
            <td></td>
            <td></td>
            <td></td>
          </tr>
        </table>

        <!-- 获奖情况 -->
        <table class="content-table" border="1" v-if="awardList.length > 0">
          <tr>
            <td class="sub-label">项目名称</td>
            <td class="sub-content">获奖等级、批准机关</td>
            <td class="sub-label-small">第几作者</td>
          </tr>
          <tr v-for="(award, index) in awardList" :key="'award-' + index">
            <td>{{ award.title }}</td>
            <td>{{ award.awardLevel }}、{{ award.approvingAuthority }}</td>
            <td class="center-text">{{ award.authorOrder }}</td>
          </tr>
        </table>

        <!-- 业务考核情况 -->
        <table class="score-table" border="1">
          <tr>
            <td colspan="8" class="section-header">业务考核情况</td>
          </tr>
          <tr>
            <td class="label-cell">序号</td>
            <td class="label-cell">考核指标</td>
            <td class="label-cell">分数</td>
            <td colspan="5" class="label-cell">考评属组与审评扣分</td>
          </tr>
          <tr>
            <td></td>
            <td></td>
            <td></td>
            <td class="small-cell">优秀</td>
            <td class="small-cell">较好(良好)</td>
            <td class="small-cell">基本达标</td>
            <td class="small-cell">差</td>
            <td class="small-cell">备注</td>
          </tr>
          <tr v-for="(item, index) in scoreItems" :key="'score-' + index">
            <td class="center-text">{{ index + 1 }}</td>
            <td>{{ item.name }}</td>
            <td class="center-text">{{ item.score }}</td>
            <td class="center-text">{{ item.excellent }}</td>
            <td class="center-text">{{ item.good }}</td>
            <td class="center-text">{{ item.basic }}</td>
            <td class="center-text">{{ item.poor }}</td>
            <td>{{ item.remark }}</td>
          </tr>
        </table>

        <!-- 考核结果 -->
        <table class="result-table" border="1">
          <tr>
            <td class="label-cell" rowspan="2">考核结果</td>
            <td class="label-cell">业务考核</td>
            <td>{{ detailData.businessScore }} 分</td>
          </tr>
          <tr>
            <td class="label-cell">职业道德考核</td>
            <td>{{ detailData.professionalScore }}</td>
          </tr>
        </table>

        <!-- 科室考评意见 -->
        <table class="comment-table" border="1">
          <tr>
            <td class="label-cell">科室考评意见</td>
            <td class="content-cell">
              <div class="comment-content">{{ detailData.deptComment }}</div>
            </td>
          </tr>
          <tr>
            <td class="label-cell">综合考评意见</td>
            <td class="content-cell">
              <div class="rating-options">
                优秀 (<span v-if="detailData.scoreLevel === '0'">✓</span>) 
                合格 (<span v-if="detailData.scoreLevel === '1'">✓</span>) 
                基本合格 (<span v-if="detailData.scoreLevel === '2'">✓</span>) 
                不合格 (<span v-if="detailData.scoreLevel === '3'">✓</span>)
              </div>
            </td>
          </tr>
        </table>

        <!-- 考评组长签章 -->
        <table class="sign-table" border="1">
          <tr>
            <td class="content-cell">
              <div class="sign-area">
                <span>考评组长（签章）</span>
                <span class="sign-date">年 月 日</span>
              </div>
            </td>
          </tr>
        </table>

        <!-- 单位意见 -->
        <table class="unit-table" border="1">
          <tr>
            <td class="label-cell">单位意见</td>
            <td class="content-cell">
              <div class="unit-content">{{ detailData.unitComment }}</div>
              <div class="sign-area">
                <span>单位（签章）</span>
                <span class="sign-date">年 月 日</span>
              </div>
            </td>
          </tr>
        </table>

        <!-- 打印按钮 -->
        <div class="print-btn-area">
          <a-button type="primary" @click="handlePrint">
            <PrinterOutlined /> 打印
          </a-button>
        </div>
      </div>
    </Spin>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Spin, message } from 'ant-design-vue';
  import { PrinterOutlined } from '@ant-design/icons-vue';
  import { getAssessmentMainDetailByUser } from '/@/api/hr/assessment';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import dayjs from 'dayjs';

  defineOptions({ name: 'DetailModal' });

  const loading = ref(false);
  const detailData = ref<any>({});
  const userProOptions = ref<any[]>([]);
  const userTypeOptions = ref<any[]>([]);

  // 业务考核项目
  const scoreItems = computed(() => {
    return detailData.value?.scoreItems || [
      { name: '专业理论知识', score: 20, excellent: '', good: '', basic: '', poor: '', remark: '' },
      { name: '学习、应用新知识、新技术能力', score: 25, excellent: '', good: '', basic: '', poor: '', remark: '' },
      { name: '解决本专业技术问题的能力', score: 25, excellent: '', good: '', basic: '', poor: '', remark: '' },
      { name: '工作实绩', score: 30, excellent: '', good: '', basic: '', poor: '', remark: '' },
    ];
  });

  function formatDate(date: any) {
    if (!date) return '';
    return dayjs(date).format('YYYY-MM');
  }

  // 论文列表
  const paperList = computed(() => {
    const list = detailData.value?.paperList || [];
    return list.filter((item: any) => item.extraType === '1' || item.extraType === 1);
  });

  // 获奖列表
  const awardList = computed(() => {
    const list = detailData.value?.paperList || [];
    return list.filter((item: any) => item.extraType === '2' || item.extraType === 2);
  });

  const [registerModal] = useModalInner(async (data) => {
    const record = data?.record;
    if (!record) return;

    loading.value = true;
    try {
      const res = await getAssessmentMainDetailByUser(
        record.assessmentYear || new Date().getFullYear(),
        record.userId
      );
      detailData.value = res.data || {};
    } catch (error) {
      console.error('加载详情失败:', error);
      message.error('加载详情失败');
    } finally {
      loading.value = false;
    }
  });

  // 打印
  function handlePrint() {
    window.print();
  }

  // 加载字典数据
  async function loadDictionaries() {
    try {
      const [userProRes, userTypeRes] = await Promise.all([
        getDictionaryDataSelector('PersonnelType').catch(() => ({ data: [] })),
        getDictionaryDataSelector('PersonnelCategory').catch(() => ({ data: [] })),
      ]);

      const proList = (userProRes as any)?.data?.list || (userProRes as any)?.data || [];
      const typeList = (userTypeRes as any)?.data?.list || (userTypeRes as any)?.data || [];

      userProOptions.value = proList;
      userTypeOptions.value = typeList;
    } catch (error) {
      console.error('加载人员字典失败:', error);
    }
  }

  onMounted(() => {
    loadDictionaries();
  });
</script>


<style lang="less" scoped>
  .assessment-form {
    padding: 20px;
    background: #fff;
    font-size: 14px;

    .form-header {
      text-align: center;
      margin-bottom: 16px;

      .header-right {
        text-align: right;
        font-size: 12px;
        color: #666;
      }

      .form-title {
        font-size: 18px;
        font-weight: bold;
        margin: 10px 0;
      }

      .header-year {
        text-align: right;
        font-size: 14px;
      }
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 0;

      td {
        border: 1px solid #333;
        padding: 8px;
        vertical-align: middle;
      }
    }

    .info-table {
      .label-cell {
        width: 80px;
        text-align: center;
        background: #fafafa;
        font-weight: 500;
      }
      .value-cell {
        min-width: 80px;
        text-align: center;
      }
    }

    .content-table {
      .vertical-label {
        width: 40px;
        text-align: center;
        background: #fafafa;
        writing-mode: vertical-lr;
        letter-spacing: 4px;
      }
      .vertical-text {
        writing-mode: vertical-rl;
        text-orientation: mixed;
      }
      .content-cell {
        min-height: 150px;
      }
      .content-text {
        min-height: 120px;
        white-space: pre-wrap;
        line-height: 1.8;
      }
      .sub-label {
        width: 200px;
        text-align: center;
        background: #fafafa;
      }
      .sub-content {
        text-align: center;
        background: #fafafa;
      }
      .sub-label-small {
        width: 80px;
        text-align: center;
        background: #fafafa;
      }
    }

    .score-table {
      .section-header {
        text-align: center;
        font-weight: bold;
        background: #fafafa;
        padding: 10px;
      }
      .label-cell {
        text-align: center;
        background: #fafafa;
        font-weight: 500;
      }
      .small-cell {
        width: 80px;
        text-align: center;
        font-size: 12px;
      }
      .center-text {
        text-align: center;
      }
    }

    .result-table, .comment-table, .sign-table, .unit-table {
      .label-cell {
        width: 120px;
        text-align: center;
        background: #fafafa;
        font-weight: 500;
      }
      .content-cell {
        padding: 12px;
      }
    }

    .comment-table {
      .rating-options {
        padding: 20px 0;
        text-align: center;
        font-size: 14px;
        span {
          color: #1890ff;
          font-weight: bold;
        }
      }
    }

    .sign-table, .unit-table {
      .sign-area {
        display: flex;
        justify-content: space-between;
        padding: 20px 40px;
        .sign-date {
          color: #999;
        }
      }
      .unit-content {
        min-height: 60px;
      }
    }

    .center-text {
      text-align: center;
    }

    .print-btn-area {
      margin-top: 20px;
      text-align: center;
    }
  }

  @media print {
    .print-btn-area {
      display: none;
    }
  }
</style>
