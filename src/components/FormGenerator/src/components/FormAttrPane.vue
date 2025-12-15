<template>
  <a-form :colon="false" labelAlign="left" :labelCol="{ style: { width: '100px' } }" class="right-board-form">
    <a-form-item label="表单尺寸">
      <zhpt-radio v-model:value="formConf.size" :options="sizeOptions" optionType="button" button-style="solid" />
    </a-form-item>
    <a-form-item label="标签对齐">
      <zhpt-radio v-model:value="formConf.labelPosition" :options="labelPositionOptions" optionType="button" button-style="solid" class="right-radio" />
    </a-form-item>
    <a-form-item label="标题宽度">
      <a-input-number v-model:value="formConf.labelWidth" placeholder="请输入" :min="0" />
    </a-form-item>
    <a-form-item label="标题后缀">
      <a-input v-model:value="formConf.labelSuffix" placeholder="请输入" />
    </a-form-item>
    <a-form-item label="栅格间隔">
      <a-input-number v-model:value="formConf.gutter" placeholder="请输入" :min="0" />
    </a-form-item>
    <a-form-item label="弹窗类型" v-if="modelType != 3 && modelType != 6 && webType == 2 && !enableFlow">
      <zhpt-select v-model:value="formConf.popupType" :options="popupTypeOptions" />
    </a-form-item>
    <a-form-item label="表单样式" v-if="modelType != 3">
      <a-select v-model:value="formConf.formStyle" :options="formStyleOptions" :fieldNames="{ value: 'id', label: 'fullName' }" />
    </a-form-item>
    <a-form-item label="表单宽度" v-if="formConf.popupType === 'general'">
      <a-select v-model:value="formConf.generalWidth">
        <a-select-option v-for="item in generalWidthOptions" :key="item" :value="item">{{ item }}</a-select-option>
      </a-select>
    </a-form-item>
    <a-form-item label="表单宽度" v-if="formConf.popupType === 'fullScreen'">
      <a-select v-model:value="formConf.fullScreenWidth">
        <a-select-option v-for="item in fullScreenWidthOptions" :key="item" :value="item">{{ item }}</a-select-option>
      </a-select>
    </a-form-item>
    <a-form-item label="表单宽度" v-if="formConf.popupType === 'drawer'">
      <a-select v-model:value="formConf.drawerWidth">
        <a-select-option v-for="item in generalWidthOptions" :key="item" :value="item">{{ item }}</a-select-option>
      </a-select>
    </a-form-item>
    <a-form-item label="表单Css" v-if="modelType == 1 || modelType == 6">
      <a-button block @click="editStyle()">编写样式</a-button>
    </a-form-item>
    <a-form-item label="表单Class" v-if="modelType == 1 || modelType == 6">
      <zhpt-select v-model:value="formConf.className" multiple allowClear :options="getClassNameOptions" showSearch />
    </a-form-item>
    <a-form-item label="主键策略">
      <zhpt-select v-model:value="formConf.primaryKeyPolicy" :options="policyOptions" :disabled="!!formInfo.id" />
    </a-form-item>
    <a-form-item>
      <template #label>
        并发锁定
        <BasicHelp text="并发提交表单时候，加乐观锁机制以保证数据提交准确性" />
      </template>
      <a-switch v-model:checked="formConf.concurrencyLock" />
    </a-form-item>
    <a-form-item>
      <template #label>
        逻辑删除
        <BasicHelp text="表单是否增加删除标志、删除时间和删除用户字段" />
      </template>
      <a-switch v-model:checked="formConf.logicalDelete" />
    </a-form-item>
    <template v-if="modelType != 3 && modelType != 6 && !enableFlow">
      <a-divider>表单按钮</a-divider>
      <div class="btn-config-list">
        <div class="btn-cell">
          <a-checkbox v-model:checked="formConf.hasConfirmBtn" disabled>确定</a-checkbox>
          <a-input v-model:value="formConf.confirmButtonText" placeholder="请输入" />
        </div>
        <div class="btn-cell">
          <a-checkbox v-model:checked="formConf.hasCancelBtn" disabled>取消</a-checkbox>
          <a-input v-model:value="formConf.cancelButtonText" placeholder="请输入" />
        </div>
        <div class="btn-cell" v-if="webType == 2 && !enableFlow && showType == 'pc'">
          <a-checkbox v-model:checked="formConf.hasPrintBtn">打印<BasicHelp text="启用流程后,操作按钮以流程节点为准" /></a-checkbox>
          <a-input v-model:value="formConf.printButtonText" placeholder="请输入" />
        </div>
        <a-form-item label=" " v-if="formConf.hasPrintBtn && showType == 'pc'">
          <zhpt-tree-select
            v-model:value="formConf.printId"
            placeholder="请选择"
            multiple
            :options="printTplOptions"
            lastLevel
            :showCheckedStrategy="TreeSelect.SHOW_CHILD" />
        </a-form-item>
        <div class="btn-cell" v-if="showType == 'pc'">
          <a-checkbox class="!w-full" v-model:checked="formConf.hasConfirmAndAddBtn">
            确定并继续操作<BasicHelp text="选中后显示“确定并新增”、“确定并继续”、“上一条”、“下一条”按钮" />
          </a-checkbox>
        </div>
      </div>
      <!-- 自定义按钮配置 -->
      <a-divider>自定义按钮</a-divider>
      <div class="custom-btn-list">
        <div class="custom-btn-item" v-for="(btn, index) in formConf.customButtons || []" :key="index">
          <div class="custom-btn-header">
            <span class="custom-btn-index">按钮{{ index + 1 }}</span>
            <a-button type="link" danger size="small" @click="removeCustomButton(index)">删除</a-button>
          </div>
          <a-form-item label="按钮名称" :labelCol="{ style: { width: '70px' } }">
            <a-input v-model:value="btn.text" placeholder="请输入按钮名称" />
          </a-form-item>
          <a-form-item label="按钮类型" :labelCol="{ style: { width: '70px' } }">
            <a-select v-model:value="btn.type" placeholder="请选择">
              <a-select-option value="default">默认</a-select-option>
              <a-select-option value="primary">主要</a-select-option>
              <a-select-option value="dashed">虚线</a-select-option>
              <a-select-option value="link">链接</a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item label="点击事件" :labelCol="{ style: { width: '70px' } }">
            <a-button block @click="editCustomBtnScript(index)">编写脚本</a-button>
          </a-form-item>
        </div>
        <a-button type="dashed" block @click="addCustomButton">
          <template #icon><PlusOutlined /></template>
          添加自定义按钮
        </a-button>
      </div>
    </template>
    <template v-if="formConf.funcs && (modelType == 1 || modelType == 6)">
      <a-divider>脚本事件</a-divider>
      <a-form-item label="onLoad">
        <a-button block @click="editFunc('onLoad')">表单加载触发</a-button>
      </a-form-item>
      <a-form-item label="beforeSubmit">
        <a-button block @click="editFunc('beforeSubmit')">提交前置触发</a-button>
      </a-form-item>
      <a-form-item label="afterSubmit">
        <a-button block @click="editFunc('afterSubmit')">提交后置触发</a-button>
      </a-form-item>
    </template>
    <FormScript type="form" @register="registerScriptModal" :treeTitle="formInfo.fullName" :drawingList="drawingList" @confirm="updateScriptNew" />
    <StyleScript @register="registerStyleScriptModal" @confirm="updateStyleScript" />
  </a-form>
</template>
<script lang="ts" setup>
  import { inject, computed, ref, unref } from 'vue';
  import { TreeSelect } from 'ant-design-vue';
  import { PlusOutlined } from '@ant-design/icons-vue';
  import FormScript from './FormScript.vue';
  import StyleScript from './StyleScript.vue';
  import { useModal } from '/@/components/Modal';
  import { cloneDeep } from 'lodash-es';

  const sizeOptions = [
    { id: 'large', fullName: '较大' },
    { id: 'default', fullName: '中等' },
    { id: 'small', fullName: '较小' },
  ];
  const defaultLabelPositionOptions = [
    { id: 'left', fullName: '左对齐', disabled: false },
    { id: 'right', fullName: '右对齐', disabled: false },
    { id: 'top', fullName: '顶部对齐', disabled: false },
  ];
  const popupTypeOptions = [
    { id: 'general', fullName: '居中弹窗' },
    { id: 'drawer', fullName: '右侧弹窗' },
    { id: 'fullScreen', fullName: '全屏弹窗' },
  ];
  const formStyleOptions = [
    { id: '', fullName: '默认风格' },
    { id: 'word-form', fullName: '公文风格' },
  ];
  const policyOptions = [
    { id: 1, fullName: '雪花ID' },
    { id: 2, fullName: '自增长ID' },
  ];
  const generalWidthOptions = ['600px', '800px', '1000px', '40%', '50%', '60%', '70%', '80%'];
  const fullScreenWidthOptions = ['800px', '1000px', '1200px', '1400px', '50%', '60%', '70%', '80%', '90%', '100%'];

  const props = defineProps(['activeData', 'formConf', 'drawingList', 'formInfo', 'dbType', 'printTplOptions']);

  const getShowType: (() => string | undefined) | undefined = inject('getShowType');
  const showType = computed(() => (getShowType as () => string | undefined)());
  const [registerScriptModal, { openModal: openScriptModal }] = useModal();
  const [registerStyleScriptModal, { openModal: openStyleScriptModal }] = useModal();
  const activeFunc = ref('');

  const modelType = computed(() => unref(props.formInfo).type);
  const webType = computed(() => unref(props.formInfo).webType);
  const enableFlow = computed(() => unref(props.formInfo).enableFlow || false);
  const labelPositionOptions = computed(() => {
    const options = cloneDeep(defaultLabelPositionOptions);
    options[2].disabled = props.formConf.formStyle === 'word-form';
    return options;
  });
  const getClassNameOptions = computed(() => unref(props.formConf).classNames.map(o => ({ id: o, fullName: o })));

  function editFunc(funcName) {
    activeFunc.value = funcName;
    openScriptModal(true, { text: unref(props.formConf).funcs[funcName] });
  }
  function updateScript(data) {
    props.formConf.funcs[activeFunc.value] = data;
  }
  function editStyle() {
    openStyleScriptModal(true, { text: unref(props.formConf).classJson });
  }
  function updateStyleScript(data) {
    props.formConf.classJson = data;
    props.formConf.classNames = spiltByDoc(data);
  }
  function spiltByDoc(str) {
    str = str.trim();
    let arr: any[] = [];
    let cut = str.split('}');
    cut.forEach(item => {
      if (item) {
        let afterCut = item.split('{');
        let classObject = { key: '', value: '' };
        let name = '';
        if (afterCut[0].split(' ').length > 1) {
          name = afterCut[0].split(' ')[0];
        } else {
          name = afterCut[0];
        }
        if (name.split('\.').length > 1) {
          name = name.split('\.')[1];
        }
        name = name.split('\:')[0];
        let matching = new RegExp(/^[a-zA-Z]-?.*[a-zA-Z0-9_]*$/);
        if (matching.test(name)) {
          classObject.key = name.replace(/\r|\n/gi, '').trim();
          classObject.value = item.replace(/\r|\n/gi, '') + '}';
          arr.push(classObject);
        }
      }
    });
    return arr.map(o => o.key);
  }

  // 自定义按钮相关
  const activeCustomBtnIndex = ref(-1);

  // 默认的按钮脚本模板（箭头函数格式）
  const defaultBtnScript = `({ formData, setFormData, setShowOrHide, setRequired, setDisabled, message, submit, close, reload }) => {
  // formData: 当前表单数据
  // setFormData(field, value): 设置表单字段值
  // setShowOrHide(field, show): 设置字段显示/隐藏
  // setRequired(field, required): 设置字段必填
  // setDisabled(field, disabled): 设置字段禁用
  // message.success/error/warning(): 消息提示
  // submit(): 提交表单
  // close(): 关闭弹窗
  // reload(): 刷新列表
  
  message.success('按钮被点击了！');
  console.log('当前表单数据:', formData);
}`;

  // 添加自定义按钮
  function addCustomButton() {
    if (!props.formConf.customButtons) {
      props.formConf.customButtons = [];
    }
    props.formConf.customButtons.push({
      text: '自定义按钮',
      type: 'default',
      onClick: defaultBtnScript,
    });
  }

  // 删除自定义按钮
  function removeCustomButton(index: number) {
    props.formConf.customButtons.splice(index, 1);
  }

  // 编辑自定义按钮脚本
  function editCustomBtnScript(index: number) {
    activeCustomBtnIndex.value = index;
    activeFunc.value = `customButton_${index}`;
    const btn = props.formConf.customButtons[index];
    openScriptModal(true, { text: btn.onClick || '' });
  }

  // 更新脚本（修改原有方法以支持自定义按钮）
  function updateScriptNew(data) {
    if (activeFunc.value.startsWith('customButton_')) {
      const index = activeCustomBtnIndex.value;
      if (index >= 0 && props.formConf.customButtons[index]) {
        props.formConf.customButtons[index].onClick = data;
      }
    } else {
      props.formConf.funcs[activeFunc.value] = data;
    }
  }
</script>

<style lang="less" scoped>
.custom-btn-list {
  .custom-btn-item {
    background: #fafafa;
    border: 1px solid #e8e8e8;
    border-radius: 4px;
    padding: 12px;
    margin-bottom: 12px;

    .custom-btn-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;

      .custom-btn-index {
        font-weight: 500;
        color: #333;
      }
    }

    :deep(.ant-form-item) {
      margin-bottom: 8px;
    }
  }
}
</style>
