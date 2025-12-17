<template>
  <div class="zhpt-detail-page">
    <div class="zhpt-detail-header" v-if="showHeader">
      <div class="zhpt-detail-title">{{ config.fullName || '详情' }}</div>
      <div class="zhpt-detail-actions">
        <!-- 自定义按钮 -->
        <template v-for="(btn, index) in formConf.customButtons || []" :key="'custom-' + index">
          <a-button :type="btn.type || 'default'" @click="handleCustomBtnClick(btn, index)">{{ btn.text }}</a-button>
        </template>
        <!-- 系统按钮 -->
        <a-button v-if="canEdit && !isEditing" type="primary" @click="handleEdit">编辑</a-button>
        <a-button v-if="isEditing" type="primary" @click="handleSave" :loading="saving">保存</a-button>
        <a-button v-if="isEditing" @click="handleCancel">取消</a-button>
      </div>
    </div>
    <a-spin :spinning="loading" class="zhpt-detail-spin">
      <div class="zhpt-detail-content" :class="{ 'no-header': !showHeader }">
        <div class="zhpt-detail-empty" v-if="!loading && !hasData && !isCreating">
          <a-empty description="暂无数据">
            <a-button type="primary" @click="handleCreate" v-if="canCreate">创建我的{{ config.fullName || '档案' }}</a-button>
          </a-empty>
        </div>
        <div class="zhpt-detail-form" v-else-if="formConf.fields?.length">
          <Parser
            ref="parserRef"
            :formConf="formConf"
            @submit="submitForm"
            :key="formKey"
            v-if="!loading" />
        </div>
      </div>
    </a-spin>
    <!-- 流程弹窗 -->
    <FlowParser @register="registerFlowParser" @reload="init" />
  </div>
</template>

<script lang="ts" setup>
  import { reactive, toRefs, ref, onMounted, computed } from 'vue';
  import { createAsyncComponent } from '/@/utils/factory/createAsyncComponent';
  import { getModelList, getModelInfo, createModel, updateModel } from '/@/api/onlineDev/visualDev';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useUserStore } from '/@/store/modules/user';
  import { usePopup } from '/@/components/Popup';
  import dayjs from 'dayjs';
  import { getDateTimeUnit, getScriptFunc, onlineUtils } from '/@/utils/zhpt';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';
  import { getFlowIdByCode } from '/@/api/workFlow/flowEngine';

  interface Props {
    config: any;
    modelId: string;
    isPreview?: boolean;
  }

  const props = withDefaults(defineProps<Props>(), {
    isPreview: false,
  });

  const { createMessage } = useMessage();
  const userStore = useUserStore();
  const parserRef = ref<any>(null);
  const [registerFlowParser, { openPopup: openFlowParser }] = usePopup();

  const state = reactive({
    loading: true,
    saving: false,
    formConf: {} as any,
    formData: {} as any,
    dataId: '',
    isEditing: false,
    isCreating: false,
    hasData: false,
    formKey: +new Date(),
  });

  const { loading, saving, formConf, isEditing, isCreating, hasData, formKey } = toRefs(state);

  const Parser = createAsyncComponent(() => import('/@/components/FormGenerator/src/components/Parser.vue'));

  // 详情页配置
  const detailConfig = computed(() => {
    try {
      const columnData = props.config.columnData ? JSON.parse(props.config.columnData) : {};
      return columnData.detailPageConfig || {};
    } catch {
      return {};
    }
  });

  // 是否显示头部
  const showHeader = computed(() => detailConfig.value.showHeader !== false);

  // 是否可编辑
  const canEdit = computed(() => detailConfig.value.canEdit !== false);

  // 是否可创建
  const canCreate = computed(() => detailConfig.value.canCreate !== false);

  // 关联字段（用于匹配当前用户）
  const relationField = computed(() => detailConfig.value.relationField || 'createUser');

  // 匹配用户属性
  const matchUserAttr = computed(() => detailConfig.value.matchUserAttr || 'userId');

  onMounted(() => {
    init();
  });

  async function init() {
    state.loading = true;
    try {
      // 初始化表单配置
      if (props.config.formData) {
        state.formConf = JSON.parse(props.config.formData);
      }

      // 查询当前用户对应的数据
      await fetchUserData();
    } catch (error) {
      console.error('初始化详情页失败:', error);
      createMessage.error('加载失败，请刷新重试');
    } finally {
      state.loading = false;
    }
  }

  async function fetchUserData() {
    const userInfo = userStore.getUserInfo;
    const matchValue = userInfo[matchUserAttr.value];

    if (!matchValue) {
      console.warn('未获取到用户匹配属性:', matchUserAttr.value);
      state.hasData = false;
      return;
    }

    try {
      // 构建查询条件
      const queryJson = JSON.stringify([{
        field: relationField.value,
        fieldName: relationField.value,
        searchType: 1, // 等于
        value: matchValue,
      }]);

      const res = await getModelList({
        modelId: props.modelId,
        currentPage: 1,
        pageSize: 1,
        queryJson,
      });

      if (res.data?.list?.length > 0) {
        // 找到数据，获取详情
        const record = res.data.list[0];
        state.dataId = record.id;
        state.hasData = true;
        await loadFormData(record.id);
      } else {
        // 没有数据
        state.hasData = false;
        state.dataId = '';
        // 设置表单为只读模式
        setFormDisabled(true);
      }
    } catch (error) {
      console.error('查询用户数据失败:', error);
      state.hasData = false;
    }
  }

  async function loadFormData(id: string) {
    try {
      const res = await getModelInfo(props.modelId, id);
      if (res.data?.data) {
        state.formData = JSON.parse(res.data.data);
        state.formData.id = id;
        fillFormData(state.formConf, state.formData, false);
        // 默认只读模式
        setFormDisabled(true);
        state.formKey = +new Date();
      }
    } catch (error) {
      console.error('加载表单数据失败:', error);
    }
  }

  function fillFormData(form: any, data: any, isAdd: boolean) {
    const userInfo = userStore.getUserInfo;
    const currDate = new Date();

    const loop = (list: any[], _parent?: any) => {
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.__vModel__) {
          let val = data.hasOwnProperty(item.__vModel__) ? data[item.__vModel__] : item.__config__.defaultValue;

          // 处理静态数据选择框的类型匹配问题
          if (['select', 'radio', 'checkbox'].includes(item.__config__.zhptKey) && 
              item.__config__.dataType === 'static' && 
              item.options?.length && 
              val !== undefined && val !== null) {
            const itemProps = item.props || { value: 'id', label: 'fullName' };
            const valueKey = itemProps.value || 'id';
            const firstOptionValue = item.options[0][valueKey];
            const optionValueType = typeof firstOptionValue;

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

          if (!item.__config__.isSubTable) item.__config__.defaultValue = val;

          if (isAdd || item.__config__.isSubTable) {
            if (item.__config__.defaultCurrent) {
              if (item.__config__.zhptKey === 'datePicker') {
                item.__config__.defaultValue = dayjs(currDate).startOf(getDateTimeUnit(item.format)).valueOf();
              }
              if (item.__config__.zhptKey === 'timePicker') {
                item.__config__.defaultValue = dayjs(currDate).format(item.format || 'HH:mm:ss');
              }
              if (item.__config__.zhptKey === 'userSelect' && userInfo.userId) {
                item.__config__.defaultValue = item.multiple ? [userInfo.userId] : userInfo.userId;
              }
            }
          }

          if (isAdd && !item.__config__.isSubTable && data.hasOwnProperty(item.__vModel__)) {
            item.__config__.defaultValue = data[item.__vModel__];
          }
        }

        if (item.__config__?.children && Array.isArray(item.__config__.children)) {
          loop(item.__config__.children, item);
        }
      }
    };

    loop(form.fields || []);
    form.formData = data;
  }

  function setFormDisabled(disabled: boolean) {
    const loop = (list: any[]) => {
      for (const item of list) {
        if (item.__vModel__) {
          item.disabled = disabled;
        }
        if (item.__config__?.children && Array.isArray(item.__config__.children)) {
          loop(item.__config__.children);
        }
      }
    };
    if (state.formConf.fields) {
      loop(state.formConf.fields);
    }
    state.formConf.disabled = disabled;
  }

  function handleEdit() {
    state.isEditing = true;
    setFormDisabled(false);
    state.formKey = +new Date();
  }

  function handleCancel() {
    state.isEditing = false;
    // 重新加载数据
    if (state.dataId) {
      loadFormData(state.dataId);
    } else {
      setFormDisabled(true);
      state.formKey = +new Date();
    }
  }

  function handleCreate() {
    state.isCreating = true;
    state.isEditing = true;
    state.hasData = true;

    // 重置表单配置
    if (props.config.formData) {
      state.formConf = JSON.parse(props.config.formData);
    }

    // 设置默认值（当前用户）
    const userInfo = userStore.getUserInfo;
    const defaultData: any = {};
    defaultData[relationField.value] = userInfo[matchUserAttr.value];

    fillFormData(state.formConf, defaultData, true);
    setFormDisabled(false);
    state.formKey = +new Date();
  }

  function handleSave() {
    if (props.isPreview) {
      createMessage.warning('功能预览不支持数据保存');
      return;
    }
    parserRef.value?.handleSubmit();
  }

  async function submitForm(data: any, callback?: Function) {
    if (!data) return;

    state.saving = true;
    try {
      const formData = { ...state.formData, ...data };
      const submitData = {
        id: state.dataId || '',
        data: JSON.stringify(formData),
      };

      const formMethod = state.dataId ? updateModel : createModel;
      const res = await formMethod(props.modelId, submitData);

      createMessage.success(res.msg || '保存成功');

      if (callback && typeof callback === 'function') {
        callback(res);
      }

      // 更新状态
      if (!state.dataId && res.data?.id) {
        state.dataId = res.data.id;
      }
      state.isEditing = false;
      state.isCreating = false;
      state.hasData = true;

      // 重新加载数据
      await loadFormData(state.dataId);
    } catch (error) {
      console.error('保存失败:', error);
    } finally {
      state.saving = false;
    }
  }

  // 处理自定义按钮点击
  function handleCustomBtnClick(btn: any, _index: number) {
    if (!btn.onClick) {
      createMessage.warning('按钮未配置点击事件脚本');
      return;
    }
    try {
      const func: any = getScriptFunc(btn.onClick);
      if (!func) {
        createMessage.error('脚本格式错误，请使用箭头函数格式');
        return;
      }

      const parser = parserRef.value;
      const formData = parser?.getFormData ? parser.getFormData() : state.formData;
      const setFormData = parser?.setFormData || (() => {});
      const setShowOrHide = parser?.setShowOrHide || (() => {});
      const setRequired = parser?.setRequired || (() => {});
      const setDisabled = parser?.setDisabled || (() => {});

      const parameter = {
        formData,
        setFormData,
        setShowOrHide,
        setRequired,
        setDisabled,
        onlineUtils,
        message: createMessage,
        submit: () => handleSave(),
        edit: () => handleEdit(),
        cancel: () => handleCancel(),
        reload: () => init(),
        getParser: () => parser,
        // 打开流程发起弹窗
        // flowIdOrCode: 流程模板ID或流程编码enCode（必填）
        // initData: 初始化表单数据（可选），会传递给流程表单的onLoad脚本
        openFlow: async (flowIdOrCode: string, initData?: Record<string, any>) => {
          if (!flowIdOrCode) {
            createMessage.warning('请提供流程ID或编码');
            return;
          }

          let flowId = flowIdOrCode;

          // 如果传入的不是标准的ID格式（纯数字长度19位），则认为是enCode，需要查询最新flowId
          const isEnCode = !/^\d{19}$/.test(flowIdOrCode);
          if (isEnCode) {
            try {
              createMessage.loading({ content: '正在获取流程信息...', key: 'getFlowId', duration: 0 });
              const res = await getFlowIdByCode(flowIdOrCode);
              createMessage.destroy('getFlowId');
              if (res.code === 200 && res.data) {
                flowId = res.data;
              } else {
                createMessage.error(res.msg || '获取流程ID失败');
                return;
              }
            } catch (error: any) {
              createMessage.destroy('getFlowId');
              createMessage.error(error.message || '获取流程ID失败');
              return;
            }
          }

          openFlowParser(true, {
            id: '',
            flowId,
            opType: '-1',
            initData: initData || formData, // 传递initData，会在FlowParser中合并到formData
          });
        },
      };

      func(parameter);
    } catch (error) {
      console.error('自定义按钮脚本执行错误:', error);
      createMessage.error('按钮脚本执行错误: ' + (error as Error).message);
    }
  }
</script>


<style lang="less" scoped>
.zhpt-detail-page {
  height: 100%;
  background: #fff;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  .zhpt-detail-header {
    flex-shrink: 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 24px;
    border-bottom: 1px solid #f0f0f0;
    background: #fff;
    z-index: 10;

    .zhpt-detail-title {
      font-size: 18px;
      font-weight: 500;
      color: #333;
    }

    .zhpt-detail-actions {
      display: flex;
      gap: 8px;
    }
  }

  .zhpt-detail-spin {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    :deep(.ant-spin-container) {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
  }

  .zhpt-detail-content {
    flex: 1;
    padding: 24px;
    overflow-y: auto;
    overflow-x: hidden;

    &.no-header {
      padding-top: 16px;
    }
  }

  .zhpt-detail-empty {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 300px;
  }

  .zhpt-detail-form {
    max-width: 1200px;
    margin: 0 auto;
  }
}
</style>
