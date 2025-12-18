<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="年度业务考核表" width="900px" :footer="null">
    <div class="toolbar">
      <a-button type="primary" @click="handlePrint"> <PrinterOutlined /> 打印 </a-button>
    </div>

    <Spin :spinning="loading">
      <div ref="printRef" class="print-container">
        <!-- 第一页：个人上报信息 -->
        <div class="a4-page">
          <div class="form-header">
            <div class="header-info">
              <span>工号：{{ detailData.staffNumber || '' }}</span>
              <span style="margin-left: 40px">档案编号：</span>
            </div>
            <h2 class="form-title">福州大学附属省立医院合同制专技人员年度业务考核表</h2>
            <div class="header-year">考核年度：{{ detailData.assessmentYear || '' }}</div>
          </div>

          <!-- 基本信息 -->
          <table class="form-table">
            <tbody>
              <tr>
                <td class="label-td" style="width: 60px">姓名</td>
                <td class="value-td" style="width: 80px">{{ detailData.realName || '' }}</td>
                <td class="label-td" style="width: 60px">科室</td>
                <td class="value-td" style="width: 100px">{{ detailData.deptName || '' }}</td>
                <td class="label-td" style="width: 80px">出生年月</td>
                <td class="value-td" style="width: 80px">{{ formatDate(detailData.birthDate) }}</td>
                <td class="label-td" style="width: 80px">职务职称</td>
                <td class="value-td">{{ detailData.appointTitles || '' }}</td>
              </tr>
            </tbody>
          </table>

          <!-- 本年度主要工作成绩 -->
          <table class="form-table" style="height: 380px">
            <tbody>
              <tr>
                <td class="label-td vertical-td" :rowSpan="1" style="width: 40px">
                  <div class="vertical-text">本年度主要工作成绩</div>
                </td>
                <td class="content-td" style="vertical-align: top">
                  <div class="content-text">{{ detailData.workSummary || detailData.workPerformance || '' }}</div>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- 论文著作情况 -->
          <table class="form-table" style="height: 200px">
            <tbody>
              <tr>
                <td class="label-td vertical-td" :rowSpan="5" style="width: 40px">
                  <div class="vertical-text">本年度发表的主要论文、著作情况</div>
                </td>
                <td class="label-td" style="width: 200px">题目</td>
                <td class="label-td">刊登何刊物及发表出版</td>
                <td class="label-td" style="width: 80px">第几作者</td>
              </tr>
              <tr v-for="i in 4" :key="'paper-' + i">
                <td class="value-td">{{ paperList[i - 1]?.title || '' }}</td>
                <td class="value-td">{{ paperList[i - 1]?.publishInfo || '' }}</td>
                <td class="value-td center">{{ paperList[i - 1]?.authorOrder || '' }}</td>
              </tr>
            </tbody>
          </table>

          <!-- 奖惩情况 -->
          <table class="form-table" style="height: 120px">
            <tbody>
              <tr>
                <td class="label-td vertical-td" :rowSpan="3" style="width: 40px">
                  <div class="vertical-text">本年度奖惩情况（含科技奖、综合奖及违章违纪）</div>
                </td>
                <td class="label-td" style="width: 200px">项目名称</td>
                <td class="label-td">获奖等级、批准机关</td>
                <td class="label-td" style="width: 80px">第几作者</td>
              </tr>
              <tr v-for="i in 2" :key="'award-' + i">
                <td class="value-td">{{ awardList[i - 1]?.title || '' }}</td>
                <td class="value-td">{{ getAwardInfo(awardList[i - 1]) }}</td>
                <td class="value-td center">{{ awardList[i - 1]?.authorOrder || '' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 第二页：业务考核情况 -->
        <div class="a4-page">
          <!-- 业务考核情况 -->
          <table class="form-table">
            <tbody>
              <tr>
                <td class="section-title" :colSpan="8">业务考核情况</td>
              </tr>
              <tr>
                <td class="label-td" style="width: 50px">序号</td>
                <td class="label-td" style="width: 120px">考核指标</td>
                <td class="label-td" style="width: 50px">分数</td>
                <td class="label-td" :colSpan="5">考评等级与考评标准</td>
              </tr>
              <!-- 专业理论知识 -->
              <tr>
                <td class="value-td center" :rowSpan="2">1</td>
                <td class="value-td center" :rowSpan="2">专业理论知识</td>
                <td class="value-td center" :rowSpan="2">20</td>
                <td class="value-td center">熟悉</td>
                <td class="value-td center">较系统掌握</td>
                <td class="value-td center">基本掌握</td>
                <td class="value-td center">差</td>
                <td class="value-td center">考评</td>
              </tr>
              <tr>
                <td class="value-td center">{{ scoreItems[0]?.excellent || '20' }}</td>
                <td class="value-td center">{{ scoreItems[0]?.good || '17' }}</td>
                <td class="value-td center">{{ scoreItems[0]?.basic || '13' }}</td>
                <td class="value-td center">{{ scoreItems[0]?.poor || '10' }}</td>
                <td class="value-td center"></td>
              </tr>
              <!-- 学习、应用新技术的能力 -->
              <tr>
                <td class="value-td center" :rowSpan="2">2</td>
                <td class="value-td center" :rowSpan="2">学习、应用新技术的能力</td>
                <td class="value-td center" :rowSpan="2">25</td>
                <td class="value-td center">优</td>
                <td class="value-td center">良</td>
                <td class="value-td center">中</td>
                <td class="value-td center">差</td>
                <td class="value-td center">考评</td>
              </tr>
              <tr>
                <td class="value-td center">{{ scoreItems[1]?.excellent || '25' }}</td>
                <td class="value-td center">{{ scoreItems[1]?.good || '21' }}</td>
                <td class="value-td center">{{ scoreItems[1]?.basic || '16' }}</td>
                <td class="value-td center">{{ scoreItems[1]?.poor || '12' }}</td>
                <td class="value-td center"></td>
              </tr>
              <!-- 解决业务技术问题的能力 -->
              <tr>
                <td class="value-td center" :rowSpan="2">3</td>
                <td class="value-td center" :rowSpan="2">解决业务技术问题的能力</td>
                <td class="value-td center" :rowSpan="2">25</td>
                <td class="value-td center">优</td>
                <td class="value-td center">良</td>
                <td class="value-td center">中</td>
                <td class="value-td center">差</td>
                <td class="value-td center">考评</td>
              </tr>
              <tr>
                <td class="value-td center">{{ scoreItems[2]?.excellent || '25' }}</td>
                <td class="value-td center">{{ scoreItems[2]?.good || '21' }}</td>
                <td class="value-td center">{{ scoreItems[2]?.basic || '16' }}</td>
                <td class="value-td center">{{ scoreItems[2]?.poor || '12' }}</td>
                <td class="value-td center"></td>
              </tr>
              <!-- 工作成绩 -->
              <tr>
                <td class="value-td center" :rowSpan="2">4</td>
                <td class="value-td center" :rowSpan="2">工作成绩</td>
                <td class="value-td center" :rowSpan="2">30</td>
                <td class="value-td center">突出</td>
                <td class="value-td center">较突出</td>
                <td class="value-td center">一般</td>
                <td class="value-td center">差</td>
                <td class="value-td center">考评</td>
              </tr>
              <tr>
                <td class="value-td center">{{ scoreItems[3]?.excellent || '30' }}</td>
                <td class="value-td center">{{ scoreItems[3]?.good || '26' }}</td>
                <td class="value-td center">{{ scoreItems[3]?.basic || '20' }}</td>
                <td class="value-td center">{{ scoreItems[3]?.poor || '11' }}</td>
                <td class="value-td center"></td>
              </tr>
            </tbody>
          </table>

          <!-- 考核结果 -->
          <table class="form-table">
            <tbody>
              <tr>
                <td class="label-td" :rowSpan="2" style="width: 80px">考核结果</td>
                <td class="label-td" style="width: 100px">业务考核</td>
                <td class="value-td" style="width: 150px"></td>
                <td class="label-td" :rowSpan="2" style="width: 60px">总分</td>
                <td class="value-td" :rowSpan="2">{{ detailData.totalScore || '' }}</td>
              </tr>
              <tr>
                <td class="label-td">职业道德考核</td>
                <td class="value-td"></td>
              </tr>
            </tbody>
          </table>

          <!-- 科室考评组综合评定意见 -->
          <table class="form-table" style="height: 350px">
            <tbody>
              <tr>
                <td class="label-td vertical-td" :rowSpan="4" style="width: 40px">
                  <div class="vertical-text">科室考评组综合评定意见</div>
                </td>
                <td class="content-td" style="vertical-align: top; height: 80px">
                  <div>等级：</div>
                </td>
              </tr>
              <tr>
                <td class="content-td" style="vertical-align: middle; height: 120px">
                  <div class="rating-line">
                    优秀（{{ detailData.scoreLevel === '0' ? '√' : '　' }}）　　 合格（{{ detailData.scoreLevel === '1' ? '√' : '　' }}）　　 基本合格（{{
                      detailData.scoreLevel === '2' ? '√' : '　'
                    }}）　　 不合格（{{ detailData.scoreLevel === '3' ? '√' : '　' }}）
                  </div>
                </td>
              </tr>
              <tr>
                <td class="content-td" style="height: 60px">
                  <div class="sign-line" style="text-align: right"> 考评组长（签章）_______________ </div>
                </td>
              </tr>
              <tr>
                <td class="content-td" style="height: 50px">
                  <div class="sign-line" style="text-align: right"> 年　　月　　日 </div>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- 单位意见 -->
          <table class="form-table" style="height: 280px">
            <tbody>
              <tr>
                <td class="label-td vertical-td" :rowSpan="3" style="width: 40px">
                  <div class="vertical-text">单位意见</div>
                </td>
                <td class="content-td" style="vertical-align: top; height: 150px">
                  <div>{{ detailData.unitComment || '' }}</div>
                </td>
              </tr>
              <tr>
                <td class="content-td" style="height: 60px">
                  <div class="sign-line" style="text-align: right"> 单位（签章）_______________ </div>
                </td>
              </tr>
              <tr>
                <td class="content-td" style="height: 50px">
                  <div class="sign-line" style="text-align: right"> 年　　月　　日 </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Spin>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Spin, message } from 'ant-design-vue';
  import { PrinterOutlined } from '@ant-design/icons-vue';
  import { getAuditPersonAllInfo } from '/@/api/hr/assessment';
  import dayjs from 'dayjs';

  defineOptions({ name: 'DetailModal' });

  const loading = ref(false);
  const detailData = ref<any>({});
  const printRef = ref<HTMLElement | null>(null);

  const scoreItems = computed(() => {
    return (
      detailData.value?.scoreItems || [
        { name: '专业理论知识', score: 20, excellent: '', good: '', basic: '', poor: '', remark: '' },
        { name: '学习、应用新知识、新技术能力', score: 25, excellent: '', good: '', basic: '', poor: '', remark: '' },
        { name: '解决本专业技术问题的能力', score: 25, excellent: '', good: '', basic: '', poor: '', remark: '' },
        { name: '工作实绩', score: 30, excellent: '', good: '', basic: '', poor: '', remark: '' },
      ]
    );
  });

  const paperList = computed(() => {
    const list = detailData.value?.paperList || [];
    return list.filter((item: any) => item.extraType === '1' || item.extraType === 1);
  });

  const awardList = computed(() => {
    const list = detailData.value?.paperList || [];
    return list.filter((item: any) => item.extraType === '2' || item.extraType === 2);
  });

  function formatDate(date: any) {
    if (!date) return '';
    return dayjs(date).format('YYYY-MM');
  }

  function getAwardInfo(award: any) {
    if (!award) return '';
    const level = award.awardLevel || '';
    const authority = award.approvingAuthority || '';
    if (level && authority) return `${level}、${authority}`;
    return level || authority;
  }

  const [registerModal] = useModalInner(async data => {
    const record = data?.record;
    if (!record) return;

    loading.value = true;
    try {
      // 使用 assessmentId (即 record.id) 和 assessmentYear 获取详情
      const res = await getAuditPersonAllInfo(record.assessmentYear || new Date().getFullYear(), record.id);
      detailData.value = res.data || {};
    } catch (error) {
      console.error('加载详情失败:', error);
      message.error('加载详情失败');
    } finally {
      loading.value = false;
    }
  });

  function handlePrint() {
    const printContent = printRef.value;
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      message.error('无法打开打印窗口，请检查浏览器设置');
      return;
    }

    const styles = `
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'SimSun', '宋体', serif; font-size: 12px; }
        .print-container { }
        .a4-page {
          width: 210mm;
          height: 297mm;
          padding: 15mm;
          background: white;
          page-break-after: always;
          display: flex;
          flex-direction: column;
        }
        .a4-page:last-child { page-break-after: auto; }
        .form-header { margin-bottom: 10px; }
        .header-info { text-align: right; font-size: 11px; margin-bottom: 6px; }
        .form-title { text-align: center; font-size: 16px; font-weight: bold; margin: 10px 0; }
        .header-year { text-align: right; font-size: 12px; margin-bottom: 6px; }
        .form-table { width: 100%; border-collapse: collapse; margin-bottom: -1px; }
        .form-table td { border: 1px solid #000; padding: 4px 8px; vertical-align: middle; font-size: 12px; }
        .label-td { background: #f5f5f5; text-align: center; }
        .value-td { text-align: left; }
        .value-td.center { text-align: center; }
        .content-td { text-align: left; padding: 8px; }
        .vertical-td { writing-mode: vertical-rl; text-align: center; padding: 8px 4px; }
        .vertical-text { letter-spacing: 2px; }
        .section-title { text-align: center; font-weight: bold; background: #f5f5f5; padding: 8px; font-size: 13px; }
        .content-text { white-space: pre-wrap; line-height: 1.8; }
        .rating-line { text-align: center; font-size: 13px; letter-spacing: 2px; }
        .sign-line { font-size: 12px; line-height: 2; }
        .sign-bottom { position: absolute; bottom: 8px; left: 8px; right: 8px; }
        @page { size: A4; margin: 0; }
      </style>
    `;

    const html = '<!DOCTYPE html><html><head><title>年度业务考核表</title>' + styles + '</head><body>' + printContent.innerHTML + '</body></html>';
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 300);
  }
</script>

<style lang="less" scoped>
  .toolbar {
    margin-bottom: 16px;
  }

  .print-container {
    display: flex;
    flex-direction: column;
    gap: 20px;
    align-items: center;
  }

  .a4-page {
    width: 210mm;
    height: 297mm;
    padding: 15mm;
    background: #fff;
    box-shadow: 0 2px 8px rgb(0 0 0 / 15%);
    font-family: SimSun, '宋体', serif;
    font-size: 12px;
    line-height: 1.5;
    display: flex;
    flex-direction: column;

    .form-header {
      margin-bottom: 10px;

      .header-info {
        text-align: right;
        font-size: 11px;
        margin-bottom: 6px;
      }

      .form-title {
        text-align: center;
        font-size: 16px;
        font-weight: bold;
        margin: 10px 0;
      }

      .header-year {
        text-align: right;
        font-size: 12px;
        margin-bottom: 6px;
      }
    }

    .form-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: -1px;

      td {
        border: 1px solid #000;
        padding: 4px 8px;
        vertical-align: middle;
        font-size: 12px;
      }

      .label-td {
        background: #f5f5f5;
        text-align: center;
      }

      .value-td {
        text-align: left;

        &.center {
          text-align: center;
        }
      }

      .content-td {
        text-align: left;
        padding: 8px;
      }

      .vertical-td {
        writing-mode: vertical-rl;
        text-align: center;
        padding: 8px 4px;

        .vertical-text {
          letter-spacing: 2px;
        }
      }

      .section-title {
        text-align: center;
        font-weight: bold;
        background: #f5f5f5;
        padding: 8px;
        font-size: 13px;
      }
    }

    .content-text {
      white-space: pre-wrap;
      line-height: 1.8;
    }

    .rating-line {
      text-align: center;
      font-size: 13px;
      letter-spacing: 2px;
    }

    .sign-line {
      font-size: 12px;
      line-height: 2;
    }

    .sign-bottom {
      position: absolute;
      bottom: 8px;
      left: 8px;
      right: 8px;
    }
  }

  @media print {
    .toolbar {
      display: none !important;
    }

    .print-container {
      gap: 0;
    }

    .a4-page {
      box-shadow: none;
      page-break-after: always;

      &:last-child {
        page-break-after: auto;
      }
    }
  }
</style>
