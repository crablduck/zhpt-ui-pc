<template>
  <div :class="prefixCls">
    <!-- 标题 -->
    <ZhptGroupTitle
      :content="config?.__config__?.label"
      :helpMessage="config?.__config__?.tipLabel"
      v-if="config?.__config__?.showTitle && config?.__config__?.label"
      :bordered="false" />

    <!-- 设计器预览模式 - 简化版表格预览 -->
    <div v-if="!modelId" class="designer-preview">
      <!-- 顶部按钮组 -->
      <div class="preview-toolbar" v-if="!disabled && enableAdd">
        <a-space>
          <a-button type="primary" size="small">
            <template #icon><PlusOutlined /></template>
            添加
          </a-button>
          <a-button size="small">导入</a-button>
          <a-button size="small">导出</a-button>
        </a-space>
      </div>

      <!-- 简化表格预览 -->
      <div class="preview-table">
        <table class="simple-table">
          <thead>
            <tr>
              <th v-if="showPagination" style="width: 80px">序号</th>
              <th>字段1</th>
              <th>字段2</th>
              <th>字段3</th>
              <th v-if="showAction" style="width: 120px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colspan="100%" class="empty-cell">
                <a-empty description="暂无数据" :image-style="{ height: '60px' }" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分页预览 -->
      <div class="preview-pagination" v-if="showPagination">
        <a-pagination
          :current="1"
          :page-size="pageSize"
          :total="0"
          size="small"
          show-size-changer
          show-quick-jumper
          :show-total="total => `共 ${total} 条`"
          disabled />
      </div>
    </div>

    <!-- 实际数据显示区域 -->
    <div v-else>
      <!-- 顶部工具栏 -->
      <div class="toolbar-actions" v-if="!disabled && state.topButtons.length > 0">
        <a-space>
          <template v-for="btn in state.topButtons" :key="btn.value">
            <a-button v-if="isButtonVisible(btn)" :type="btn.value === 'add' ? 'primary' : 'default'" :preIcon="btn.icon" @click="handleTopButtonClick(btn)">
              {{ btn.label }}
            </a-button>
          </template>
        </a-space>
      </div>

      <!-- 数据表格 -->
      <a-table
        :data-source="state.list"
        :columns="state.columns"
        :loading="state.loading"
        :pagination="getPagination"
        @change="handleTableChange"
        size="small"
        :scroll="{ x: 'max-content' }">
        <template #headerCell="{ column }">
          <span class="required-sign" v-if="column.required">*</span>
          {{ column.title }}
          <BasicHelp v-if="column.title && column.tipLabel" :text="column.tipLabel" />
        </template>

        <template #bodyCell="{ column, record, index }">
          <!-- 序号列 -->
          <template v-if="column.key === 'index'">
            {{ (state.currentPage - 1) * state.pageSize + index + 1 }}
          </template>

          <!-- 操作列 -->
          <template v-else-if="column.key === 'action'">
            <a-space>
              <template v-for="btn in state.rowButtons" :key="btn.value">
                <a-button
                  v-if="isRowButtonVisible(btn, record, index)"
                  type="link"
                  :color="btn.value === 'remove' ? 'error' : undefined"
                  size="small"
                  @click="handleRowButtonClick(btn, record, index)">
                  {{ btn.label }}
                </a-button>
              </template>
            </a-space>
          </template>

          <!-- 数据列 -->
          <template v-else>
            <template v-if="['userSelect', 'createUser', 'modifyUser', 'usersSelect'].includes(column.zhptKey)">
              {{ getUserDisplayName(record[column.dataIndex]) }}
            </template>
            <template v-else>
              {{ record[column.dataIndex] }}
            </template>
          </template>
        </template>
      </a-table>
    </div>

    <!-- 编辑/新增弹窗 -->
    <BasicModal v-bind="getModalProps" @register="registerModal" @ok="handleModalOk" @cancel="handleModalCancel">
      <div class="reference-form-detail" v-if="state.formConf">
        <Parser ref="parserRef" :key="modalKey" :formConf="state.formConf" @submit="handleFormSubmit" />
      </div>
    </BasicModal>
  </div>
</template>

<script lang="ts" setup>
  import { computed, reactive, ref, watch, unref, defineAsyncComponent } from 'vue';
  import { useDesign } from '/@/hooks/web/useDesign';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useModal, BasicModal } from '/@/components/Modal';
  import { useGeneratorStore } from '/@/store/modules/generator';
  import { BasicHelp, BasicCaption } from '/@/components/Basic';
  import { referenceFormTableProps } from './props';
  import type { ReferenceFormTableState } from './types';
  import { getConfigData, getModelList, getModelInfo, createModel, updateModel, delModel } from '/@/api/onlineDev/visualDev';
  import { cloneDeep } from 'lodash-es';
  import { Modal } from 'ant-design-vue';
  import { PlusOutlined } from '@ant-design/icons-vue';

  // 使用 BasicCaption 作为 ZhptGroupTitle，避免循环依赖
  const ZhptGroupTitle = BasicCaption;

  // 延迟加载 Parser 组件，避免循环依赖
  const Parser = defineAsyncComponent(() => import('/@/components/FormGenerator/src/components/Parser.vue'));

  defineOptions({ name: 'ZhptReferenceFormTable', inheritAttrs: false });

  const props = defineProps(referenceFormTableProps);
  const emit = defineEmits(['update:value', 'change']);

  const { prefixCls } = useDesign('zhpt-reference-form-table');
  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal, setModalProps }] = useModal();
  const generatorStore = useGeneratorStore();

  const parserRef = ref<any>(null);
  const editFormData = ref<any>({});
  const editIndex = ref<number>(-1);
  const editMode = ref<'add' | 'edit' | 'view'>('add');
  const modalKey = ref<number>(0);

  const state = reactive<ReferenceFormTableState>({
    list: [],
    currentPage: 1,
    pageSize: props.pageSize || 20,
    total: 0,
    loading: false,
    formConf: null,
    columns: [],
    fields: [],
    topButtons: [],
    rowButtons: [],
    customButtons: [],
    printIds: [],
  });

  // 分页配置
  const getPagination = computed(() => {
    if (!props.showPagination) return false;
    return {
      current: state.currentPage,
      pageSize: state.pageSize,
      total: state.total,
      showSizeChanger: true,
      showQuickJumper: true,
      showTotal: (total: number) => `共 ${total} 条`,
    };
  });

  // 弹窗配置
  const getModalProps = computed(() => ({
    title: editMode.value === 'add' ? '新增' : editMode.value === 'edit' ? '编辑' : '查看',
    width: '80%',
    okText: editMode.value === 'view' ? '关闭' : '确定',
    cancelText: editMode.value === 'view' ? '' : '取消',
  }));

  // 加载引用表单配置
  async function loadFormConfig() {
    if (!props.modelId) {
      console.warn('ReferenceFormTable: modelId 为空');
      return;
    }

    try {
      state.loading = true;
      const res = await getConfigData(props.modelId);
      if (!res.data || !res.data.formData) {
        createMessage.error('获取表单配置失败');
        return;
      }

      const formConf = JSON.parse(res.data.formData);

      // 解析列表配置（PC端）
      let columnData = null;
      if (res.data.columnData) {
        try {
          columnData = JSON.parse(res.data.columnData);
        } catch (e) {
          console.warn('解析 columnData 失败:', e);
        }
      }

      // 确保 formConf 有 Parser 组件需要的默认属性
      if (!formConf.formData) {
        formConf.formData = {};
      }
      if (!formConf.gutter) {
        formConf.gutter = 15;
      }
      if (!formConf.labelWidth) {
        formConf.labelWidth = 100;
      }
      if (!formConf.labelPosition) {
        formConf.labelPosition = 'right';
      }
      if (!formConf.size) {
        formConf.size = 'default';
      }
      if (!formConf.disabled) {
        formConf.disabled = false;
      }
      if (!formConf.fields) {
        formConf.fields = [];
      }

      state.formConf = formConf;

      // 先解析按钮配置
      parseButtonConfig(columnData);

      // 再提取字段配置生成表头（操作列依赖按钮配置）
      generateColumns(formConf, columnData);

      // 加载数据
      await loadData();
    } catch (error) {
      console.error('加载表单配置失败:', error);
      createMessage.error('加载表单配置失败');
    } finally {
      state.loading = false;
    }
  }

  // 生成表头配置
  function generateColumns(formConf: any, columnData?: any) {
    const columns: any[] = [];
    const fields: any[] = [];

    // 序号列
    if (!props.showPagination) {
      // 如果没有分页，添加序号列
      columns.push({
        title: '序号',
        key: 'index',
        width: 60,
        align: 'center',
      });
    }

    // 创建字段映射表，方便通过 __vModel__ 查找
    const fieldMap = new Map<string, any>();
    const buildFieldMap = (componentList: any[]) => {
      componentList.forEach(item => {
        const config = item.__config__;
        if (item.__vModel__ && config) {
          fieldMap.set(item.__vModel__, item);
        }
        // 递归处理子字段
        if (config?.children && config.zhptKey !== 'table') {
          buildFieldMap(config.children);
        }
      });
    };

    if (formConf.fields && Array.isArray(formConf.fields)) {
      buildFieldMap(formConf.fields);
    }

    // 如果有 columnData.columnList 配置，使用配置的字段
    if (columnData?.columnList && Array.isArray(columnData.columnList)) {
      columnData.columnList.forEach(columnConfig => {
        const fieldKey = columnConfig.prop || columnConfig.__vModel__ || columnConfig.id;
        const fieldItem = fieldMap.get(fieldKey);

        if (fieldItem) {
          const config = fieldItem.__config__;
          columns.push({
            title: columnConfig.label || columnConfig.fullName || config.label,
            dataIndex: fieldKey,
            key: fieldKey,
            width: columnConfig.width || 150,
            align: columnConfig.align || config.tableAlign || 'left',
            required: config.required,
            tipLabel: config.tipLabel,
            fixed: columnConfig.fixed && columnConfig.fixed !== 'none' ? columnConfig.fixed : undefined,
            zhptKey: config.zhptKey, // 添加 zhptKey 用于判断字段类型
          });
          fields.push(fieldItem);
        }
      });
    } else {
      // 如果没有配置，使用默认逻辑：显示所有非隐藏字段
      const extractFields = (componentList: any[]) => {
        componentList.forEach(item => {
          const config = item.__config__;
          if (item.__vModel__ && config) {
            // 只显示在列表中的字段
            if (config.zhptKey !== 'table' && !config.noShow) {
              columns.push({
                title: config.label,
                dataIndex: item.__vModel__,
                key: item.__vModel__,
                width: 150,
                align: config.tableAlign || 'left',
                required: config.required,
                tipLabel: config.tipLabel,
                zhptKey: config.zhptKey, // 添加 zhptKey 用于判断字段类型
              });
              fields.push(item);
            }
          }
          // 递归处理子字段（不包括子表）
          if (config?.children && config.zhptKey !== 'table') {
            extractFields(config.children);
          }
        });
      };

      if (formConf.fields && Array.isArray(formConf.fields)) {
        extractFields(formConf.fields);
      }
    }

    // 操作列 - 根据按钮配置判断是否需要显示
    // 如果有行按钮配置或者配置了显示操作列，则添加操作列
    const hasRowButtons = state.rowButtons && state.rowButtons.length > 0;
    if (props.showAction && hasRowButtons) {
      columns.push({
        title: '操作',
        key: 'action',
        width: 120,
        align: 'center',
        fixed: 'right',
      });
    }

    state.columns = columns;
    state.fields = fields;
  }

  // 解析按钮配置
  function parseButtonConfig(columnData: any) {
    // 默认按钮配置
    const defaultTopButtons = [{ value: 'add', label: '新增', icon: 'icon-zhpt icon-zhpt-btn-add' }];
    const defaultRowButtons = [
      { value: 'detail', label: '查看' },
      { value: 'edit', label: '编辑' },
      { value: 'remove', label: '删除' },
    ];

    if (!columnData) {
      // 没有配置时使用默认按钮
      state.topButtons = defaultTopButtons;
      state.rowButtons = defaultRowButtons;
      state.customButtons = [];
      state.printIds = [];
      return;
    }

    // 顶部按钮列表 - 如果配置为空，使用默认
    state.topButtons = columnData.btnsList && columnData.btnsList.length > 0 ? columnData.btnsList : defaultTopButtons;

    // 行操作按钮列表 - 如果配置为空，使用默认
    state.rowButtons = columnData.columnBtnsList && columnData.columnBtnsList.length > 0 ? columnData.columnBtnsList : defaultRowButtons;

    // 自定义按钮列表
    state.customButtons = columnData.customBtnsList || [];

    // 打印模板ID
    state.printIds = columnData.printIds || [];
  }

  // 加载数据
  async function loadData() {
    if (!props.modelId || !state.formConf) return;

    try {
      state.loading = true;

      // 构建查询参数
      const queryParams: any = {
        currentPage: state.currentPage,
        pageSize: state.pageSize,
        inferformQuery: {}
      };

      // 如果配置了主子表关联，添加关联条件
      // masterId 应该是主表的 id 值，从 generatorStore 中获取
      // const dynamicModelExtra = generatorStore.dynamicModelExtra;
      // const masterId = dynamicModelExtra?.id || props.formData?.id || props.formData?.F_ID || '';
      // // 只有在有 masterId 时才传递，新增模式下不传递
      // if (masterId) {
      //   queryParams.masterId = masterId;
      // }
       // 如果配置了主子表关联，添加关联条件
      if (props.relationConfig?.parentField && props.relationConfig?.childField) {
        // 如果 parentField 是 F_ID，则取 formData.id
        let parentValue;
        if (props.relationConfig.parentField === 'F_ID') {
          parentValue = props.formData.id || props.formData.F_ID || '';
        } else {
          parentValue = props.formData[props.relationConfig.parentField];
        }
        
        const inferformQuery = {};
        inferformQuery[props.relationConfig.childField] = parentValue ? parentValue : '';
        queryParams.inferformQuery = JSON.stringify(inferformQuery);
      }
      const res = await getModelList({ modelId: props.modelId, ...queryParams });
      if (res.data) {
        // 解析列表数据
        const list = (res.data.list || []).map((item: any) => {
          // 如果有 data 字段，解析 JSON 字符串
          if (item.data) {
            try {
              const parsedData = typeof item.data === 'string' ? JSON.parse(item.data) : item.data;
              // 合并原始字段和解析后的数据
              return { ...item, ...parsedData };
            } catch (e) {
              console.error('解析列表数据失败:', e, item);
              return item;
            }
          }
          return item;
        });

        state.list = list;
        state.total = res.data.pagination?.total || 0;

        // 触发数据变化事件
        emit('update:value', state.list);
        emit('change', state.list);
      }
    } catch (error) {
      console.error('加载数据失败:', error);
      createMessage.error('加载数据失败');
    } finally {
      state.loading = false;
    }
  }

  // 表格变化处理
  function handleTableChange(pagination: any) {
    state.currentPage = pagination.current;
    state.pageSize = pagination.pageSize;
    loadData();
  }

  // 填充表单数据到字段的 defaultValue
  function fillFormData(fields: any[], data: any) {
    if (!fields || !data) return;

    const loop = (list: any[]) => {
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.__vModel__) {
          let val = data.hasOwnProperty(item.__vModel__) ? data[item.__vModel__] : item.__config__.defaultValue;
          
          // 处理静态数据选择框的类型匹配问题
          if (['select', 'radio', 'checkbox'].includes(item.__config__.zhptKey) && item.__config__.dataType === 'static' && item.options && item.options.length && val !== undefined && val !== null) {
            const props = item.props || { value: 'id', label: 'fullName' };
            const valueKey = props.value || 'id';
            const firstOptionValue = item.options[0][valueKey];
            const optionValueType = typeof firstOptionValue;
            // 如果选项值类型与当前值类型不一致，进行类型转换
            if (Array.isArray(val)) {
              val = val.map(v => {
                if (typeof v !== optionValueType) {
                  return optionValueType === 'string' ? String(v) : optionValueType === 'number' ? Number(v) : v;
                }
                return v;
              });
            } else if (typeof val !== optionValueType) {
              val = optionValueType === 'string' ? String(val) : optionValueType === 'number' ? Number(val) : val;
            }
          }
          
          if (!item.__config__.isSubTable) {
            item.__config__.defaultValue = val;
          }
        }
        // 递归处理子字段
        if (item.__config__?.children && item.__config__.children.length) {
          loop(item.__config__.children);
        }
      }
    };

    loop(fields);
  }

  // 清空表单数据（将所有字段的 defaultValue 重置）
  function clearFormData(fields: any[]) {
    if (!fields) return;

    const loop = (list: any[]) => {
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.__vModel__ && !item.__config__.isSubTable) {
          // 根据字段类型设置合适的默认值
          const zhptKey = item.__config__.zhptKey;
          if (zhptKey === 'switch') {
            item.__config__.defaultValue = false;
          } else if (['checkbox', 'cascader', 'treeSelect', 'uploadImg', 'uploadFile'].includes(zhptKey)) {
            item.__config__.defaultValue = [];
          } else if (zhptKey === 'table') {
            item.__config__.defaultValue = [];
          } else {
            item.__config__.defaultValue = undefined;
          }
        }
        // 递归处理子字段
        if (item.__config__?.children && item.__config__.children.length) {
          loop(item.__config__.children);
        }
      }
    };

    loop(fields);
  }
  
  // 获取表单中所有字段的名称
  function getAllFieldNames(fields: any[]): string[] {
    if (!fields) return [];
    
    const fieldNames: string[] = [];
    const loop = (list: any[]) => {
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.__vModel__ && !item.__config__.isSubTable) {
          fieldNames.push(item.__vModel__);
        }
        // 递归处理子字段
        if (item.__config__?.children && item.__config__.children.length) {
          loop(item.__config__.children);
        }
      }
    };
    
    loop(fields);
    return fieldNames;
  }

  // 判断顶部按钮是否可见
  function isButtonVisible(btn: any): boolean {
    if (!btn) return false;
    // 如果没有启用条件函数，默认显示
    if (!btn.event?.enableFunc) return true;

    // TODO: 执行启用条件函数判断
    // 这里需要一个安全的函数执行环境
    return true;
  }

  // 判断行按钮是否可见
  function isRowButtonVisible(btn: any, row: any, rowIndex: number): boolean {
    if (!btn) return false;

    // disabled 模式下只显示查看按钮
    if (props.disabled && btn.value !== 'detail') {
      return false;
    }

    // 如果没有启用条件函数，默认显示
    if (!btn.event?.enableFunc) {
      return true;
    }

    // 执行启用条件函数判断
    try {
      const func = new Function('row', 'rowIndex', 'onlineUtils', `return (${btn.event.enableFunc})(row, rowIndex, onlineUtils);`);
      return func(row, rowIndex, {});
    } catch (e) {
      console.error('执行按钮启用函数失败:', btn.value, e);
      return true;
    }
  }

  // 处理顶部按钮点击
  function handleTopButtonClick(btn: any) {
    // 处理内置按钮
    switch (btn.value) {
      case 'add':
        handleAdd();
        break;
      case 'import':
        handleImport();
        break;
      case 'export':
        handleExport();
        break;
      case 'batchDelete':
        // TODO: 实现批量删除
        createMessage.info('批量删除功能开发中...');
        break;
      case 'print':
        // TODO: 实现打印功能
        createMessage.info('打印功能开发中...');
        break;
      default:
        // 自定义按钮
        if (btn.event?.click) {
          try {
            const func = new Function('onlineUtils', btn.event.click);
            func({});
          } catch (e) {
            console.error('执行自定义按钮事件失败:', e);
          }
        }
        break;
    }
  }

  // 处理行按钮点击
  function handleRowButtonClick(btn: any, row: any, rowIndex: number) {
    // 处理内置按钮
    switch (btn.value) {
      case 'detail':
        handleView(row);
        break;
      case 'edit':
        handleEdit(row, rowIndex);
        break;
      case 'remove':
        handleDelete(row, rowIndex);
        break;
      default:
        // 自定义按钮
        if (btn.event?.click) {
          try {
            const func = new Function('row', 'rowIndex', 'onlineUtils', btn.event.click);
            func(row, rowIndex, {});
          } catch (e) {
            console.error('执行自定义按钮事件失败:', e);
          }
        }
        break;
    }
  }

  // 新增
  function handleAdd() {
    // 确保表单配置已加载
    if (!state.formConf || !state.formConf.fields) {
      createMessage.warning('表单配置未加载完成，请稍候');
      return;
    }

    editMode.value = 'add';
    editIndex.value = -1;
    editFormData.value = {};

    // 清空之前填充的数据
    clearFormData(state.formConf.fields);

    // 1. 如果配置了关联字段，自动填充关联值
    if (props.relationConfig?.parentField && props.relationConfig?.childField) {
      const parentValue = props.formData[props.relationConfig.parentField];
      if (parentValue !== undefined && parentValue !== null && parentValue !== '') {
        editFormData.value[props.relationConfig.childField] = parentValue;
      }
    }
    
    // 2. 自动匹配主表和子表的同名字段，将主表的值填充到子表
    const childFieldNames = getAllFieldNames(state.formConf.fields);
    Object.keys(props.formData).forEach(parentFieldName => {
      // 如果子表也有这个字段，且主表的值不为空
      if (childFieldNames.includes(parentFieldName)) {
        const parentValue = props.formData[parentFieldName];
        if (parentValue !== undefined && parentValue !== null && parentValue !== '') {
          editFormData.value[parentFieldName] = parentValue;
        }
      }
    });
    
    // 3. 填充关联字段值到表单配置中
    if (Object.keys(editFormData.value).length > 0) {
      fillFormData(state.formConf.fields, editFormData.value);
    }

    // 将数据设置到 formConf.formData，供 Parser 使用
    state.formConf.formData = cloneDeep(editFormData.value);
    console.log('[ReferenceFormTable] 新增 - formConf.formData:', state.formConf.formData);
    // 强制 Parser 重新渲染
    modalKey.value++;
    openModal();
  }

  // 编辑
  async function handleEdit(record: any, index: number) {
    // 确保表单配置已加载
    if (!state.formConf || !state.formConf.fields) {
      createMessage.warning('表单配置未加载完成，请稍候');
      return;
    }

    if (!record.id) {
      createMessage.warning('数据ID不存在，无法编辑');
      return;
    }

    try {
      state.loading = true;
      // 查询详情数据
      const res = await getModelInfo(props.modelId, record.id);
      if (!res.data) {
        createMessage.error('获取数据详情失败');
        return;
      }

      editMode.value = 'edit';
      editIndex.value = index;

      // 解析返回的数据结构
      let formData: any = {};
      if (res.data.data) {
        // data 字段是 JSON 字符串，需要解析
        try {
          formData = typeof res.data.data === 'string' ? JSON.parse(res.data.data) : res.data.data;
        } catch (e) {
          console.error('解析表单数据失败:', e);
          formData = {};
        }
      }
      // 保留原始的 id 等字段
      formData.id = res.data.id;
      formData.F_ID = res.data.id;

      editFormData.value = formData;

      // 将数据填充到字段的 defaultValue
      fillFormData(state.formConf.fields, formData);
      // 设置完整的 formData（用于字典选项正确回显）
      state.formConf.formData = cloneDeep(formData);
      // 强制 Parser 重新渲染
      modalKey.value++;
      openModal();
    } catch (error) {
      console.error('获取数据详情失败:', error);
      createMessage.error('获取数据详情失败');
    } finally {
      state.loading = false;
    }
  }

  // 查看
  async function handleView(record: any) {
    // 确保表单配置已加载
    if (!state.formConf || !state.formConf.fields) {
      createMessage.warning('表单配置未加载完成，请稍候');
      return;
    }

    if (!record.id) {
      createMessage.warning('数据ID不存在，无法查看');
      return;
    }

    try {
      state.loading = true;
      // 查询详情数据
      const res = await getModelInfo(props.modelId, record.id);
      if (!res.data) {
        createMessage.error('获取数据详情失败');
        return;
      }

      editMode.value = 'view';

      // 解析返回的数据结构
      let formData: any = {};
      if (res.data.data) {
        // data 字段是 JSON 字符串，需要解析
        try {
          formData = typeof res.data.data === 'string' ? JSON.parse(res.data.data) : res.data.data;
        } catch (e) {
          console.error('解析表单数据失败:', e);
          formData = {};
        }
      }
      // 保留原始的 id 等字段
      formData.id = res.data.id;
      formData.F_ID = res.data.id;

      editFormData.value = formData;

      // 将数据填充到字段的 defaultValue
      fillFormData(state.formConf.fields, formData);
      // 设置完整的 formData（用于字典选项正确回显）
      state.formConf.formData = cloneDeep(formData);
      // 强制 Parser 重新渲染
      modalKey.value++;
      openModal();
    } catch (error) {
      console.error('获取数据详情失败:', error);
      createMessage.error('获取数据详情失败');
    } finally {
      state.loading = false;
    }
  }

  // 导入
  function handleImport() {
    createMessage.info('导入功能开发中...');
    // TODO: 实现导入功能
  }

  // 导出
  function handleExport() {
    createMessage.info('导出功能开发中...');
    // TODO: 实现导出功能
  }

  // 删除
  async function handleDelete(record: any, index: number) {
    if (!record.id) {
      createMessage.warning('数据ID不存在，无法删除');
      return;
    }

    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这条数据吗？删除后无法恢复。',
      okText: '确定',
      cancelText: '取消',
      onOk: async () => {
        try {
          await delModel(props.modelId, record.id);
          createMessage.success('删除成功');
          await loadData();
        } catch (error) {
          console.error('删除失败:', error);
          createMessage.error('删除失败');
        }
      },
    });
  }

  // 弹窗确定
  function handleModalOk() {
    if (editMode.value === 'view') {
      closeModal();
      return;
    }

    const parser = unref(parserRef);
    if (!parser) return;

    // 触发表单验证和提交
    parser.handleSubmit();
  }

  // 表单提交（Parser 组件验证通过后触发）
  async function handleFormSubmit(formData: any, afterSubmit?: Function) {
    try {
      setModalProps({ confirmLoading: true });

      console.log('[ReferenceFormTable] 提交 - 原始 formData:', formData);
      console.log('[ReferenceFormTable] 提交 - editMode:', editMode.value);
      console.log('[ReferenceFormTable] 提交 - relationConfig:', props.relationConfig);

      // 如果是新增模式且配置了关联字段，确保关联字段值被包含在提交数据中
      if (editMode.value === 'add' && props.relationConfig?.parentField && props.relationConfig?.childField) {
        const parentValue = props.formData[props.relationConfig.parentField];
        console.log('[ReferenceFormTable] 提交 - 主表字段值:', parentValue);
        console.log('[ReferenceFormTable] 提交 - 子表字段当前值:', formData[props.relationConfig.childField]);

        if (parentValue !== undefined && parentValue !== null && parentValue !== '') {
          // 如果 formData 中没有该字段或者值为空，则补充上
          if (!formData[props.relationConfig.childField]) {
            formData[props.relationConfig.childField] = parentValue;
            console.log('[ReferenceFormTable] 提交 - 已补充关联字段值:', parentValue);
          } else {
            console.log('[ReferenceFormTable] 提交 - 子表字段已有值，不需补充');
          }
        } else {
          console.warn('[ReferenceFormTable] 提交 - 主表字段值为空，无法补充');
        }
      }

      console.log('[ReferenceFormTable] 提交 - 最终 formData:', formData);

      // 构建保存数据格式
      const saveData: any = {
        data: JSON.stringify(formData),
      };

      let responseData: any;
      if (editMode.value === 'add') {
        // 新增
        responseData = await createModel(props.modelId, saveData);
        createMessage.success('新增成功');
      } else {
        // 编辑 - 需要包含 id
        saveData.id = formData.id || formData.F_ID;
        responseData = await updateModel(props.modelId, saveData);
        createMessage.success('编辑成功');
      }

      closeModal();
      await loadData();

      // 调用 afterSubmit 回调，传递接口响应数据作为 zhptData
      if (afterSubmit) {
        afterSubmit(responseData);
      }
    } catch (error) {
      console.error('保存失败:', error);
      createMessage.error('保存失败');
    } finally {
      setModalProps({ confirmLoading: false });
    }
  }

  // 弹窗取消
  function handleModalCancel() {
    closeModal();
  }

  // 监听 modelId 变化
  watch(
    () => props.modelId,
    () => {
      if (props.modelId) {
        loadFormConfig();
      }
    },
    { immediate: true },
  );

  // 监听关联字段变化
  watch(
    () => props.relationConfig?.parentField && props.formData[props.relationConfig.parentField],
    () => {
      if (props.relationConfig?.parentField) {
        state.currentPage = 1;
        loadData();
      }
    },
  );

  // 监听外部数据变化 - 使用浅层监听优化性能
  watch(
    () => props.value,
    newVal => {
      if (newVal && Array.isArray(newVal) && newVal !== state.list) {
        state.list = cloneDeep(newVal);
      }
    },
  );

  // 处理用户显示名称，从“姓名/用户名”格式中提取姓名部分
  function getUserDisplayName(fullName: any) {
    if (!fullName) return '';
    if (typeof fullName !== 'string') return fullName;
    // 如果包含 '/' 分隔符，取第一部分（姓名）
    return fullName.includes('/') ? fullName.split('/')[0] : fullName;
  }

  // 暴露方法供外部调用
  defineExpose({
    refresh: loadData,
    getData: () => state.list,
  });
</script>

<style lang="less" scoped>
  @prefix-cls: ~'@{namespace}-zhpt-reference-form-table';

  .@{prefix-cls} {
    width: 100%;

    // 顶部工具栏
    .toolbar-actions {
      margin-bottom: 12px;
    }

    .designer-preview {
      border: 1px solid #d9d9d9;
      border-radius: 2px;
      background: #fff;

      .preview-toolbar {
        padding: 12px;
        border-bottom: 1px solid #f0f0f0;
        background: #fafafa;
      }

      .preview-table {
        padding: 12px;

        .simple-table {
          width: 100%;
          border-collapse: collapse;
          border: 1px solid #f0f0f0;

          thead {
            background: #fafafa;

            th {
              padding: 8px 12px;
              text-align: left;
              font-weight: 500;
              color: rgba(0, 0, 0, 0.85);
              border: 1px solid #f0f0f0;
              font-size: 14px;
            }
          }

          tbody {
            .empty-cell {
              padding: 32px 0;
              text-align: center;
              border: 1px solid #f0f0f0;
            }
          }
        }
      }

      .preview-pagination {
        padding: 12px;
        border-top: 1px solid #f0f0f0;
        display: flex;
        justify-content: flex-end;
      }
    }

    .reference-form-detail {
      padding: 16px;
      max-height: 600px;
      overflow-y: auto;
    }
  }
</style>
