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

  <a-divider>主子表关联</a-divider>

  <a-form-item>
    <template #label>
      主表字段
      <BasicHelp text="选择当前表单中的字段，通常是主键或唯一标识字段" />
    </template>
    <zhpt-select
      v-model:value="parentField"
      placeholder="请选择主表字段"
      :options="formFieldOptions"
      showSearch
      allowClear
      @change="onRelationChange" />
  </a-form-item>

  <a-form-item>
    <template #label>
      子表字段
      <BasicHelp text="选择引用表单中的关联字段，该字段值将与主表字段匹配" />
    </template>
    <zhpt-select
      v-model:value="childField"
      placeholder="请选择子表字段"
      :options="childFieldOptions"
      showSearch
      allowClear
      @change="onRelationChange" />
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
  import { getVisualDevSelector, getFormDataFields } from '/@/api/onlineDev/visualDev';
  import { ref, onMounted, computed } from 'vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { BasicHelp } from '/@/components/Basic';

  defineOptions({ inheritAttrs: false });
  const props = defineProps(['activeData', 'drawingList']);
  const { createMessage } = useMessage();

  const pageSizeOptions = [
    { id: 20, fullName: '20条' },
    { id: 50, fullName: '50条' },
    { id: 80, fullName: '80条' },
    { id: 100, fullName: '100条' },
  ];

  const treeData = ref([]);
  const childFieldOptions = ref<any[]>([]);
  
  // 从 drawingList 中提取主表字段选项
  const formFieldOptions = computed(() => {
    if (!props.drawingList || !Array.isArray(props.drawingList)) {
      return [];
    }
    
    const fields: any[] = [];
    const loop = (data: any[]) => {
      data.forEach(item => {
        if (item.__vModel__ && item.__config__) {
          fields.push({
            id: item.__vModel__,
            fullName: item.__config__.label + ' (' + item.__vModel__ + ')',
            vmodel: item.__vModel__,
            label: item.__config__.label,
          });
        }
        // 递归处理子字段
        if (item.__config__?.children && Array.isArray(item.__config__.children)) {
          loop(item.__config__.children);
        }
      });
    };
    
    loop(props.drawingList);
    return fields;
  });

  // 主表字段和子表字段
  const parentField = computed({
    get: () => props.activeData.relationConfig?.parentField || '',
    set: (val) => {
      if (!props.activeData.relationConfig) {
        props.activeData.relationConfig = {};
      }
      props.activeData.relationConfig.parentField = val;
    }
  });

  const childField = computed({
    get: () => props.activeData.relationConfig?.childField || '',
    set: (val) => {
      if (!props.activeData.relationConfig) {
        props.activeData.relationConfig = {};
      }
      props.activeData.relationConfig.childField = val;
    }
  });

  function onModelIdChange(val) {
    if (val) {
      // 清空子表字段选择
      childField.value = '';
      childFieldOptions.value = [];
      // 加载子表字段列表
      loadChildFields(val);
    } else {
      childFieldOptions.value = [];
    }
  }

  function onRelationChange() {
    if (parentField.value && childField.value) {
      createMessage.success('关联配置已设置');
    }
  }

  function loadChildFields(modelId: string) {
    // 获取引用表单的字段列表
    getFormDataFields(modelId, 1).then(res => {
      childFieldOptions.value = res.data.list.map(o => ({
        ...o,
        id: o.vmodel,
        fullName: o.label,
      }));
    }).catch(() => {
      createMessage.error('获取子表字段失败');
    });
  }

  function getFeatureList() {
    // 获取所有已发布的表单列表
    getVisualDevSelector({ type: 1, webType: '1,2', isRelease: 1 }).then(res => {
      treeData.value = res.data.list;
    });
  }

  onMounted(() => {
    getFeatureList();
    // 如果已经选择了模型，加载字段列表
    if (props.activeData.modelId) {
      loadChildFields(props.activeData.modelId);
    }
  });
</script>

<style scoped>
.right-radio {
  width: 100%;
}
</style>
