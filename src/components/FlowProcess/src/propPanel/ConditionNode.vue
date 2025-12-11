<template>
  <section class="common-pane condition-pane">
    <ScrollContainer class="config-content condition-content">
      <div class="condition-main">
        <div class="mb-10px" v-if="formConf.conditions?.length">
          <span class="mr-10px">分组匹配逻辑</span>
          <zhpt-select v-model:value="formConf.matchLogic" placeholder="请选择" :options="logicOptions" class="!w-68px" />
        </div>
        <div class="condition-list" v-for="(item, index) in formConf.conditions" :key="index">
          <a-row :gutter="8">
            <a-col :span="5" class="!flex align-middle flex-nowrap">
              <span class="leading-32px mr-10px">条件逻辑</span>
              <zhpt-select
                v-model:value="item.logic"
                placeholder="请选择"
                class="!flex-1"
                :options="logicOptions"
                @change="(val, data) => onLogicChange(item, val, data)" />
            </a-col>
            <a-col :span="18">
              <a-button preIcon="icon-zhpt icon-zhpt-btn-add" @click="addItem(index)">添加条件</a-button>
              <a-button preIcon="icon-zhpt icon-zhpt-nav-close" class="ml-8px" @click="delGroup(index)">删除分组</a-button>
            </a-col>
          </a-row>
          <a-row :gutter="8" v-for="(child, childIndex) in item.groups" :key="index + childIndex" class="mt-10px">
            <a-col :span="9" class="!flex items-center">
              <zhpt-select v-model:value="child.fieldType" :options="conditionTypeOptions" @change="onFieldTypeChange(child)" class="!w-85px" />
              <zhpt-select
                v-model:value="child.field"
                :options="usedFormItems"
                placeholder="请选择字段"
                allowClear
                showSearch
                :fieldNames="{ options: 'options1' }"
                class="!flex-1"
                @change="(val, data) => onFieldChange(child, val, data, index, childIndex)"
                v-if="child.fieldType === 1" />
              <a-button @click="editFormula(child, index, childIndex)" class="!flex-1" v-if="child.fieldType === 3">公式编辑</a-button>
            </a-col>
            <a-col :span="5">
              <zhpt-select
                class="w-full"
                v-model:value="child.symbol"
                placeholder="运算符号"
                :options="symbolOptions"
                @change="(val, data) => onSymbolChange(child, val, data)" />
            </a-col>
            <a-col :span="9" class="!flex items-center">
              <zhpt-select v-model:value="child.fieldValueType" :options="getConditionTypeOptions1(child)" @change="onFieldValueTypeChange(child)" class="!w-85px" />
              <zhpt-select
                v-model:value="child.fieldValue"
                :options="usedFormItems"
                placeholder="请选择字段"
                allowClear
                showSearch
                :fieldNames="{ options: 'options1' }"
                class="flex-1"
                @change="(val, data) => onFieldValueChange(child, val, data)"
                v-if="child.fieldValueType === 1" />
              <div class="flex-1 w-150px" v-if="child.fieldValueType === 2">
                <template v-if="child.zhptKey === 'inputNumber'">
                  <a-input-number v-model:value="child.fieldValue" placeholder="请输入" :precision="child.precision" />
                </template>
                <template v-else-if="child.zhptKey === 'calculate'">
                  <a-input-number v-model:value="child.fieldValue" placeholder="请输入" :precision="2" />
                </template>
                <template v-else-if="['rate', 'slider'].includes(child.zhptKey)">
                  <a-input-number v-model:value="child.fieldValue" placeholder="请输入" />
                </template>
                <template v-else-if="child.zhptKey === 'switch'">
                  <zhpt-switch v-model:value="child.fieldValue" />
                </template>
                <template v-else-if="child.zhptKey === 'timePicker'">
                  <zhpt-time-picker v-model:value="child.fieldValue" :format="child.format || 'HH:mm:ss'" allowClear />
                </template>
                <template v-else-if="['datePicker', 'createTime', 'modifyTime'].includes(child.zhptKey)">
                  <zhpt-date-picker v-model:value="child.fieldValue" :format="child.format" allowClear @change="onConditionDateChange($event, child)" />
                </template>
                <template v-else-if="['organizeSelect', 'currOrganize'].includes(child.zhptKey)">
                  <zhpt-organize-select v-model:value="child.fieldValue" allowClear @change="(val, data) => onConditionListChange(child, val, data)" />
                </template>
                <template v-else-if="['depSelect'].includes(child.zhptKey)">
                  <zhpt-dep-select v-model:value="child.fieldValue" allowClear @change="(val, data) => onConditionObjChange(child, val, data)" />
                </template>
                <template v-else-if="child.zhptKey === 'roleSelect'">
                  <zhpt-role-select v-model:value="child.fieldValue" allowClear @change="(val, data) => onConditionObjChange(child, val, data)" />
                </template>
                <template v-else-if="child.zhptKey === 'groupSelect'">
                  <zhpt-group-select v-model:value="child.fieldValue" allowClear @change="(val, data) => onConditionObjChange(child, val, data)" />
                </template>
                <template v-else-if="['posSelect', 'currPosition'].includes(child.zhptKey)">
                  <zhpt-pos-select v-model:value="child.fieldValue" allowClear @change="(val, data) => onConditionObjChange(child, val, data)" />
                </template>
                <template v-else-if="['userSelect', 'createUser', 'modifyUser'].includes(child.zhptKey)">
                  <zhpt-user-select v-model:value="child.fieldValue" hasSys allowClear @change="(val, data) => onConditionObjChange(child, val, data)" />
                </template>
                <template v-else-if="['usersSelect'].includes(child.zhptKey)">
                  <zhpt-users-select v-model:value="child.fieldValue" allowClear @change="(val, data) => onConditionObjChange(child, val, data)" />
                </template>
                <template v-else-if="child.zhptKey === 'areaSelect'">
                  <zhpt-area-select
                    v-model:value="child.fieldValue"
                    :level="child.level"
                    allowClear
                    @change="(val, data) => onConditionListChange(child, val, data)" />
                </template>
                <template v-else>
                  <a-input v-model:value="child.fieldValue" placeholder="请输入" allowClear />
                </template>
              </div>
              <div class="flex-1 w-150px" v-if="child.fieldValueType === 3">
                <zhpt-select
                  v-model:value="child.fieldValue"
                  :options="getFieldOptions(child)"
                  placeholder="请选择"
                  allowClear
                  showSearch
                  @change="(val, data) => onInnerOptionChange(child, val, data)" />
              </div>
            </a-col>
            <a-col :span="1" class="text-center">
              <i class="icon-zhpt icon-zhpt-btn-clearn" @click="delItem(index, childIndex)" />
            </a-col>
          </a-row>
        </div>
        <span class="link-text mt-10px inline-block" @click="addGroup()"><i class="icon-zhpt icon-zhpt-btn-add text-14px mr-4px"></i>添加分组</span>
      </div>
      <a-form :colon="false" layout="vertical" :model="formConf" class="config-form !m-10px" v-if="formConf.conditionType === 1">
        <a-form-item label="转向节点">
          <zhpt-select v-model:value="formConf.swerveNode" placeholder="请选择" :options="beforeNodeOptions" showSearch @change="onSwerveNodeChange" />
        </a-form-item>
      </a-form>
    </ScrollContainer>
    <FormulaModal @register="registerFormulaModal" @confirm="updateFormula" />
  </section>
</template>
<script lang="ts" setup>
  import { ref, reactive } from 'vue';
  import { ScrollContainer } from '/@/components/Container';
  import { useModal } from '/@/components/Modal';
  import { useBaseStore } from '/@/store/modules/base';
  import FormulaModal from './FormulaModal.vue';
  import { formatToDateTime } from '/@/utils/dateUtil';
  import { cloneDeep } from 'lodash-es';

  const props = defineProps([
    'value' /* 当前节点数据 */,
    'processData' /* 整个节点数据 */,
    'formInfo',
    'formConf',
    'formFieldList',
    'printTplOptions',
    'flowType',
    'formFieldsOptions',
    'usedFormItems',
    'funcOptions',
    'funcRequiredOptions',
    'initFormOperates',
    'updateAllNodeFormOperates',
    'getFormFieldList',
    'beforeNodeOptions',
  ]);
  defineOptions({ name: 'conditionNode', inheritAttrs: false });
  defineExpose({ getContent });
  const [registerFormulaModal, { openModal: openFormulaModal }] = useModal();
  const baseStore = useBaseStore();
  // 缓存字段选项数据
  const fieldOptionsCache = reactive<Record<string, any[]>>({});
  const conditionTypeOptions = [
    { id: 1, fullName: '字段' },
    { id: 3, fullName: '公式' },
  ];
  const conditionTypeOptions1Base = [
    { id: 1, fullName: '字段' },
    { id: 2, fullName: '自定义' },
  ];
  // 动态获取条件类型选项，当字段有选项时增加"内部选项"
  function getConditionTypeOptions1(item) {
    const options = [...conditionTypeOptions1Base];
    if (item.field && hasFieldOptions(item)) {
      options.push({ id: 3, fullName: '内部选项' });
    }
    return options;
  }
  // 有选项的组件类型
  const dyOptionsList = ['radio', 'checkbox', 'select', 'cascader', 'treeSelect'];
  // 判断字段是否有选项（字典/静态选项）
  function hasFieldOptions(item) {
    if (!item.field) return false;
    const fieldData = props.usedFormItems.find(f => f.id === item.field);
    if (!fieldData) return false;
    // 检查字段类型是否支持选项
    const zhptKey = fieldData.__config__?.zhptKey;
    if (dyOptionsList.includes(zhptKey)) return true;
    // 也检查是否有静态选项
    const options = fieldData.options || fieldData.__slot__?.options || [];
    return options.length > 0;
  }
  const symbolOptions = [
    { id: '>=', fullName: '大于等于' },
    { id: '>', fullName: '大于' },
    { id: '==', fullName: '等于' },
    { id: '<=', fullName: '小于等于' },
    { id: '<', fullName: '小于' },
    { id: '<>', fullName: '不等于' },
    { id: 'like', fullName: '包含' },
    { id: 'notLike', fullName: '不包含' },
  ];
  const logicOptions = [
    { id: 'and', fullName: 'and' },
    { id: 'or', fullName: 'or' },
  ];
  const emptyChildItem = {
    fieldName: '',
    symbolName: '',
    fieldValue: undefined,
    fieldType: 1,
    fieldValueType: 2,
    fieldLabel: '',
    fieldValueZhptKey: '',
    logicName: '并且',
    field: '',
    symbol: '',
    logic: '&&',
    zhptKey: '',
    cellKey: +new Date(),
  };
  const emptyItem = { logic: 'and', groups: [emptyChildItem] };
  const activeIndex = ref(0);
  const activeChildIndex = ref(0);

  function addItem(index) {
    props.formConf.conditions[index].groups.push(cloneDeep(emptyChildItem));
  }
  function delItem(index, childIndex) {
    props.formConf.conditions[index].groups.splice(childIndex, 1);
  }
  function addGroup() {
    props.formConf.conditions.push(cloneDeep(emptyItem));
  }
  function delGroup(index) {
    props.formConf.conditions.splice(index, 1);
  }
  function editFormula(item, index, childIndex) {
    activeIndex.value = index;
    activeChildIndex.value = childIndex;
    openFormulaModal(true, { value: item.field, fieldsOptions: props.formFieldsOptions });
  }
  function updateFormula(formula) {
    props.formConf.conditions[activeIndex.value].groups[activeChildIndex.value].field = formula;
    props.formConf.conditions[activeIndex.value].groups[activeChildIndex.value].fieldName = formula;
  }
  function onFieldTypeChange(item) {
    item.field = '';
    handleNull(item);
  }
  function onFieldChange(item, val, data, index, childIndex) {
    if (!val) return handleNull(item);
    item.fieldName = data.__config__.label;
    item.zhptKey = data.__config__.zhptKey;
    const newItem = cloneDeep(emptyChildItem);
    for (let key of Object.keys(newItem)) {
      newItem[key] = item[key];
    }
    item = { ...newItem, ...data };
    // 预加载字典选项
    const config = data.__config__;
    if (config?.dataType === 'dictionary' && config?.dictionaryType) {
      baseStore.getDicDataSelector(config.dictionaryType).then(res => {
        fieldOptionsCache[val] = (res || []).map(opt => ({
          id: opt.id ?? opt.value,
          fullName: opt.fullName ?? opt.label ?? opt.id,
        }));
      });
    }
    // 如果之前选择了"内部选项"但新字段没有选项，重置为"自定义"
    if (item.fieldValueType === 3) {
      const zhptKey = config?.zhptKey;
      const hasOptions = dyOptionsList.includes(zhptKey) || (data.options || data.__slot__?.options || []).length > 0;
      if (!hasOptions) {
        item.fieldValueType = 2;
      }
    }
    if (item.fieldValueType == 2 || item.fieldValueType == 3) {
      item.fieldValue = undefined;
      item.fieldLabel = '';
      item.fieldValueZhptKey = '';
    }
    props.formConf.conditions[index].groups[childIndex] = item;
  }
  function handleNull(item) {
    item.fieldName = '';
    item.zhptKey = '';
    if (item.fieldValueType == 2) {
      item.fieldValue = undefined;
      item.fieldLabel = '';
      item.fieldValueZhptKey = '';
    }
  }
  function onSymbolChange(item, val, data) {
    item.symbolName = val ? data.fullName : '';
  }
  function onFieldValueChange(item, val, data) {
    item.fieldLabel = val ? data.fullName : '';
    item.fieldValueZhptKey = val ? data.__config__.zhptKey : '';
  }
  function onFieldValueTypeChange(item) {
    item.fieldValue = undefined;
    item.fieldLabel = '';
    item.fieldValueZhptKey = '';
  }
  function onLogicChange(item, val, data) {
    item.logicName = val ? data.fullName : '';
  }
  function onConditionDateChange(val, item) {
    if (!val) return (item.fieldLabel = '');
    const format = item.format || 'YYYY-MM-DD HH:mm:ss';
    item.fieldLabel = formatToDateTime(val, format);
  }
  function onConditionListChange(item, val, data) {
    if (!val) return (item.fieldLabel = '');
    const labelList = data.map(o => o.fullName);
    item.fieldLabel = labelList.join('/');
  }
  function onConditionObjChange(item, val, data) {
    if (!val) return (item.fieldLabel = '');
    item.fieldLabel = data.fullName || '';
  }
  // 获取字段的内部选项（字典/静态选项）
  function getFieldOptions(item) {
    if (!item.field) return [];
    // 从 usedFormItems 中找到对应字段
    const fieldData = props.usedFormItems.find(f => f.id === item.field);
    if (!fieldData) return [];
    const config = fieldData.__config__;

    // 如果有缓存，直接返回
    if (fieldOptionsCache[item.field]?.length) {
      return fieldOptionsCache[item.field];
    }
    // 如果是字典类型，从 baseStore 获取
    if (config?.dataType === 'dictionary' && config?.dictionaryType) {
      baseStore.getDicDataSelector(config.dictionaryType).then(res => {
        fieldOptionsCache[item.field] = (res || []).map(opt => ({
          id: opt.id ?? opt.value,
          fullName: opt.fullName ?? opt.label ?? opt.id,
        }));
      });
      return fieldOptionsCache[item.field] || [];
    }
    // 静态选项：检查多个可能的位置
    let options =
      fieldData.options ||
      fieldData.__slot__?.options ||
      config?.options ||
      item.options ||
      [];
    // 如果选项为空，尝试从 item 本身获取（可能在 onFieldChange 时已经合并了数据）
    if (!options.length && item.__slot__?.options) {
      options = item.__slot__.options;
    }
    const result = options.map(opt => ({
      id: opt.id ?? opt.value ?? opt.fullName,
      fullName: opt.fullName ?? opt.label ?? opt.id,
    }));
    if (result.length) {
      fieldOptionsCache[item.field] = result;
    }
    return result;
  }
  // 内部选项变更处理
  function onInnerOptionChange(item, val, data) {
    if (!val) return (item.fieldLabel = '');
    item.fieldLabel = data?.fullName || '';
  }
  function onSwerveNodeChange(val, data) {
    if (!val) return (props.formConf.swerveLabel = '');
    props.formConf.swerveLabel = data.fullName || '';
  }
  function getContent() {
    let content = '';
    for (let i = 0; i < props.formConf.conditions.length; i++) {
      const e = props.formConf.conditions[i];
      content += props.formConf.conditions.length == 1 ? '' : (i == 0 ? '' : ` ${props.formConf.matchLogic} `) + '( ';
      for (let j = 0; j < e.groups.length; j++) {
        const groups = e.groups[j];
        const logic = j == 0 ? '' : ` ${e.logic} `;
        const text = `[ ${groups.fieldName} ${groups.symbolName}
        ${groups.fieldLabel ? groups.fieldLabel : groups.fieldValue || groups.fieldValue === 0 ? groups.fieldValue : ''} ]`;
        content += logic + text;
      }
      content += props.formConf.conditions.length == 1 ? '' : ' )';
    }
    if (props.formConf.conditionType == 1) content += ' 转向' + props.formConf.swerveLabel;
    return content;
  }
</script>
