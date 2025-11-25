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
      <a-form-item label="指标名称" name="name">
        <a-input v-model:value="formData.name" placeholder="请输入指标名称" />
      </a-form-item>

      <a-form-item v-if="level === 1" label="状态" name="status">
        <a-radio-group v-model:value="formData.status">
          <a-radio value="启用">启用</a-radio>
          <a-radio value="停用">停用</a-radio>
        </a-radio-group>
      </a-form-item>

      <a-form-item v-if="level >= 2" label="得分" name="score">
        <a-input-number v-model:value="formData.score" :min="0" :max="100" style="width: 100%" placeholder="请输入得分" />
      </a-form-item>

      <a-form-item v-if="level === 2" label="排序" name="defaultSort">
        <a-input-number v-model:value="formData.defaultSort" :min="1" style="width: 100%" placeholder="请输入排序" />
      </a-form-item>

      <a-form-item v-if="level === 3" label="排序" name="sort">
        <a-input-number v-model:value="formData.sort" :min="1" style="width: 100%" placeholder="请输入排序" />
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';

  defineOptions({ name: 'CriteriaFormModal' });

  const emit = defineEmits(['register', 'success']);

  const formRef = ref();
  const level = ref(1);
  const isEdit = ref(false);
  const parentId = ref<string>('');

  const modalTitle = computed(() => {
    const levelName = ['一', '二', '三'][level.value - 1];
    return `${isEdit.value ? '编辑' : '新增'}${levelName}级指标`;
  });

  const formData = reactive({
    id: '',
    name: '',
    status: '启用',
    score: undefined,
    defaultSort: undefined,
    sort: undefined,
  });

  const formRules = {
    name: [{ required: true, message: '请输入指标名称', trigger: 'blur' }],
    score: [{ required: true, message: '请输入得分', trigger: 'blur' }],
    defaultSort: [{ required: true, message: '请输入排序', trigger: 'blur' }],
    sort: [{ required: true, message: '请输入排序', trigger: 'blur' }],
  };

  const [registerModal, { closeModal }] = useModalInner((data) => {
    console.log('表单弹窗数据:', data);
    level.value = data.level || 1;
    isEdit.value = !!data.record;
    parentId.value = data.parentId || '';

    // 重置表单
    formRef.value?.resetFields();

    if (data.record) {
      // 编辑模式
      Object.assign(formData, data.record);
    } else {
      // 新增模式
      Object.assign(formData, {
        id: '',
        name: '',
        status: '启用',
        score: undefined,
        defaultSort: undefined,
        sort: undefined,
      });
    }
  });

  async function handleSubmit() {
    try {
      await formRef.value.validate();
      console.log('提交数据:', { ...formData, level: level.value, parentId: parentId.value });
      
      // TODO: 调用接口保存
      message.success(isEdit.value ? '编辑成功' : '新增成功');
      closeModal();
      emit('success');
    } catch (error) {
      console.error('表单验证失败:', error);
    }
  }
</script>
