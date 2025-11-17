<template>
  <a-form-item label="引用表单模型">
    <ZhptTreeSelect 
      v-model:value="activeData.modelId" 
      :options="treeData" 
      placeholder="请选择要引用的表单" 
      lastLevel 
      allowClear 
      @change="onModelIdChange" />
  </a-form-item>
  
  <a-divider>列表设置</a-divider>
  
  <a-form-item label="显示分页">
    <a-switch v-model:checked="activeData.showPagination" />
  </a-form-item>
  
  <a-form-item label="每页条数" v-if="activeData.showPagination">
    <zhpt-radio 
      v-model:value="activeData.pageSize" 
      :options="pageSizeOptions" 
      optionType="button" 
      button-style="solid" 
      class="right-radio" />
  </a-form-item>
  
  <a-divider>工具栏按钮</a-divider>
  
  <a-form-item label="显示新增">
    <a-switch v-model:checked="activeData.enableAdd" />
  </a-form-item>
  
  <a-form-item label="显示导入">
    <a-switch v-model:checked="activeData.enableImport" />
  </a-form-item>
  
  <a-form-item label="显示导出">
    <a-switch v-model:checked="activeData.enableExport" />
  </a-form-item>
  
  <a-divider>操作列按钮</a-divider>
  
  <a-form-item label="显示操作列">
    <a-switch v-model:checked="activeData.showAction" />
  </a-form-item>
  
  <a-form-item label="允许查看" v-if="activeData.showAction">
    <a-switch v-model:checked="activeData.enableView" />
  </a-form-item>
  
  <a-form-item label="允许编辑" v-if="activeData.showAction">
    <a-switch v-model:checked="activeData.enableEdit" />
  </a-form-item>
  
  <a-form-item label="允许删除" v-if="activeData.showAction">
    <a-switch v-model:checked="activeData.enableDelete" />
  </a-form-item>
</template>

<script lang="ts" setup>
  import { getVisualDevSelector } from '/@/api/onlineDev/visualDev';
  import { ref, onMounted } from 'vue';
  import { useMessage } from '/@/hooks/web/useMessage';

  defineOptions({ inheritAttrs: false });
  const props = defineProps(['activeData']);
  const { createMessage } = useMessage();

  const pageSizeOptions = [
    { id: 20, fullName: '20条' },
    { id: 50, fullName: '50条' },
    { id: 80, fullName: '80条' },
    { id: 100, fullName: '100条' },
  ];

  const treeData = ref([]);

  function onModelIdChange(val) {
    if (val) {
      createMessage.success('已选择引用表单模型');
    }
  }

  function getFeatureList() {
    // 获取所有已发布的表单列表
    getVisualDevSelector({ type: 1, webType: '1,2', isRelease: 1 }).then(res => {
      treeData.value = res.data.list;
    });
  }

  onMounted(() => {
    getFeatureList();
  });
</script>

<style scoped>
.right-radio {
  width: 100%;
}
</style>
