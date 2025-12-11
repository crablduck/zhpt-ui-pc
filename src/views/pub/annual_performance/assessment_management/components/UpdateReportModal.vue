<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="年度考核上报"
    width="900px"
    :showOkBtn="false"
    :showCancelBtn="false">
    <Spin :spinning="loading">
      <div class="report-form-container">
        <!-- 表头 -->
        <div class="form-header">
          <h2 class="form-title">福州大学附属省立医院合同制专技人员年度业务考核表</h2>
          <div class="header-year">考核年度：<span class="year-value">{{ formData.assessmentYear }}</span></div>
        </div>

        <!-- 基本信息 -->
        <table class="info-table">
          <tr>
            <td class="label-cell">姓名</td>
            <td class="value-cell">{{ formData.realName }}</td>
            <td class="label-cell">科室</td>
            <td class="value-cell">{{ formData.deptName }}</td>
            <td class="label-cell">出生年月</td>
            <td class="value-cell">
              <a-date-picker
                v-model:value="formData.birthDate"
                picker="month"
                format="YYYY-MM-DD"
                value-format="YYYY-MM-DD"
                style="width: 100%"
                :bordered="false"
                :disabled="isDetail" />
            </td>
          </tr>
          <tr>
            <td class="label-cell">职务</td>
            <td class="value-cell">
              <a-input v-model:value="formData.position" :bordered="false" placeholder="请输入" :disabled="isDetail" />
            </td>
            <td class="label-cell">职称</td>
            <td class="value-cell" colspan="3">
              <a-input v-model:value="formData.appointTitles" :bordered="false" placeholder="请输入" :disabled="isDetail" />
            </td>
          </tr>
        </table>

        <!-- 本年度主要工作成绩 -->
        <table class="content-table">
          <tr>
            <td class="label-cell vertical-label">
              <div class="vertical-text">本年度主要工作成绩</div>
            </td>
            <td class="content-cell">
              <div class="word-count-tip" :class="{ 'text-error': wordCount > 1000 }">
                字数：{{ wordCount }} 字（字数不得超过1000字,换行、空行算50个字）
              </div>
              <a-textarea
                v-model:value="formData.workPerformance"
                :rows="10"
                :bordered="false"
                placeholder="请输入本年度主要工作成绩..."
                :disabled="isDetail" />
            </td>
          </tr>
        </table>

        <!-- 论文著作情况 -->
        <table class="content-table">
          <tr>
            <td class="label-cell vertical-label" :rowSpan="paperList.length + 2">
              <div class="vertical-text">本年度发表的主要论文、著作情况</div>
            </td>
            <td class="toolbar-cell" colspan="3">
              <div class="table-toolbar" v-if="!isDetail">
                <a-button type="primary" size="small" @click="addPaper">
                  <PlusOutlined /> 新增
                </a-button>
                <a-button size="small" danger @click="removePaper" :disabled="paperList.length === 0">
                  <MinusOutlined /> 删除
                </a-button>
              </div>
            </td>
          </tr>
          <tr>
            <td class="sub-label">题目</td>
            <td class="sub-label">何时何刊物发表或出版</td>
            <td class="sub-label" style="width: 100px">第几作者</td>
          </tr>
          <tr v-for="(paper, index) in paperList" :key="'paper-' + paper.id">
            <td class="input-cell">
              <a-input v-model:value="paperList[index].title" :bordered="false" placeholder="请输入" :disabled="isDetail" />
            </td>
            <td class="input-cell">
              <a-input v-model:value="paperList[index].publishInfo" :bordered="false" placeholder="请输入" :disabled="isDetail" />
            </td>
            <td class="input-cell center">
              <a-input v-model:value="paperList[index].authorOrder" :bordered="false" placeholder="请输入" :disabled="isDetail" style="text-align: center" />
            </td>
          </tr>
          <tr v-if="paperList.length === 0">
            <td colspan="3" class="empty-row">
              <span class="empty-text">未检索到数据</span>
            </td>
          </tr>
        </table>

        <!-- 获奖情况 -->
        <table class="content-table">
          <tr>
            <td class="label-cell vertical-label" :rowSpan="awardList.length + 2">
              <div class="vertical-text">本年度奖惩情况（含科技奖、综合奖及违章违纪）</div>
            </td>
            <td class="toolbar-cell" colspan="3">
              <div class="table-toolbar" v-if="!isDetail">
                <a-button type="primary" size="small" @click="addAward">
                  <PlusOutlined /> 新增
                </a-button>
                <a-button size="small" danger @click="removeAward" :disabled="awardList.length === 0">
                  <MinusOutlined /> 删除
                </a-button>
              </div>
            </td>
          </tr>
          <tr>
            <td class="sub-label">项目名称</td>
            <td class="sub-label">获奖等级、批准机关</td>
            <td class="sub-label" style="width: 100px">第几作者</td>
          </tr>
          <tr v-for="(award, index) in awardList" :key="'award-' + award.id">
            <td class="input-cell">
              <a-input v-model:value="awardList[index].title" :bordered="false" placeholder="请输入" :disabled="isDetail" />
            </td>
            <td class="input-cell">
              <a-input v-model:value="awardList[index].awardLevel" :bordered="false" placeholder="请输入" :disabled="isDetail" />
            </td>
            <td class="input-cell center">
              <a-input v-model:value="awardList[index].authorOrder" :bordered="false" placeholder="请输入" :disabled="isDetail" style="text-align: center" />
            </td>
          </tr>
          <tr v-if="awardList.length === 0">
            <td colspan="3" class="empty-row">
              <span class="empty-text">未检索到数据</span>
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
      <a-button type="primary" @click="handleSubmit" v-if="!isDetail">
        <template #icon><CheckCircleOutlined /></template>
        保存
      </a-button>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive, computed } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Spin, message } from 'ant-design-vue';
  import { PlusOutlined, MinusOutlined, CloseCircleOutlined, CheckCircleOutlined } from '@ant-design/icons-vue';
  import { getAssessmentMainDetailByUser, saveAssessmentMain } from '/@/api/hr/assessment';
  import dayjs from 'dayjs';

  defineOptions({ name: 'UpdateReportModal' });

  const emit = defineEmits(['register', 'success']);

  const loading = ref(false);
  const isDetail = ref(false);
  const currentRecord = ref<any>({});

  const formData = reactive({
    id: '',
    assessmentYear: new Date().getFullYear(),
    realName: '',
    deptName: '',
    birthDate: '',
    position: '',
    appointTitles: '',
    workPerformance: '',
  });

  // 论文列表
  const paperList = ref<{ id: number | string; title: string; publishInfo: string; authorOrder: string }[]>([]);

  // 获奖列表
  const awardList = ref<{ id: number | string; title: string; awardLevel: string; authorOrder: string }[]>([]);

  // 字数统计
  const wordCount = computed(() => {
    const text = formData.workPerformance || '';
    const lines = text.split('\n');
    let count = 0;
    lines.forEach((line) => {
      if (line.trim() === '') {
        count += 50;
      } else {
        count += line.length;
      }
    });
    return count;
  });

  const [registerModal, { closeModal, setModalProps }] = useModalInner(async (data) => {
    // 重置数据
    loading.value = false;
    isDetail.value = data?.isDetail || false;
    currentRecord.value = {};
    paperList.value = [];
    awardList.value = [];

    Object.assign(formData, {
      id: '',
      assessmentYear: new Date().getFullYear(),
      realName: '',
      deptName: '',
      birthDate: '',
      position: '',
      appointTitles: '',
      workPerformance: '',
    });

    // 支持 records 数组或单条 record
    const records = data?.records || [];
    const record = records.length > 0 ? records[0] : data?.record;

    if (record) {
      loading.value = true;

      try {
        const res = await getAssessmentMainDetailByUser(record.assessmentYear || new Date().getFullYear(), record.userId);

        if (res?.data) {
          const detail = res.data;
          currentRecord.value = detail;

          // 填充表单数据
          formData.id = detail.id || '';
          formData.assessmentYear = detail.assessmentYear || new Date().getFullYear();
          formData.realName = detail.realName || '';
          formData.deptName = detail.deptName || '';
          formData.birthDate = detail.birthDate ? dayjs(detail.birthDate).format('YYYY-MM-DD') : '';
          formData.position = detail.position || detail.appointDutyName || '';
          formData.appointTitles = detail.appointTitles || '';
          formData.workPerformance = detail.workPerformance || detail.workSummary || '';

          // 解析论文和获奖列表
          if (Array.isArray(detail.paperList)) {
            detail.paperList.forEach((item: any) => {
              if (item.extraType === '1' || item.extraType === 1) {
                paperList.value.push({
                  id: item.id || Date.now(),
                  title: item.title || '',
                  publishInfo: item.publishInfo || '',
                  authorOrder: item.authorOrder || '',
                });
              } else if (item.extraType === '2' || item.extraType === 2) {
                awardList.value.push({
                  id: item.id || Date.now(),
                  title: item.title || '',
                  awardLevel: item.awardLevel || '',
                  authorOrder: item.authorOrder || '',
                });
              }
            });
          }
        }
      } catch (error) {
        console.error('加载详情失败:', error);
        message.error('加载详情失败');
      } finally {
        loading.value = false;
      }
    }
  });

  // 新增论文
  function addPaper() {
    paperList.value.push({
      id: Date.now(),
      title: '',
      publishInfo: '',
      authorOrder: '',
    });
  }

  // 删除论文
  function removePaper() {
    if (paperList.value.length > 0) {
      paperList.value.pop();
    }
  }

  // 新增获奖
  function addAward() {
    awardList.value.push({
      id: Date.now(),
      title: '',
      awardLevel: '',
      authorOrder: '',
    });
  }

  // 删除获奖
  function removeAward() {
    if (awardList.value.length > 0) {
      awardList.value.pop();
    }
  }

  function handleCancel() {
    closeModal();
  }

  async function handleSubmit() {
    if (wordCount.value > 1000) {
      message.warning('工作成绩字数不得超过1000字');
      return;
    }

    try {
      setModalProps({ confirmLoading: true });

      // 构建论文和获奖列表
      const extraList: any[] = [];
      let sortSeq = 1;

      paperList.value.forEach((item) => {
        if (item.title || item.publishInfo || item.authorOrder) {
          extraList.push({
            id: typeof item.id === 'number' ? '' : item.id,
            title: item.title,
            publishInfo: item.publishInfo,
            authorOrder: item.authorOrder,
            extraType: '1',
            sortSeq: sortSeq++,
          });
        }
      });

      awardList.value.forEach((item) => {
        if (item.title || item.awardLevel || item.authorOrder) {
          extraList.push({
            id: typeof item.id === 'number' ? '' : item.id,
            title: item.title,
            awardLevel: item.awardLevel,
            authorOrder: item.authorOrder,
            extraType: '2',
            sortSeq: sortSeq++,
          });
        }
      });

      const payload = {
        ...currentRecord.value,
        ...formData,
        birthDate: formData.birthDate ? dayjs(formData.birthDate).valueOf() : '',
        paperList: extraList,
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
  .report-form-container {
    padding: 20px;
    background: #fff;

    .form-header {
      text-align: center;
      margin-bottom: 16px;

      .form-title {
        font-size: 18px;
        font-weight: bold;
        margin: 0 0 8px 0;
      }

      .header-year {
        text-align: right;
        font-size: 14px;

        .year-value {
          font-weight: 600;
          color: #1890ff;
        }
      }
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 0;
      font-size: 13px;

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
        min-width: 100px;
      }
    }

    .content-table {
      margin-top: -1px;

      .label-cell {
        background: #fafafa;
        font-weight: 500;
        text-align: center;
      }

      .vertical-label {
        width: 40px;
        writing-mode: vertical-lr;
      }

      .vertical-text {
        writing-mode: vertical-rl;
        text-orientation: mixed;
        letter-spacing: 2px;
      }

      .content-cell {
        padding: 0;

        .word-count-tip {
          padding: 4px 8px;
          font-size: 12px;
          color: #ff7f00;
          background: #fffbe6;
          border-bottom: 1px dashed #d9d9d9;

          &.text-error {
            color: #ff4d4f;
            background: #fff2f0;
          }
        }

        :deep(.ant-input) {
          border: none;
          resize: none;
        }
      }

      .toolbar-cell {
        padding: 4px 8px;
        background: #fafafa;
      }

      .table-toolbar {
        display: flex;
        gap: 8px;

        .ant-btn {
          display: flex;
          align-items: center;
          gap: 4px;
        }
      }

      .sub-label {
        text-align: center;
        background: #fafafa;
        font-weight: 500;
        padding: 6px 8px;
      }

      .input-cell {
        padding: 4px 8px;

        :deep(.ant-input) {
          padding: 4px 0;
        }
      }

      .center {
        text-align: center;
      }

      .empty-row {
        text-align: center;
        padding: 16px;

        .empty-text {
          color: #ff4d4f;
        }
      }
    }
  }
</style>
