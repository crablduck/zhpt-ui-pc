<template>
  <div class="medical-tech-form">
    <a-form :colon="false" :labelCol="{ style: { width: '100px' } }" :model="dataForm" ref="formRef">
      <!-- 标题和年份 -->
      <div class="form-header">
        <div class="form-title-wrapper">
          <h2 class="form-title">
            卫技人员年度业务考核登记表
            <span class="level-tag">({{ levelText }})</span>
          </h2>
        </div>
        <div class="year-info">
          考核年度：<span class="year-value">{{ dataForm.year }}</span>
        </div>
      </div>

      <!-- 基本信息 -->
      <div class="form-section">
        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item label="姓名">
              <div class="readonly-text">{{ dataForm.name }}</div>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="科室">
              <div class="readonly-text">{{ dataForm.department }}</div>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="出生年月">
              <div class="readonly-text">{{ dataForm.birthDate ? dataForm.birthDate.format('YYYY-MM-DD') : '' }}</div>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="职务">
              <div class="readonly-text">{{ dataForm.position }}</div>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="职称">
              <div class="readonly-text">{{ titleDisplayText }}</div>
            </a-form-item>
          </a-col>
        </a-row>
      </div>

      <!-- 本年度主要工作成绩 -->
      <div class="form-section">
        <div class="section-title">本年度主要工作成绩</div>
        <div class="word-count-wrapper">
          <a-textarea
            v-model:value="dataForm.achievements"
            :rows="8"
            placeholder="请输入本年度主要工作成绩..."
            :show-count="false"
            class="custom-textarea"
            :disabled="disabled"
            @input="handleAchievementsChange" />
          <div class="word-count-tip">
            <span class="tip-label">字数统计：</span>
            <span :class="{ 'text-error': wordCount > 1000 }">{{ wordCount }}</span> / 1000
            <span class="tip-detail">(注：换行、空行算50个字)</span>
          </div>
        </div>
      </div>

      <!-- 本年度发表的主要论文(著作)和译文情况 -->
      <div class="form-section">
        <div class="table-header">
          <div class="section-title">本年度发表的主要论文(著作)和译文情况</div>
          <div class="table-toolbar" v-if="!disabled">
            <a-button type="link" size="small" @click="addPaper">
              <template #icon><PlusOutlined /></template>
              新增
            </a-button>
            <a-button type="link" danger size="small" @click="removePaper" :disabled="paperList.length === 0">
              <template #icon><MinusOutlined /></template>
              删除
            </a-button>
          </div>
        </div>
        <a-table :columns="paperColumns" :data-source="paperList" :pagination="false" bordered size="small" row-key="id" class="custom-table">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'title'">
              <a-input v-model:value="record.title" placeholder="请输入" :bordered="false" :disabled="disabled" />
            </template>
            <template v-else-if="column.key === 'publication'">
              <a-input v-model:value="record.publication" placeholder="请输入" :bordered="false" :disabled="disabled" />
            </template>
            <template v-else-if="column.key === 'author'">
              <a-input v-model:value="record.author" placeholder="请输入" :bordered="false" class="text-center" :disabled="disabled" />
            </template>
          </template>
          <template #emptyText>
            <div class="empty-text">暂无数据</div>
          </template>
        </a-table>
      </div>

      <!-- 本年度获奖情况(业务) -->
      <div class="form-section">
        <div class="table-header">
          <div class="section-title">本年度获奖情况(业务)</div>
          <div class="table-toolbar" v-if="!disabled">
            <a-button type="link" size="small" @click="addAward">
              <template #icon><PlusOutlined /></template>
              新增
            </a-button>
            <a-button type="link" danger size="small" @click="removeAward" :disabled="awardList.length === 0">
              <template #icon><MinusOutlined /></template>
              删除
            </a-button>
          </div>
        </div>
        <a-table :columns="awardColumns" :data-source="awardList" :pagination="false" bordered size="small" row-key="id" class="custom-table">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'date'">
              <a-input v-model:value="record.date" placeholder="请输入" :bordered="false" class="text-center" :disabled="disabled" />
            </template>
            <template v-else-if="column.key === 'name'">
              <a-input v-model:value="record.name" placeholder="请输入" :bordered="false" :disabled="disabled" />
            </template>
            <template v-else-if="column.key === 'organization'">
              <a-input v-model:value="record.organization" placeholder="请输入" :bordered="false" class="text-center" :disabled="disabled" />
            </template>
            <template v-else-if="column.key === 'level'">
              <a-input v-model:value="record.level" placeholder="请输入" :bordered="false" class="text-center" :disabled="disabled" />
            </template>
            <template v-else-if="column.key === 'author'">
              <a-input v-model:value="record.author" placeholder="请输入" :bordered="false" class="text-center" :disabled="disabled" />
            </template>
          </template>
          <template #emptyText>
            <div class="empty-text">暂无数据</div>
          </template>
        </a-table>
      </div>
    </a-form>
  </div>
</template>

<script lang="ts" setup>
  import { ref, reactive, computed, watch, onMounted } from 'vue';
  import { PlusOutlined, MinusOutlined } from '@ant-design/icons-vue';
  import dayjs, { Dayjs } from 'dayjs';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';

  const props = defineProps({
    level: {
      type: String,
      required: true,
      validator: (value: string) => ['junior', 'intermediate', 'senior'].includes(value),
    },
    record: {
      type: Object,
      default: () => ({}),
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  });

  const emit = defineEmits(['update:data']);

  const formRef = ref();

  // 等级文本映射
  const levelText = computed(() => {
    const map = {
      junior: '初级',
      intermediate: '中级',
      senior: '高级',
    };
    return map[props.level] || '';
  });

  // 表单数据
  const dataForm = reactive({
    id: '',
    year: 2022,
    name: '系统管理员',
    department: '人事科',
    birthDate: null as Dayjs | null,
    position: '',
    title: '',
    achievements: '',
  });

  // 字数统计
  const wordCount = ref(0);

  // 论文列表
  const paperList = ref<any[]>([]);

  // 获奖列表
  const awardList = ref<any[]>([]);

  // 职称字典选项
  const qualificationOptions = ref<any[]>([]);

  // 加载字典数据
  async function loadDictData() {
    try {
      const qualificationRes = await getDictionaryDataSelector('Qualification');
      qualificationOptions.value =
        qualificationRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];
    } catch (error) {
      console.error('加载职称字典数据失败:', error);
    }
  }

  // 根据字典值获取显示文本
  function getDictLabel(value: string, options: any[]) {
    if (!value) return '-';
    if (!Array.isArray(options) || options.length === 0) return value;
    const option = options.find((opt: any) => opt.value === value);
    return option ? option.label : value;
  }

  // 职称显示文本（计算属性）
  const titleDisplayText = computed(() => {
    return getDictLabel(dataForm.title, qualificationOptions.value);
  });

  // 论文表格列
  const paperColumns = [
    { title: '题目', key: 'title', dataIndex: 'title', width: '40%' },
    { title: '何年在何刊物发表或出版社出版', key: 'publication', dataIndex: 'publication', width: '40%' },
    { title: '第几作者', key: 'author', dataIndex: 'author', width: '20%', align: 'center' },
  ];

  // 获奖表格列
  const awardColumns = [
    { title: '年月', key: 'date', dataIndex: 'date', width: '15%', align: 'center' },
    { title: '获奖项目(名称)', key: 'name', dataIndex: 'name', width: '30%' },
    { title: '批准机关', key: 'organization', dataIndex: 'organization', width: '25%', align: 'center' },
    { title: '获奖等级', key: 'level', dataIndex: 'level', width: '15%', align: 'center' },
    { title: '第几作者', key: 'author', dataIndex: 'author', width: '15%', align: 'center' },
  ];

  // 处理工作成绩输入
  function handleAchievementsChange() {
    const text = dataForm.achievements || '';
    // 简单计算：换行和空行算50个字
    const lines = text.split('\n');
    let count = 0;
    lines.forEach(line => {
      if (line.trim() === '') {
        count += 50;
      } else {
        count += line.length;
      }
    });
    wordCount.value = count;
  }

  // 新增论文
  function addPaper() {
    paperList.value.push({
      id: Date.now(),
      title: '',
      publication: '',
      author: '',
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
      date: '',
      name: '',
      organization: '',
      level: '',
      author: '',
    });
  }

  // 删除获奖
  function removeAward() {
    if (awardList.value.length > 0) {
      awardList.value.pop();
    }
  }

  // 获取表单数据
  function getFormData() {
    return {
      ...dataForm,
      // birthDate 需要转换为时间戳（毫秒）
      birthDate: dataForm.birthDate ? dataForm.birthDate.valueOf() : '',
      paperList: paperList.value,
      awardList: awardList.value,
      level: props.level,
    };
  }

  // 验证表单
  async function validate() {
    try {
      await formRef.value?.validate();
      if (wordCount.value > 1000) {
        throw new Error('工作成绩字数不得超过1000字');
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  // 初始化数据
  function initData(data: any) {
    if (data) {
      // 主表返回字段到表单字段的映射
      dataForm.id = data.id || dataForm.id;
      dataForm.year = data.assessmentYear || data.year || dataForm.year;
      dataForm.name = data.realName || data.name || dataForm.name;
      dataForm.department = data.deptName || data.department || dataForm.department;
      dataForm.birthDate = data.birthDate ? dayjs(data.birthDate) : null;
      dataForm.position = data.position || data.appointDutyName || dataForm.position;
      dataForm.title = data.title || data.appointTitles || dataForm.title;
      dataForm.achievements = data.workPerformance || data.achievements || dataForm.achievements;

      // 处理主表的 paperList（HrYearAssessmentExtraVo），拆分为前端的论文列表和获奖列表
      if (Array.isArray(data.paperList) && data.paperList.length) {
        const papers: any[] = [];
        const awards: any[] = [];
        data.paperList.forEach((item: any) => {
          if (!item) return;
          const extraType = item.extraType;
          if (extraType === '1' || extraType === 1) {
            // 论文信息
            papers.push({
              id: item.id,
              title: item.title || '',
              publication: item.publishInfo || '',
              author: item.authorOrder || '',
            });
          } else if (extraType === '2' || extraType === 2) {
            // 获奖情况
            awards.push({
              id: item.id,
              date: item.awardDate || '',
              name: item.title || '',
              organization: item.approvingAuthority || '',
              level: item.awardLevel || '',
              author: item.authorOrder || '',
            });
          }
        });
        if (papers.length) {
          paperList.value = papers;
        }
        if (awards.length) {
          awardList.value = awards;
        }
      } else {
        if (data.paperList) {
          paperList.value = data.paperList;
        }
        if (data.awardList) {
          awardList.value = data.awardList;
        }
      }
      handleAchievementsChange();
    }
  }

  // 监听数据变化
  watch(
    () => [dataForm, paperList.value, awardList.value],
    () => {
      emit('update:data', getFormData());
    },
    { deep: true },
  );

  // 组件挂载时加载字典数据
  onMounted(() => {
    loadDictData();
  });

  // 暴露方法
  defineExpose({
    getFormData,
    validate,
    initData,
  });
</script>

<style lang="less" scoped>
  .medical-tech-form {
    padding: 0;

    .form-header {
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 8px;
      border-bottom: 2px solid #1890ff;

      .form-title-wrapper {
        display: flex;
        align-items: center;
      }

      .form-title {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        color: #333;
        display: flex;
        align-items: center;

        .level-tag {
          font-size: 16px;
          color: #666;
          margin-left: 8px;
          font-weight: normal;
        }
      }

      .year-info {
        font-size: 14px;
        color: #666;

        .year-value {
          font-weight: 600;
          color: #1890ff;
          margin-left: 4px;
        }
      }
    }

    .form-section {
      margin-bottom: 24px;
    }

    .section-title {
      font-size: 15px;
      font-weight: 600;
      color: #333;
      margin-bottom: 12px;
      padding-left: 8px;
      border-left: 3px solid #1890ff;
      line-height: 1.2;
    }

    .readonly-text {
      padding: 5px 0;
      color: #333;
      font-weight: 500;
      border-bottom: 1px dashed #d9d9d9;
      min-height: 32px;
    }

    .word-count-wrapper {
      position: relative;

      .custom-textarea {
        border-radius: 2px;
        font-size: 14px;
        line-height: 1.6;
        padding: 8px;
        resize: vertical;
      }

      .word-count-tip {
        text-align: right;
        margin-top: 4px;
        font-size: 12px;
        color: #999;

        .tip-label {
          color: #666;
        }

        .text-error {
          color: #ff4d4f;
          font-weight: bold;
        }

        .tip-detail {
          margin-left: 8px;
        }
      }
    }

    .table-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;

      .section-title {
        margin-bottom: 0;
      }
    }

    .custom-table {
      :deep(.ant-table-thead > tr > th) {
        background-color: #f5f7fa;
        font-weight: 600;
        color: #333;
        padding: 8px;
      }

      :deep(.ant-table-tbody > tr > td) {
        padding: 4px 8px;
      }

      :deep(.ant-input) {
        text-align: inherit;
        padding: 4px 0;

        &:focus {
          box-shadow: none;
          background-color: transparent;
          border-bottom: 1px solid #1890ff;
        }
      }

      .text-center {
        text-align: center;
      }
    }

    .empty-text {
      color: #999;
      font-size: 13px;
      padding: 16px 0;
      text-align: center;
    }
  }
</style>
