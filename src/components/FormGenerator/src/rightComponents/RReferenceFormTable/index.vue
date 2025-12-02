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

  <!-- <a-divider>主子表关联</a-divider>

  <a-form-item>
    <template #label>
      主表字段
      <BasicHelp text="选择当前表单中的字段，通常是主键或唯一标识字段" />
    </template>
    <zhpt-select
      v-model:value="parentField"
      placeholder="请选择主表字段（含数据库字段）"
      :options="parentFieldOptions"
      showSearch
      allowClear
      @change="onRelationChange"
      @dropdown-visible-change="onParentFieldDropdownChange" />
  </a-form-item>

  <a-form-item>
    <template #label>
      子表字段
      <BasicHelp text="选择引用表单中的关联字段，该字段值将与主表字段匹配" />
    </template>
    <zhpt-select
      v-model:value="childField"
      placeholder="请选择子表字段（含数据库字段）"
      :options="childFieldOptions"
      showSearch
      allowClear
      @change="onRelationChange" />
  </a-form-item> -->
  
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

  <a-alert 
    message="提示" 
    description="列表显示字段和操作按钮将根据引用表单的配置自动渲染"
    type="info" 
    show-icon 
    style="margin-top: 16px" />
</template>

<script lang="ts" setup>
  import { getVisualDevSelector, getFormDataFields, getInfo } from '/@/api/onlineDev/visualDev';
  import { getDataModelFieldList } from '/@/api/systemData/dataModel';
  import { ref, onMounted, computed } from 'vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { BasicHelp } from '/@/components/Basic';

  defineOptions({ inheritAttrs: false });
  const props = defineProps(['activeData', 'drawingList', 'formInfo']);
  const { createMessage } = useMessage();

  const pageSizeOptions = [
    { id: 20, fullName: '20条' },
    { id: 50, fullName: '50条' },
    { id: 80, fullName: '80条' },
    { id: 100, fullName: '100条' },
  ];

  const treeData = ref([]);
  const childFieldOptions = ref<any[]>([]);
  const parentFieldOptions = ref<any[]>([]); // 主表数据库字段列表
  
  // 表单字段选项（用于显示提示，可选）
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

  // 加载主表数据库字段（方案3：使用 formInfo prop）
  async function loadParentFields() {
    console.log('loadParentFields - formInfo:', props.formInfo);
    
    // 从 formInfo 获取当前表单的数据库信息
    const dbLinkId = props.formInfo?.dbLinkId || '0';
    
    // tables 可能是字符串，需要解析
    let tablesArray = props.formInfo?.tables;
    if (typeof tablesArray === 'string') {
      try {
        tablesArray = JSON.parse(tablesArray);
      } catch (e) {
        console.error('解析 tables 失败:', e);
        tablesArray = [];
      }
    }
    
    // 找到主表（typeId == '1'）
    const mainTable = tablesArray?.find(t => t.typeId == '1' || t.typeId === 1);
    const tableName = mainTable?.table;
    
    console.log('loadParentFields - dbLinkId:', dbLinkId, 'tableName:', tableName, 'mainTable:', mainTable);
    
    if (!tableName) {
      // 如果没有表名，降级使用表单字段接口
      const currentFormId = props.formInfo?.id || props.activeData.__config__?.formId || props.drawingList?.[0]?.__config__?.formId;
      if (currentFormId) {
        try {
          const res = await getFormDataFields(currentFormId, 0);
          parentFieldOptions.value = res.data.list.map(o => ({
            ...o,
            id: o.vmodel,
            fullName: `${o.label} (${o.vmodel})`,
          }));
          return;
        } catch (error) {
          // 继续执行下面的降级逻辑
        }
      }
      // 最终降级为表单字段
      parentFieldOptions.value = formFieldOptions.value;
      createMessage.warning('未找到数据库表信息，仅显示表单字段');
      return;
    }
    
    try {
      // 使用数据模型接口获取数据库表的所有字段（type=0 表示包含所有字段）
      const res = await getDataModelFieldList(dbLinkId, tableName, '0');
      console.log('loadParentFields - 数据库字段返回:', res);
      
      parentFieldOptions.value = res.data.list.map(o => ({
        ...o,
        id: o.field,
        fullName: `${o.fieldName} (${o.field})`,
        vmodel: o.field,
        label: o.fieldName,
      }));
      
      console.log('loadParentFields - parentFieldOptions:', parentFieldOptions.value);
    } catch (error) {
      // 失败时降级使用表单字段
      parentFieldOptions.value = formFieldOptions.value;
      createMessage.error('获取主表数据库字段失败，已降级为表单字段');
    }
  }

  // 加载子表数据库字段（方案2：先获取表单信息，再查数据库字段）
  async function loadChildFields(modelId: string) {
    try {
      // 步骤1：获取引用表单的详细信息
      const formInfoRes = await getInfo(modelId);
      const formInfo = formInfoRes.data;
      console.log('loadChildFields - formInfo:', formInfo);
      
      const dbLinkId = formInfo.dbLinkId || '0';
      
      // tables 可能是字符串，需要解析
      let tablesArray = formInfo.tables;
      if (typeof tablesArray === 'string') {
        try {
          tablesArray = JSON.parse(tablesArray);
        } catch (e) {
          console.error('解析 tables 失败:', e);
          tablesArray = [];
        }
      }
      
      // 找到主表（typeId == '1'）
      const mainTable = tablesArray?.find(t => t.typeId == '1' || t.typeId === 1);
      const tableName = mainTable?.table;
      
      console.log('loadChildFields - dbLinkId:', dbLinkId, 'tableName:', tableName, 'mainTable:', mainTable);
      
      if (!tableName) {
        // 如果没有表名，降级使用表单字段接口
        try {
          const res = await getFormDataFields(modelId, 0);
          childFieldOptions.value = res.data.list.map(o => ({
            ...o,
            id: o.vmodel,
            fullName: `${o.label} (${o.vmodel})`,
          }));
          createMessage.warning('引用表单未配置数据库表，仅显示表单字段');
          return;
        } catch (error) {
          createMessage.error('获取子表字段失败');
          return;
        }
      }
      
      // 步骤2：使用数据模型接口获取数据库表的所有字段（type=0 表示包含所有字段）
      const res = await getDataModelFieldList(dbLinkId, tableName, '0');
      console.log('loadChildFields - 数据库字段返回:', res);
      
      childFieldOptions.value = res.data.list.map(o => ({
        ...o,
        id: o.field,
        fullName: `${o.fieldName} (${o.field})`,
        vmodel: o.field,
        label: o.fieldName,
      }));
      
      console.log('loadChildFields - childFieldOptions:', childFieldOptions.value);
    } catch (error) {
      console.error('获取子表字段失败:', error);
      createMessage.error('获取子表字段失败');
    }
  }

  // 主表字段下拉框打开时触发
  function onParentFieldDropdownChange(visible: boolean) {
    if (visible && parentFieldOptions.value.length === 0) {
      loadParentFields();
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
    // 加载主表字段
    loadParentFields();
    // 如果已经选择了模型，加载子表字段列表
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
