<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    :title="modalTitle"
    width="600px"
    @ok="handleSubmit">
    <a-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      :label-col="{ span: 6 }"
      :wrapper-col="{ span: 16 }">
      <!-- 模板表单 -->
      <template v-if="isTemplate">
        <a-form-item label="模板名称" name="templateName">
          <a-input v-model:value="formData.templateName" placeholder="请输入模板名称" />
        </a-form-item>

        <a-form-item label="模板类型" name="templateType">
          <a-input v-model:value="formData.templateType" placeholder="请输入模板类型" />
        </a-form-item>

        <a-form-item label="模板描述" name="templateDesc">
          <a-textarea v-model:value="formData.templateDesc" :rows="3" placeholder="请输入模板描述" />
        </a-form-item>

        <a-form-item label="状态" name="status">
          <a-radio-group v-model:value="formData.status">
            <a-radio :value="1">启用</a-radio>
            <a-radio :value="0">禁用</a-radio>
          </a-radio-group>
        </a-form-item>
      </template>

      <!-- 指标表单 -->
      <template v-else>
        <a-form-item label="指标名称" name="title">
          <a-input v-model:value="formData.title" placeholder="请输入指标名称" />
        </a-form-item>

        <a-form-item v-if="level >= 1" label="得分" name="score">
          <a-input-number v-model:value="formData.score" :min="0" :max="100" style="width: 100%" placeholder="请输入得分" />
        </a-form-item>

        <a-form-item v-if="level === 2" label="默认得分" name="defaultScore">
          <a-input-number v-model:value="formData.defaultScore" :min="0" :max="100" style="width: 100%" placeholder="请输入默认得分" />
        </a-form-item>

        <a-form-item v-if="level >= 2" label="排序" name="sortSeq">
          <a-input-number v-model:value="formData.sortSeq" :min="1" style="width: 100%" placeholder="请输入排序" />
        </a-form-item>
      </template>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';
  import {
    createTemplate,
    updateTemplate,
    createQuotasDetail,
    updateQuotasDetail,
    type TemplateForm,
    type QuotasDetailForm,
  } from '/@/api/hr/quotasTemplate';

  defineOptions({ name: 'CriteriaFormModal' });

  const emit = defineEmits(['register', 'success']);

  const formRef = ref();
  const level = ref(1);
  const isEdit = ref(false);
  const isTemplate = ref(false);
  const parentId = ref<string>('');
  const templateId = ref<string>('');

  const modalTitle = computed(() => {
    if (isTemplate.value) {
      return `${isEdit.value ? '编辑' : '新增'}模板`;
    }
    const levelName = ['一', '二', '三'][level.value - 1];
    return `${isEdit.value ? '编辑' : '新增'}${levelName}级指标`;
  });

  const formData = reactive<{
    id: string;
    // 模板字段
    templateName: string;
    templateType: string;
    templateDesc: string;
    status: number;
    // 指标字段
    title: string;
    score: number | undefined;
    defaultScore: number | undefined;
    sortSeq: number | undefined;
  }>({
    id: '',
    templateName: '',
    templateType: '',
    templateDesc: '',
    status: 1,
    title: '',
    score: undefined,
    defaultScore: undefined,
    sortSeq: undefined,
  });

  const formRules = {
    templateName: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
    templateType: [{ required: true, message: '请输入模板类型', trigger: 'blur' }],
    title: [{ required: true, message: '请输入指标名称', trigger: 'blur' }],
    score: [{ required: true, message: '请输入得分', trigger: 'blur' }],
    defaultScore: [{ required: false, message: '请输入默认得分', trigger: 'blur' }],
    sortSeq: [{ required: true, message: '请输入排序', trigger: 'blur' }],
    status: [{ required: true, message: '请选择状态', trigger: 'change' }],
  };

  const [registerModal, { closeModal, setModalProps }] = useModalInner((data) => {
    console.log('表单弹窗数据:', data);
    level.value = data.level || 1;
    isEdit.value = !!data.record;
    isTemplate.value = !!data.isTemplate;
    parentId.value = data.parentId || '';
    templateId.value = data.templateId || '';

    // 重置表单
    formRef.value?.resetFields();

    if (data.record) {
      // 编辑模式
      formData.id = data.record.id;
      if (isTemplate.value) {
        // 模板数据
        formData.templateName = data.record.templateName;
        formData.templateType = data.record.templateType;
        formData.templateDesc = data.record.templateDesc;
        formData.status = data.record.status;
      } else {
        // 指标数据
        formData.title = data.record.title;
        formData.score = data.record.score;
        formData.defaultScore = data.record.defaultScore;
        formData.sortSeq = data.record.sortSeq;
      }
    } else {
      // 新增模式
      formData.id = '';
      formData.templateName = '';
      formData.templateType = '';
      formData.templateDesc = '';
      formData.status = 1;
      formData.title = '';
      formData.score = undefined;
      formData.defaultScore = undefined;
      formData.sortSeq = undefined;
    }
  });

  async function handleSubmit() {
    try {
      await formRef.value.validate();
      
      setModalProps({ confirmLoading: true });
      
      if (isTemplate.value) {
        // 模板表单提交
        const templateData: TemplateForm = {
          templateName: formData.templateName,
          templateType: formData.templateType,
          templateDesc: formData.templateDesc,
          status: formData.status,
        };

        console.log('提交模板数据:', templateData);

        if (isEdit.value) {
          await updateTemplate(formData.id, templateData);
          message.success('编辑模板成功');
        } else {
          await createTemplate(templateData);
          message.success('新增模板成功');
        }
      } else {
        // 指标表单提交
        const quotasData: QuotasDetailForm = {
          title: formData.title,
          parentId: parentId.value || undefined,
          score: formData.score,
          defaultScore: formData.defaultScore,
          sortSeq: formData.sortSeq,
          templateId: templateId.value,
        };

        console.log('提交指标数据:', quotasData);

        if (isEdit.value) {
          await updateQuotasDetail(formData.id, quotasData);
          message.success('编辑成功');
        } else {
          await createQuotasDetail(quotasData);
          message.success('新增成功');
        }
      }
      
      closeModal();
      emit('success', { level: level.value });
    } catch (error) {
      console.error('保存失败:', error);
    } finally {
      setModalProps({ confirmLoading: false });
    }
  }
</script>
