<template>
  <a-form-item label="可选范围">
    <zhpt-select v-model:value="activeData.selectType" :options="zhptKey === 'userSelect' ? userSelectTypeOptions : selectTypeOptions" @change="onTypeChange" />
    <template v-if="activeData.selectType === 'custom'">
      <template v-if="zhptKey === 'organizeSelect'">
        <ZhptOrganizeSelect v-model:value="activeData.ableIds" modalTitle="添加组织" buttonType="button" multiple hasSys class="!mt-10px" @change="onChange" />
      </template>
      <template v-if="zhptKey === 'depSelect'">
        <ZhptDepSelect v-model:value="activeData.ableIds" modalTitle="添加部门" buttonType="button" multiple hasSys class="!mt-10px" @change="onChange" />
      </template>
      <template v-if="zhptKey === 'posSelect'">
        <ZhptPosSelect v-model:value="activeData.ableIds" modalTitle="添加岗位" buttonType="button" multiple hasSys class="!mt-10px" @change="onChange" />
      </template>
      <template v-if="zhptKey === 'roleSelect'">
        <ZhptRoleSelect v-model:value="activeData.ableIds" modalTitle="添加角色" buttonType="button" multiple hasSys class="!mt-10px" @change="onChange" />
      </template>
      <template v-if="zhptKey === 'groupSelect'">
        <ZhptGroupSelect v-model:value="activeData.ableIds" modalTitle="添加分组" buttonType="button" multiple hasSys class="!mt-10px" @change="onChange" />
      </template>
      <template v-if="['usersSelect', 'userSelect'].includes(zhptKey)">
        <ZhptUsersSelect v-model:value="activeData.ableIds" modalTitle="添加用户" buttonType="button" multiple hasSys class="!mt-10px" @change="onChange" />
      </template>
    </template>
    <template v-if="zhptKey === 'userSelect' && ['dep', 'pos', 'role', 'group'].includes(activeData.selectType)">
      <zhpt-radio v-model:value="activeData.relationField" :options="formFieldsOptions" class="relation-radio" />
    </template>
  </a-form-item>
  <a-form-item label="默认值">
    <component
      :is="activeData.__config__.tag"
      v-model:value="activeData.__config__.defaultValue"
      :multiple="activeData.multiple"
      :selectType="activeData.selectType"
      :ableIds="activeData.ableIds"
      :disabled="activeData.__config__.defaultCurrent" />
    <a-checkbox v-model:checked="activeData.__config__.defaultCurrent" class="!mt-8px" :disabled="activeData.selectType !== 'all'" @change="onChange">
      默认为当前登录{{ getLabel(activeData.__config__.zhptKey) }}
    </a-checkbox>
  </a-form-item>
  <a-form-item label="能否清空">
    <a-switch v-model:checked="activeData.clearable" />
  </a-form-item>
  <a-form-item label="能否多选">
    <a-switch v-model:checked="activeData.multiple" @change="onChange" />
  </a-form-item>
  <template v-if="zhptKey === 'userSelect'">
    <a-form-item label="显示字段">
      <div class="field-config-list">
        <div v-for="item in availableFields" :key="item.field" class="field-config-item">
          <a-checkbox 
            :checked="isFieldSelected(item.field)" 
            @change="(e) => toggleField(e.target.checked, item)"
            class="field-checkbox">
            {{ item.defaultLabel }}
          </a-checkbox>
          <a-input 
            v-if="isFieldSelected(item.field)"
            :value="getFieldLabel(item.field)"
            @change="(e) => updateFieldLabel(item.field, e.target.value)"
            placeholder="自定义标签"
            class="field-label-input"
            size="small" />
        </div>
      </div>
    </a-form-item>
  </template>
</template>
<script lang="ts" setup>
  import { computed, unref } from 'vue';

  defineOptions({ inheritAttrs: false });
  const props = defineProps(['activeData', 'drawingList']);

  const selectTypeOptions = [
    { id: 'all', fullName: '全部' },
    { id: 'custom', fullName: '自定义' },
  ];
  const userSelectTypeOptions = [
    ...selectTypeOptions,
    { id: 'dep', fullName: '部门组件联动' },
    { id: 'pos', fullName: '岗位组件联动' },
    { id: 'role', fullName: '角色组件联动' },
    { id: 'group', fullName: '分组组件联动' },
  ];

  const zhptKey = computed(() => unref(props.activeData).__config__?.zhptKey);

  // 可用字段列表
  const availableFields = [
    { field: 'realName', defaultLabel: '姓名' },
    { field: 'staffNumber', defaultLabel: '工号' },
    { field: 'certificatesNumber', defaultLabel: '身份证号' },
    { field: 'hrMainDeptName', defaultLabel: '部门' },
    { field: 'age', defaultLabel: '年龄' },
  ];

  // 初始化 showFields 为数组（如果不存在）
  if (!props.activeData.showFields) {
    props.activeData.showFields = [];
  }

  // 检查字段是否被选中
  function isFieldSelected(field: string) {
    return props.activeData.showFields.some((item: any) => item.field === field);
  }

  // 获取字段的自定义标签
  function getFieldLabel(field: string) {
    const item = props.activeData.showFields.find((item: any) => item.field === field);
    return item?.label || '';
  }

  // 切换字段选中状态
  function toggleField(checked: boolean, fieldItem: any, index: number) {
    if (checked) {
      // 添加字段
      props.activeData.showFields.push({
        field: fieldItem.field,
        label: fieldItem.defaultLabel,
      });
    } else {
      // 移除字段
      const idx = props.activeData.showFields.findIndex((item: any) => item.field === fieldItem.field);
      if (idx > -1) {
        props.activeData.showFields.splice(idx, 1);
      }
    }
  }

  // 更新字段标签
  function updateFieldLabel(field: string, label: string) {
    const item = props.activeData.showFields.find((item: any) => item.field === field);
    if (item) {
      item.label = label;
    }
  }
  const formFieldsOptions = computed(() => {
    if (props.activeData.selectType === 'all' || props.activeData.selectType === 'custom') return [];
    let list: any[] = [];
    const loop = (data, parent?) => {
      if (!data) return;
      if (data.__config__ && isIncludesTable(data) && data.__config__.children && Array.isArray(data.__config__.children)) {
        loop(data.__config__.children, data);
      }
      if (Array.isArray(data)) data.forEach(d => loop(d, parent));
      if (data.__vModel__ && data.__config__.zhptKey === `${props.activeData.selectType}Select` && data.__vModel__ !== props.activeData.__vModel__) {
        const isTableChild = parent && parent.__config__ && parent.__config__.zhptKey === 'table';
        list.push({
          id: isTableChild ? parent.__vModel__ + '-' + data.__vModel__ : data.__vModel__,
          fullName: isTableChild ? parent.__config__.label + '-' + data.__config__.label : data.__config__.label,
          ...data,
        });
      }
    };
    loop(props.drawingList);
    return list;
  });

  function isIncludesTable(data) {
    if ((!data.__config__.layout || data.__config__.layout === 'rowFormItem') && data.__config__.zhptKey !== 'table') return true;
    if (props.activeData.__config__.isSubTable) return props.activeData.__config__.parentVModel === data.__vModel__;
    return data.__config__.zhptKey !== 'table';
  }
  function onTypeChange() {
    onChange();
    props.activeData.ableIds = [];
    props.activeData.__config__.defaultCurrent = false;
    if (props.activeData.__config__.zhptKey === 'userSelect') props.activeData.relationField = '';
  }
  function onChange() {
    props.activeData.__config__.defaultValue = props.activeData.multiple || unref(zhptKey) === 'organizeSelect' ? [] : '';
  }
  function getLabel(key) {
    if (key === 'organizeSelect') return '组织';
    if (key === 'depSelect') return '部门';
    if (key === 'posSelect') return '岗位';
    if (key === 'roleSelect') return '角色';
    if (key === 'groupSelect') return '分组';
    return '用户';
  }
</script>
<style lang="less" scoped>
  .relation-radio {
    margin-top: 10px;
    :deep(.ant-radio-wrapper) {
      display: block;
    }
  }
  
  .field-config-list {
    .field-config-item {
      margin-bottom: 12px;
      
      .field-checkbox {
        margin-bottom: 6px;
      }
      
      .field-label-input {
        width: 100%;
        margin-left: 24px;
      }
    }
  }
</style>
