<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="选择红头模板"
    :width="500"
    @ok="handleOk"
  >
    <a-form layout="vertical">
      <a-form-item label="红头模板" required>
        <a-select
          v-model:value="selectedTemplateId"
          placeholder="请选择红头模板"
          :options="templateOptions"
          :loading="loading"
          show-search
          :filter-option="filterOption"
        />
      </a-form-item>
      
      <a-alert
        message="提示"
        description="选择红头模板后，系统会将红头内容与正文合并"
        type="info"
        show-icon
        :closable="false"
      />
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';

  defineOptions({ name: 'RedTemplateSelectModal' });

  const emit = defineEmits(['register', 'select']);

  const loading = ref(false);
  const templateList = ref<any[]>([]);
  const selectedTemplateId = ref<string>('');

  // 转换为下拉选项格式
  const templateOptions = computed(() => {
    return templateList.value.map(item => ({
      label: item.headerName,
      value: item.id,
    }));
  });

  const [registerModal, { closeModal }] = useModalInner((data) => {
    console.log('[红头模板选择] 接收到的数据:', data);
    
    // 重置状态
    selectedTemplateId.value = '';
    
    // 接收传入的模板列表
    if (data && Array.isArray(data.templates)) {
      templateList.value = data.templates;
      console.log('[红头模板选择] 模板列表:', templateList.value);
      
      // 默认选中第一个模板
      if (templateList.value.length > 0) {
        selectedTemplateId.value = templateList.value[0].id;
        console.log('[红头模板选择] 默认选中模板ID:', selectedTemplateId.value);
      }
    } else {
      console.log('[红头模板选择] 数据格式不正确或为空');
      templateList.value = [];
    }
    
    console.log('[红头模板选择] 最终模板数量:', templateList.value.length);
  });

  function filterOption(input: string, option: any) {
    return option.label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
  }

  function handleOk() {
    if (!selectedTemplateId.value) {
      message.warning('请选择一个红头模板');
      return;
    }

    const selectedTemplate = templateList.value.find(t => t.id === selectedTemplateId.value);
    
    if (!selectedTemplate) {
      message.error('未找到选中的模板');
      return;
    }

    emit('select', selectedTemplate);
    closeModal();
  }
</script>

<style lang="less" scoped>
  // 简化样式，只保留必要的
</style>

