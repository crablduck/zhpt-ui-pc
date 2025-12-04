<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="批量添加" :width="1200" :minHeight="400" @ok="handleSubmit" @cancel="handleCancel">
    <div class="batch-add-container">
      <div class="batch-add-toolbar">
        <a-space>
          <a-button type="primary" @click="handleAddRow" preIcon="icon-zhpt icon-zhpt-btn-add">添加</a-button>
          <a-button @click="handleRemoveSelected" :disabled="!selectedRowKeys.length">删除选中</a-button>
        </a-space>
      </div>

      <a-table
        :data-source="dataSource"
        :columns="columns"
        :row-selection="rowSelection"
        :row-key="record => record._id"
        :pagination="false"
        :scroll="{ x: 'max-content', y: 400 }"
        size="small"
        bordered>
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.editable">
            <!-- 根据字段类型渲染不同的编辑组件 -->
            <component
              :is="getEditComponent(column)"
              v-model:value="record[column.dataIndex]"
              v-bind="getComponentProps(column)"
              v-on="buildListeners(column, record, index)"
              @update:value="handleValueUpdate(record, column.dataIndex, $event)"
              @change="(...args) => handleCellChange(record, column.dataIndex, args[0], args[1])" />
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" danger @click="handleRemoveRow(index)">删除</a-button>
          </template>
        </template>
      </a-table>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, unref, nextTick } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { cloneDeep, upperFirst } from 'lodash-es';
  import { getScriptFunc, onlineUtils, getParamList } from '/@/utils/zhpt';
  import { getDataInterfaceRes } from '/@/api/systemData/dataInterface';
  import { dyOptionsList } from '/@/components/FormGenerator/src/helper/config';

  interface Column {
    title: string;
    dataIndex?: string;
    key: string;
    width?: number;
    editable?: boolean;
    zhptKey?: string;
    required?: boolean;
    align?: string;
    fixed?: string;
    customRender?: any;
    on?: Record<string, string>;
    __config__?: any;
    [key: string]: any;
  }

  const emit = defineEmits(['register', 'success']);
  const { createMessage } = useMessage();

  const [registerModal, { closeModal }] = useModalInner(init);

  const dataSource = ref<any[]>([]);
  const columns = ref<Column[]>([]);
  const selectedRowKeys = ref<string[]>([]);
  const formConf = ref<any>(null);
  const emptyRow = ref<any>({});
  const relations = ref<any>({});

  const rowSelection = computed(() => ({
    selectedRowKeys: unref(selectedRowKeys),
    onChange: (keys: (string | number)[]) => {
      selectedRowKeys.value = keys as string[];
    },
    onSelect: (record: any, selected: boolean, selectedRows: any[]) => {
      console.log('onSelect:', record, selected, selectedRows);
    },
    onSelectAll: (selected: boolean, selectedRows: any[], changeRows: any[]) => {
      console.log('onSelectAll:', selected, selectedRows, changeRows);
    },
  }));

  function init(data: any) {
    dataSource.value = [];
    selectedRowKeys.value = [];
    formConf.value = data.formConf;
    relations.value = {};

    // 根据表单配置生成表格列
    generateColumns(data.formConf);

    // 构建关联关系
    buildRelations(data.formConf.fields, relations.value);

    // 生成空行模板
    generateEmptyRow();

    // 默认添加一行
    handleAddRow();

    // 执行 onLoad 脚本（与单条表单保持一致，初始化默认值等）
    nextTick(() => {
      executeOnLoad();
    });
  }

  function generateColumns(formConf: any) {
    const cols: Column[] = [];

    // 序号列
    cols.push({
      title: '序号',
      key: 'index',
      width: 60,
      align: 'center',
      customRender: ({ index }) => index + 1,
    });

    // 从表单配置中提取可编辑字段
    const extractFields = (fields: any[]) => {
      fields.forEach(field => {
        const config = field.__config__;
        if (!config || !field.__vModel__) return;

        // 排除不需要的字段类型
        const excludeTypes = [
          'divider',
          'text',
          'button',
          'alert',
          'groupTitle',
          'table',
          'relationFormAttr',
          'popupAttr',
          'uploadFile',
          'uploadImg',
          'editor',
          'link',
          'sign',
          'signature',
        ];
        if (excludeTypes.includes(config.zhptKey)) return;

        // 检查字段是否应该显示（遵循表单显示逻辑）
        if (config.noShow) return;

        // 检查字段可见性配置
        const visibility = !config.visibility || (Array.isArray(config.visibility) && config.visibility.includes('pc'));
        if (!visibility) return;

        // 获取字段标题，支持必填标识
        let title = config.label || field.__vModel__;
        if (config.required) {
          title = `${title} *`;
        }

        // 添加可编辑列
        cols.push({
          title,
          dataIndex: field.__vModel__,
          key: field.__vModel__,
          width: getColumnWidth(config.zhptKey),
          editable: !config.disabled,
          zhptKey: config.zhptKey,
          required: config.required,
          disabled: config.disabled,
          placeholder: config.placeholder || '请输入',
          // 复制字段的所有配置，确保包含关联配置
          ...field,
          // 确保 __config__ 被正确复制
          __config__: {
            ...config,
            renderKey: +new Date() + field.__vModel__,
          },
        });

        // 递归处理子字段（排除子表和容器组件）
        if (config.children && !['table', 'tab', 'collapse', 'steps', 'tableGrid'].includes(config.zhptKey)) {
          extractFields(config.children);
        }
      });
    };

    if (formConf.fields) {
      extractFields(formConf.fields);
    }

    // 操作列
    cols.push({
      title: '操作',
      key: 'action',
      width: 80,
      fixed: 'right',
      align: 'center',
    });

    columns.value = cols;
  }

  // 根据字段类型获取合适的列宽
  function getColumnWidth(zhptKey: string): number {
    const widthMap: Record<string, number> = {
      input: 150,
      textarea: 200,
      inputNumber: 120,
      select: 150,
      radio: 120,
      checkbox: 150,
      datePicker: 150,
      timePicker: 120,
      switch: 80,
      rate: 120,
      slider: 150,
      cascader: 180,
      treeSelect: 180,
      userSelect: 150,
      depSelect: 150,
      organizeSelect: 150,
      posSelect: 150,
      roleSelect: 150,
      areaSelect: 180,
      colorPicker: 100,
    };
    return widthMap[zhptKey] || 150;
  }

  function generateEmptyRow() {
    const row: any = { _id: null };
    columns.value.forEach(col => {
      if (col.editable && col.dataIndex) {
        // 设置默认值（遵循表单逻辑）
        const config = col.__config__;
        let defaultValue = config?.defaultValue;

        // 根据字段类型设置适当的默认值
        if (defaultValue === undefined) {
          const zhptKey = col.zhptKey || '';
          if (['select', 'radio', 'checkbox', 'cascader', 'treeSelect'].includes(zhptKey) && col.multiple) {
            defaultValue = [];
          } else if (zhptKey === 'switch') {
            defaultValue = false;
          } else if (zhptKey === 'rate') {
            defaultValue = 0;
          } else if (zhptKey === 'slider') {
            defaultValue = col.min || 0;
          } else {
            defaultValue = undefined;
          }
        }

        row[col.dataIndex] = defaultValue;
      }
    });
    emptyRow.value = row;
  }

  function handleAddRow() {
    const newRow = {
      ...cloneDeep(emptyRow.value),
      _id: Date.now() + Math.random(),
    };
    dataSource.value.push(newRow);

    // 新增一行后重新执行 onLoad，确保为新行应用与表单相同的 onLoad 逻辑
    nextTick(() => {
      executeOnLoad();
    });
  }

  function handleRemoveRow(index: number) {
    dataSource.value.splice(index, 1);
  }

  function handleRemoveSelected() {
    dataSource.value = dataSource.value.filter(item => !selectedRowKeys.value.includes(item._id));
    selectedRowKeys.value = [];
  }

  function handleValueUpdate(record: any, dataIndex: string, value: any) {
    record[dataIndex] = value;

    // 处理 transferList（用户选择后自动填充其他字段）
    const column = columns.value.find(col => col.dataIndex === dataIndex);
    if (column && column.__config__) {
      const config = column.__config__;
      if (['userSelect', 'popupSelect', 'relationForm'].includes(config.zhptKey)) {
        setTransferFormData(value, config, record);
      }
    }

    // 触发关联字段更新（如果有的话）
    nextTick(() => {
      handleRelation(dataIndex, record);
    });
  }

  function handleCellChange(record: any, dataIndex: string, value: any, option?: any) {
    // 手动触发组件的 change 事件脚本
    const column = columns.value.find(col => col.dataIndex === dataIndex);
    if (column && column.on && column.on.change) {
      const func: any = getScriptFunc(column.on.change);
      if (func) {
        // 对于用户选择组件，使用 option 作为用户数据
        const userData = column.__config__?.zhptKey === 'userSelect' ? option : value;
        const params = {
          data: userData,
          rowIndex: 0,
          formData: record,
          setFormData: (field: string, val: any) => {
            // 检查值是否相同，避免重复触发
            if (record[field] === val) return;
            record[field] = val;
            nextTick(() => {
              handleRelation(field, record);
            });
          },
          setShowOrHide: (_field: string, _show: boolean) => {
            console.warn('批量添加模式不支持动态显示/隐藏');
          },
          setRequired: (_field: string, _required: boolean) => {
            console.warn('批量添加模式不支持动态设置必填');
          },
          setDisabled: (_field: string, _disabled: boolean) => {
            console.warn('批量添加模式不支持动态设置禁用');
          },
          onlineUtils,
        };

        try {
          func(params);
        } catch (error) {
          console.error(`[BatchAddModal] ${dataIndex} 字段 change 脚本执行错误:`, error);
        }
      }
    }
  }

  // 构建组件事件监听器
  function buildListeners(column: Column, record: any, rowIndex: number) {
    const listeners: any = {};

    if (column.on) {
      // 响应组件事件
      Object.keys(column.on).forEach(key => {
        const str = column.on![key];
        const func: any = getScriptFunc(str);
        if (!func) return;

        listeners['on' + upperFirst(key)] = (...args) => {
          const data = args.length > 1 ? args[1] : args[0];
          const params = {
            data,
            rowIndex,
            formData: record,
            setFormData: (field: string, val: any) => {
              // 检查值是否相同，避免重复触发
              if (record[field] === val) return;
              record[field] = val;
              // 字段值变化后触发关联更新
              nextTick(() => {
                handleRelation(field, record);
              });
            },
            setShowOrHide: (_field: string, _show: boolean) => {
              // 在批量添加中不支持动态显示隐藏
              console.warn('批量添加模式不支持动态显示隐藏字段');
            },
            setRequired: (_field: string, _required: boolean) => {
              // 在批量添加中不支持动态设置必填
              console.warn('批量添加模式不支持动态设置必填');
            },
            setDisabled: (_field: string, _disabled: boolean) => {
              // 在批量添加中不支持动态设置禁用
              console.warn('批量添加模式不支持动态设置禁用');
            },
            onlineUtils,
          };

          try {
            if (key === 'change') {
              // change 事件特殊处理
              const config = column.__config__;
              // 处理 transferList（只针对 popupSelect 和 relationForm）
              if (['popupSelect', 'relationForm'].includes(config.zhptKey)) {
                setTransferFormData(data, config, record);
              }
              func(params);
              handleRelation(column.dataIndex || '', record);
            } else {
              func(params);
            }
          } catch (error) {
            console.error('组件脚本执行错误:', error);
          }
        };
      });
    }

    return listeners;
  }

  // 构建关联关系（完整复制 Parser.vue 中的逻辑）
  function buildRelations(componentList: any[], relations: any) {
    componentList.forEach(cur => {
      const config = cur.__config__;

      // 处理动态数据源的关联
      if (dyOptionsList.indexOf(config.zhptKey) > -1) {
        if (config.dataType === 'dynamic') {
          if (config.templateJson && config.templateJson.length) {
            for (let i = 0; i < config.templateJson.length; i++) {
              const e = config.templateJson[i];
              if (e.relationField && e.sourceType == 1) {
                let item = {
                  ...cur,
                  realVModel: cur.__config__.isSubTable ? cur.__config__.parentVModel + '-' + cur.__vModel__ : cur.__vModel__,
                  opType: 'setOptions',
                };
                if (relations.hasOwnProperty(e.relationField)) {
                  let boo = relations[e.relationField].some(o => o.realVModel === item.realVModel);
                  if (!boo) {
                    relations[e.relationField].push(item);
                  }
                } else {
                  relations[e.relationField] = [item];
                }
              }
            }
          }
        }
      }

      // 处理 userSelect 的关联
      if (config.zhptKey === 'userSelect' && ['dep', 'pos', 'role', 'group'].includes(cur.selectType)) {
        if (cur.relationField) {
          let item = {
            ...cur,
            realVModel: cur.__config__.isSubTable ? cur.__config__.parentVModel + '-' + cur.__vModel__ : cur.__vModel__,
            opType: 'setUserOptions',
          };
          if (relations.hasOwnProperty(cur.relationField)) {
            let boo = relations[cur.relationField].some(o => o.realVModel === item.realVModel);
            if (!boo) relations[cur.relationField].push(item);
          } else {
            relations[cur.relationField] = [item];
          }
        }
      }

      // 处理 popupSelect 的关联
      if (config.zhptKey === 'popupSelect') {
        if (cur.templateJson && cur.templateJson.length) {
          for (let i = 0; i < cur.templateJson.length; i++) {
            const e = cur.templateJson[i];
            if (e.relationField && e.sourceType == 1) {
              let item = {
                ...cur,
                realVModel: cur.__config__.isSubTable ? cur.__config__.parentVModel + '-' + cur.__vModel__ : cur.__vModel__,
                opType: 'setOptions',
              };
              if (relations.hasOwnProperty(e.relationField)) {
                let boo = relations[e.relationField].some(o => o.realVModel === item.realVModel);
                if (!boo) {
                  relations[e.relationField].push(item);
                }
              } else {
                relations[e.relationField] = [item];
              }
            }
          }
        }
      }

      // 处理 datePicker 的关联（开始/结束时间限制）
      if (config.zhptKey === 'datePicker') {
        // 处理开始时间关联
        if (config.startTimeRule && config.startTimeType == 2 && config.startRelationField) {
          const item = {
            ...cur,
            realVModel: cur.__config__.isSubTable ? cur.__config__.parentVModel + '-' + cur.__vModel__ : cur.__vModel__,
            opType: 'setStartTime',
          };
          if (relations.hasOwnProperty(config.startRelationField)) {
            let boo = relations[config.startRelationField].some(o => o.realVModel === item.realVModel);
            if (!boo) relations[config.startRelationField].push(item);
          } else {
            relations[config.startRelationField] = [item];
          }
        }
        // 处理结束时间关联
        if (config.endTimeRule && config.endTimeType == 2 && config.endRelationField) {
          const item = {
            ...cur,
            realVModel: cur.__config__.isSubTable ? cur.__config__.parentVModel + '-' + cur.__vModel__ : cur.__vModel__,
            opType: 'setEndTime',
          };
          if (relations.hasOwnProperty(config.endRelationField)) {
            let boo = relations[config.endRelationField].some(o => o.realVModel === item.realVModel);
            if (!boo) relations[config.endRelationField].push(item);
          } else {
            relations[config.endRelationField] = [item];
          }
        }
      }

      // 递归处理子组件
      if (config.children && config.zhptKey !== 'table') {
        buildRelations(config.children, relations);
      }
    });
  }

  // 处理关联字段逻辑（从 Parser.vue 中复制的逻辑）
  function handleRelation(field: string, record: any) {
    if (!field) return;
    const currRelations = relations.value;

    for (let key in currRelations) {
      if (key === field) {
        for (let i = 0; i < currRelations[key].length; i++) {
          const e = currRelations[key][i];
          let vModel = e.realVModel || e.__vModel__;
          const config = e.__config__;
          const zhptKey = config.zhptKey;
          let defaultValue: any = null;
          if (
            ['checkbox', 'cascader', 'organizeSelect'].includes(zhptKey) ||
            (['select', 'treeSelect', 'popupSelect', 'popupTableSelect', 'userSelect'].includes(zhptKey) && e.multiple)
          ) {
            defaultValue = [];
          }

          // 设置默认值
          record[vModel] = defaultValue;

          if (e.opType === 'setOptions') {
            const query = { paramList: getParamList(config.templateJson, record) };
            getDataInterfaceRes(config.propsUrl, query)
              .then(res => {
                setFieldOptions(vModel, res.data, record);
              })
              .catch(() => {
                setFieldOptions(vModel, [], record);
              });
          }

          if (e.opType === 'setUserOptions') {
            const value = record[e.relationField] || [];
            setUserOptions(vModel, Array.isArray(value) ? value : [value], record);
          }

          if (e.opType === 'setStartTime') {
            const value = record[config.startRelationField] || null;
            setDateTimeLimit(vModel, 'startTime', value, record);
          }

          if (e.opType === 'setEndTime') {
            const value = record[config.endRelationField] || null;
            setDateTimeLimit(vModel, 'endTime', value, record);
          }
        }
      }
    }
  }

  // 设置字段选项
  function setFieldOptions(fieldName: string, options: any[], _record?: any) {
    const column = columns.value.find(col => col.dataIndex === fieldName);
    if (column) {
      column.options = options;
      // 触发重新渲染
      column.__config__.renderKey = +new Date() + fieldName;
    }
  }

  // 设置用户选择组件的选项
  function setUserOptions(fieldName: string, ableIds: any[], _record?: any) {
    const column = columns.value.find(col => col.dataIndex === fieldName);
    if (column) {
      column.ableRelationIds = ableIds;
      // 触发重新渲染
      column.__config__.renderKey = +new Date() + fieldName;
    }
  }

  // 处理字段转移（从 Parser.vue 中复制）
  function setTransferFormData(data: any, config: any, record: any) {
    if (!config?.transferList?.length) return;

    for (let index = 0; index < config.transferList.length; index++) {
      const element = config.transferList[index];
      const targetValue = data[element.targetField];
      if (targetValue !== undefined && record[element.sourceValue] !== targetValue) {
        record[element.sourceValue] = targetValue;
        // 触发关联更新
        nextTick(() => {
          handleRelation(element.sourceValue, record);
        });
      }
    }
  }

  // 设置日期时间限制
  function setDateTimeLimit(fieldName: string, limitType: 'startTime' | 'endTime', value: any, _record?: any) {
    const column = columns.value.find(col => col.dataIndex === fieldName);
    if (column) {
      column[limitType] = value;
      // 触发重新渲染
      column.__config__.renderKey = +new Date() + fieldName;
    }
  }

  function getEditComponent(column: Column) {
    const zhptKey = column.zhptKey || '';
    const componentMap: Record<string, string> = {
      input: 'a-input',
      textarea: 'a-textarea',
      inputNumber: 'zhpt-input-number',
      select: 'zhpt-select',
      radio: 'zhpt-radio',
      checkbox: 'zhpt-checkbox',
      datePicker: 'zhpt-date-picker',
      timePicker: 'zhpt-time-picker',
      switch: 'zhpt-switch',
      rate: 'zhpt-rate',
      slider: 'zhpt-slider',
      cascader: 'zhpt-cascader',
      treeSelect: 'zhpt-tree-select',
      userSelect: 'zhpt-user-select',
      depSelect: 'zhpt-dep-select',
      organizeSelect: 'zhpt-organize-select',
      posSelect: 'zhpt-pos-select',
      roleSelect: 'zhpt-role-select',
    };
    return componentMap[zhptKey] || 'a-input';
  }

  function getComponentProps(column: Column) {
    const config = column.__config__ || {};
    const zhptKey = column.zhptKey || '';

    const props: any = {
      placeholder: column.placeholder || config.placeholder || '请输入',
      allowClear: true,
      size: 'small',
      disabled: column.disabled || config.disabled,
    };

    // 选择类组件
    if (['select', 'radio', 'checkbox', 'cascader', 'treeSelect'].includes(zhptKey)) {
      props.options = column.options || [];
      props.fieldNames = column.props || { value: 'id', label: 'fullName' };
      props.multiple = column.multiple;
      if (zhptKey === 'select') {
        props.showSearch = true;
      }
    }

    // 数字输入框
    if (zhptKey === 'inputNumber') {
      props.precision = column.precision;
      props.min = column.min;
      props.max = column.max;
      props.step = column.step;
      props.thousands = column.thousands;
    }

    // 日期选择器
    if (zhptKey === 'datePicker') {
      props.format = column.format || 'YYYY-MM-DD';
      props.valueFormat = 'YYYY-MM-DD';
      props.showTime = column.type === 'datetime';
      if (props.showTime) {
        props.format = column.format || 'YYYY-MM-DD HH:mm:ss';
        props.valueFormat = 'YYYY-MM-DD HH:mm:ss';
      }
    }

    // 时间选择器
    if (zhptKey === 'timePicker') {
      props.format = column.format || 'HH:mm:ss';
    }

    // 文本域
    if (zhptKey === 'textarea') {
      props.rows = column.rows || 3;
      props.maxlength = column.maxlength;
      props.showCount = column.showWordLimit;
    }

    // 输入框
    if (zhptKey === 'input') {
      props.maxlength = column.maxlength;
      props.showCount = column.showWordLimit;
    }

    // 评分组件
    if (zhptKey === 'rate') {
      props.count = column.count || 5;
      props.allowHalf = column.allowHalf;
    }

    // 滑块组件
    if (zhptKey === 'slider') {
      props.min = column.min || 0;
      props.max = column.max || 100;
      props.step = column.step || 1;
    }

    // 用户选择类组件
    if (['userSelect', 'depSelect', 'organizeSelect', 'posSelect', 'roleSelect', 'groupSelect'].includes(zhptKey)) {
      props.multiple = column.multiple;
      props.selectType = column.selectType;
      props.ableIds = column.ableIds;
    }

    // 地区选择
    if (zhptKey === 'areaSelect') {
      props.level = column.level;
      props.multiple = column.multiple;
    }

    return props;
  }

  function validate() {
    if (!dataSource.value.length) {
      createMessage.warning('请至少添加一条数据');
      return false;
    }

    // 验证必填字段
    for (let i = 0; i < dataSource.value.length; i++) {
      const row = dataSource.value[i];
      for (let j = 0; j < columns.value.length; j++) {
        const col = columns.value[j];
        if (col.required && col.editable && col.dataIndex) {
          const value = row[col.dataIndex];
          if (value === undefined || value === null || value === '') {
            createMessage.warning(`第 ${i + 1} 行的 ${col.title} 不能为空`);
            return false;
          }
        }
      }
    }

    return true;
  }

  async function handleSubmit() {
    if (!validate()) return;

    try {
      // 执行 beforeSubmit 脚本
      const canSubmit = await executeBeforeSubmit();
      if (canSubmit === false) {
        return; // beforeSubmit 返回 false 或 reject，阻止提交
      }

      // 单条表单提交时，Parser 会在 state.formData 上补充 id、flowId 等隐藏字段，
      // 然后提交给上层组件。这里用 formConf.formData 作为「基础表单数据」，
      // 再与每一行的可见字段合并，尽量贴近单条表单的 formData 结构。
      const baseFormData: any = formConf.value?.formData || {};

      // 清理数据，移除 _id 等临时字段，并补齐 id / flowId
      const submitData = dataSource.value.map(row => {
        // 先拷贝一份基础表单数据，再用当前行覆盖，避免丢失隐藏字段
        const cleanRow: any = { ...baseFormData, ...row };
        delete cleanRow._id;

        // 保证每行数据都包含 id 和 flowId 字段
        if (cleanRow.id === undefined || cleanRow.id === null) {
          cleanRow.id = baseFormData.id ?? '';
        }
        if (cleanRow.flowId === undefined || cleanRow.flowId === null) {
          cleanRow.flowId = baseFormData.flowId ?? '';
        }
        // 这里补上批量缺的字段
        // 比如当前这张表固定 F_TYPE=5，其他审计字段给空字符串
        if (cleanRow.F_TYPE === undefined || cleanRow.F_TYPE === null) {
          cleanRow.F_TYPE = '5';
        }
        if (cleanRow.F_CREATOR_USER_ID === undefined) {
          cleanRow.F_CREATOR_USER_ID = '';
        }
        if (cleanRow.F_CREATOR_TIME === undefined) {
          cleanRow.F_CREATOR_TIME = '';
        }
        if (cleanRow.F_LAST_MODIFY_USER_ID === undefined) {
          cleanRow.F_LAST_MODIFY_USER_ID = '';
        }
        if (cleanRow.F_LAST_MODIFY_TIME === undefined) {
          cleanRow.F_LAST_MODIFY_TIME = '';
        }
        return cleanRow;
      });

      // 将 afterSubmit 作为回调传递给父组件，由父组件在实际保存成功后调用
      emit('success', submitData, executeAfterSubmit);

      closeModal();
    } catch (error) {
      console.error('[BatchAddModal] 提交失败:', error);
    }
  }

  function handleCancel() {
    closeModal();
  }

  // 执行 onLoad 脚本
  function executeOnLoad() {
    if (!formConf.value?.funcs?.onLoad) return;

    const onLoadFunc: any = getScriptFunc(formConf.value.funcs.onLoad);
    if (!onLoadFunc) return;

    try {
      // 为每一行数据执行 onLoad
      dataSource.value.forEach((record, rowIndex) => {
        const params = {
          data: null,
          rowIndex,
          formData: record,
          setFormData: (field: string, val: any) => {
            if (record[field] === val) return;
            record[field] = val;
            nextTick(() => {
              handleRelation(field, record);
            });
          },
          setShowOrHide: (_field: string, _show: boolean) => {
            console.warn('批量添加模式不支持动态显示/隐藏');
          },
          setRequired: (_field: string, _required: boolean) => {
            console.warn('批量添加模式不支持动态设置必填');
          },
          setDisabled: (_field: string, _disabled: boolean) => {
            console.warn('批量添加模式不支持动态设置禁用');
          },
          onlineUtils,
        };
        onLoadFunc(params);
      });
    } catch (error) {
      console.error('[BatchAddModal] onLoad 脚本执行错误:', error);
    }
  }

  // 执行 beforeSubmit 脚本
  async function executeBeforeSubmit(): Promise<boolean> {
    if (!formConf.value?.funcs?.beforeSubmit) return true;

    const beforeSubmitFunc: any = getScriptFunc(formConf.value.funcs.beforeSubmit);
    if (!beforeSubmitFunc) return true;

    try {
      // 为所有行数据执行 beforeSubmit
      for (let rowIndex = 0; rowIndex < dataSource.value.length; rowIndex++) {
        const record = dataSource.value[rowIndex];
        const params = {
          data: null,
          rowIndex,
          formData: record,
          setFormData: (field: string, val: any) => {
            if (record[field] === val) return;
            record[field] = val;
          },
          setShowOrHide: (_field: string, _show: boolean) => {
            console.warn('批量添加模式不支持动态显示/隐藏');
          },
          setRequired: (_field: string, _required: boolean) => {
            console.warn('批量添加模式不支持动态设置必填');
          },
          setDisabled: (_field: string, _disabled: boolean) => {
            console.warn('批量添加模式不支持动态设置禁用');
          },
          onlineUtils,
        };

        const result = await beforeSubmitFunc(params);
        // 如果返回 false 或 Promise.reject，阻止提交
        if (result === false) {
          return false;
        }
      }
      return true;
    } catch (error) {
      console.error('[BatchAddModal] beforeSubmit 脚本执行错误:', error);
      return false;
    }
  }

  // 执行 afterSubmit 脚本
  function executeAfterSubmit(zhptData?: any) {
    if (!formConf.value?.funcs?.afterSubmit) return;

    const afterSubmitFunc: any = getScriptFunc(formConf.value.funcs.afterSubmit);
    if (!afterSubmitFunc) return;

    try {
      // 为所有行数据执行 afterSubmit
      dataSource.value.forEach((record, rowIndex) => {
        const params = {
          data: null,
          rowIndex,
          formData: record,
          setFormData: (field: string, val: any) => {
            if (record[field] === val) return;
            record[field] = val;
          },
          setShowOrHide: (_field: string, _show: boolean) => {
            console.warn('批量添加模式不支持动态显示/隐藏');
          },
          setRequired: (_field: string, _required: boolean) => {
            console.warn('批量添加模式不支持动态设置必填');
          },
          setDisabled: (_field: string, _disabled: boolean) => {
            console.warn('批量添加模式不支持动性设置禁用');
          },
          onlineUtils,
          zhptData, // 添加接口响应数据
        };
        afterSubmitFunc(params);
      });
    } catch (error) {
      console.error('[BatchAddModal] afterSubmit 脚本执行错误:', error);
    }
  }
</script>

<style lang="less" scoped>
  .batch-add-container {
    .batch-add-toolbar {
      margin-bottom: 16px;
    }
  }
</style>
