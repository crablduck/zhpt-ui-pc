<template>
  <div class="institution-staff-form">
    <a-form :colon="false" :labelCol="{ style: { width: '100px' } }" :model="dataForm" ref="formRef">
      <!-- 标题和年份 -->
      <div class="form-header">
        <h2 class="form-title">事业单位工作人员年度考核登记表</h2>
        <div class="year-info">
          考核年度：<span class="year-value">{{ dataForm.year }}</span>
        </div>
      </div>

      <!-- 基本信息 -->
      <div class="form-section">
        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item label="单位">
              <div class="readonly-text">{{ dataForm.unit }}</div>
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item label="姓名">
              <div class="readonly-text">{{ dataForm.name }}</div>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="性别">
              <div class="readonly-text">{{ dataForm.gender }}</div>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="出生年月">
              <div class="readonly-text">{{ dataForm.birthDate ? dataForm.birthDate.format('YYYY-MM-DD') : '' }}</div>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="文化程度">
              <a-select
                v-model:value="dataForm.education"
                placeholder="请选择"
                :disabled="disabled"
                :options="educationOptions"
                :field-names="{ label: 'fullName', value: 'id' }">
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="政治面貌">
              <a-select
                v-model:value="dataForm.politicalStatus"
                placeholder="请选择"
                :disabled="disabled"
                :options="politicalStatusOptions"
                :field-names="{ label: 'fullName', value: 'id' }">
              </a-select>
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

      <!-- 本年度工作总结 -->
      <div class="form-section">
        <div class="section-title">本年度工作总结</div>
        <div class="word-count-wrapper">
          <a-textarea
            v-model:value="dataForm.summary"
            :rows="12"
            placeholder="请输入本年度工作总结..."
            :show-count="false"
            class="custom-textarea"
            :disabled="disabled"
            @input="handleSummaryChange" />
          <div class="word-count-tip">
            <span class="tip-label">字数统计：</span>
            <span :class="{ 'text-error': wordCount > 1000 }">{{ wordCount }}</span> / 1000
            <span class="tip-detail">(注：换行、空行算50个字)</span>
          </div>
        </div>
      </div>
    </a-form>
  </div>
</template>

<script lang="ts" setup>
  import { ref, reactive, watch, computed, onMounted } from 'vue';
  import dayjs, { Dayjs } from 'dayjs';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';

  const props = defineProps({
    record: {
      type: Object,
      default: () => ({}),
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  });

  // 文化程度选项
  const educationOptions = ref([
    { fullName: '博士研究生', id: '博士研究生' },
    { fullName: '硕士研究生', id: '硕士研究生' },
    { fullName: '本科', id: '本科' },
    { fullName: '专科', id: '专科' },
    { fullName: '高中', id: '高中' },
  ]);

  // 政治面貌选项
  const politicalStatusOptions = ref([
    { fullName: '中共党员', id: '中共党员' },
    { fullName: '中共预备党员', id: '中共预备党员' },
    { fullName: '共青团员', id: '共青团员' },
    { fullName: '民主党派', id: '民主党派' },
    { fullName: '群众', id: '群众' },
  ]);

  const emit = defineEmits(['update:data']);

  const formRef = ref();

  // 表单数据
  const dataForm = reactive({
    id: '',
    year: 2022,
    unit: '人事科',
    name: '系统管理员',
    gender: '男',
    birthDate: null as Dayjs | null,
    education: '',
    politicalStatus: '中共党员',
    position: '',
    title: '',
    summary: '',
  });

  // 字数统计
  const wordCount = ref(0);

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

  // 处理工作总结输入
  function handleSummaryChange() {
    const text = dataForm.summary || '';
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

  // 获取表单数据
  function getFormData() {
    return {
      ...dataForm,
      // birthDate 需要转换为时间戳（毫秒）
      birthDate: dataForm.birthDate ? dataForm.birthDate.valueOf() : '',
      formType: 'institution',
    };
  }

  // 验证表单
  async function validate() {
    try {
      await formRef.value?.validate();
      if (wordCount.value > 1000) {
        throw new Error('工作总结字数不得超过1000字');
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  // 初始化数据
  function initData(data: any) {
    if (data) {
      dataForm.id = data.id || dataForm.id;
      dataForm.year = data.assessmentYear || data.year || dataForm.year;
      dataForm.unit = data.deptName || data.unit || dataForm.unit;
      dataForm.name = data.realName || data.name || dataForm.name;

      // 性别：后端一般用 1/2 或 M/F，这里简单按 1=男，其它=女 处理
      if (Object.prototype.hasOwnProperty.call(data, 'gender')) {
        if (data.gender === '1' || data.gender === 1) {
          dataForm.gender = '男';
        } else if (data.gender === '2' || data.gender === 2) {
          dataForm.gender = '女';
        } else if (typeof data.gender === 'string') {
          dataForm.gender = data.gender;
        }
      }

      dataForm.birthDate = data.birthDate ? dayjs(data.birthDate) : null;
      dataForm.education = data.education || data.lastDegree || dataForm.education;
      dataForm.politicalStatus = data.politicalStatus || data.political || dataForm.politicalStatus;
      dataForm.position = data.position || data.appointDutyName || dataForm.position;
      dataForm.title = data.title || data.appointTitles || dataForm.title;
      dataForm.summary = data.workSummary || data.summary || dataForm.summary;
      handleSummaryChange();
    }
  }

  // 监听数据变化
  watch(
    () => dataForm,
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
  .institution-staff-form {
    padding: 0;

    .form-header {
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 8px;
      border-bottom: 2px solid #1890ff;

      .form-title {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        color: #333;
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
  }
</style>
