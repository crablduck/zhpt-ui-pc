<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="退回" @ok="handleSubmit" :minHeight="52" okText="确认退回" :okButtonProps="{ danger: true }">
    <a-form :colon="false" :labelCol="{ style: { width: '80px' } }" :model="dataForm" ref="formElRef">
      <a-form-item label="退回节点" name="rejectStep" :rules="[{ required: true, message: `请选择退回节点`, trigger: 'change' }]">
        <zhpt-select
          v-model:value="dataForm.rejectStep"
          placeholder="请选择退回节点"
          :options="rejectListOptions"
          :disabled="!canSelectRejectStep"
          showSearch />
      </a-form-item>
      <a-form-item label="退回类型" name="rejectType" v-if="showRejectType">
        <a-radio-group v-model:value="dataForm.rejectType">
          <a-radio :value="1">
            重新审批
            <BasicHelp text="若流程为A->B->C，C退回至A，则C->A->B->C" />
          </a-radio>
          <a-radio :value="2">
            直接提交给我
            <BasicHelp text="若流程为A->B->C，C退回至A，则C->A->C" />
          </a-radio>
        </a-radio-group>
      </a-form-item>
      <!-- 抄送人员（如果需要） -->
      <a-form-item label="抄送人员" name="copyIds" v-if="state.isCustomCopy">
        <zhpt-user-select v-model:value="dataForm.copyIds" multiple allowClear placeholder="请选择抄送人员" />
      </a-form-item>
      <!-- 签名（如果需要） -->
      <a-form-item label="审批签名" name="signImg" v-if="state.hasSign" :rules="[{ required: true, message: `请签名`, trigger: 'change' }]">
        <zhpt-sign v-model:value="dataForm.signImg" isInvoke />
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref, computed, nextTick } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicHelp } from '/@/components/Basic';
  import type { FormInstance } from 'ant-design-vue';
  import { useUserStore } from '/@/store/modules/user';

  interface RejectListItem {
    nodeCode: string;
    nodeName: string;
  }

  interface State {
    rejectList: RejectListItem[];
    rejectType: number | string; // 1-重新审批, 2-直接提交给我, 3-用户选择
    rejectStep: string; // '2' 表示可以自由选择退回节点
    isCustomCopy: boolean;
    hasSign: boolean;
  }

  const emit = defineEmits(['register', 'confirm']);
  const userStore = useUserStore();
  const formElRef = ref<FormInstance>();

  const state = reactive<State>({
    rejectList: [],
    rejectType: 1,
    rejectStep: '',
    isCustomCopy: false,
    hasSign: false,
  });

  const dataForm = reactive({
    rejectStep: '',
    rejectType: 1,
    copyIds: [] as string[],
    signImg: '',
  });

  const [registerModal, { changeOkLoading }] = useModalInner(init);

  // 退回节点选项
  const rejectListOptions = computed(() => {
    return state.rejectList.map(item => ({
      id: item.nodeCode,
      fullName: item.nodeName,
    }));
  });

  // 是否可以自由选择退回节点
  const canSelectRejectStep = computed(() => {
    return state.rejectStep === '2';
  });

  // 是否显示退回类型选择（rejectType == 3 时用户可选）
  const showRejectType = computed(() => {
    return state.rejectType == 3;
  });

  function init(data: {
    rejectList: RejectListItem[];
    properties: {
      rejectType?: number | string;
      rejectStep?: string;
      isCustomCopy?: boolean;
      hasSign?: boolean;
    };
  }) {
    changeOkLoading(false);

    // 初始化状态
    state.rejectList = data.rejectList || [];
    state.rejectType = data.properties?.rejectType || 1;
    state.rejectStep = data.properties?.rejectStep || '';
    state.isCustomCopy = data.properties?.isCustomCopy || false;
    state.hasSign = data.properties?.hasSign || false;

    // 初始化表单
    dataForm.rejectStep = state.rejectList.length ? state.rejectList[0].nodeCode : '';
    dataForm.rejectType = state.rejectType != 3 ? Number(state.rejectType) : 1;
    dataForm.copyIds = [];
    dataForm.signImg = state.hasSign ? userStore.getUserInfo?.signImg || '' : '';

    nextTick(() => {
      formElRef.value?.clearValidate();
    });
  }

  async function handleSubmit() {
    try {
      const values = await formElRef.value?.validate();
      if (!values) return;

      changeOkLoading(true);

      const result = {
        rejectStep: dataForm.rejectStep,
        rejectType: state.rejectType != 3 ? Number(state.rejectType) : dataForm.rejectType,
        copyIds: dataForm.copyIds.join(','),
        signImg: dataForm.signImg,
      };

      emit('confirm', result);
    } catch (_) {
      // 验证失败
    }
  }
</script>
