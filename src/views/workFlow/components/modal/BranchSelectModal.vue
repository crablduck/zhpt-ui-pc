<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="选择分支"
    :width="500"
    @ok="handleSubmit"
    @cancel="handleCancel">
    <a-form
      :colon="false"
      :labelCol="{ style: { width: '100px' } }"
      :model="dataForm"
      ref="formElRef">
      <a-form-item
        label="分支选择"
        name="branchList"
        :rules="[{ required: true, message: '请选择分支', trigger: 'change', type: 'array' }]"
        v-if="branchList.length">
        <zhpt-select
          v-model:value="dataForm.branchList"
          multiple
          placeholder="请选择分支"
          allowClear
          @change="onBranchChange"
          :options="branchList"
          showSearch
        />
      </a-form-item>
      <a-form-item
        :label="item.nodeName + item.label"
        :name="['candidateList', i, 'value']"
        v-for="(item, i) in dataForm.candidateList"
        :key="i"
        :rules="item.rules">
        <candidate-user-select
          v-model:value="item.value"
          multiple
          :placeholder="'请选择' + item.label"
          :taskId="state.taskId"
          :formData="state.formData"
          :nodeId="item.nodeId"
          v-if="item.hasCandidates"
        />
        <zhpt-user-select
          v-model:value="item.value"
          multiple
          :placeholder="'请选择' + item.label"
          modalTitle="候选人员"
          v-else
        />
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref, toRefs, unref, nextTick } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import type { FormInstance } from 'ant-design-vue';
  import CandidateUserSelect from './CandidateUserSelect.vue';

  interface State {
    dataForm: {
      branchList: string[];
      candidateList: any[];
    };
    defaultCandidateList: any[];
    branchList: any[];
    taskId: string;
    formData: any;
  }

  const emit = defineEmits(['register', 'confirm']);
  const formElRef = ref<FormInstance>();

  const state = reactive<State>({
    dataForm: {
      branchList: [],
      candidateList: [],
    },
    defaultCandidateList: [],
    branchList: [],
    taskId: '',
    formData: {},
  });

  const { dataForm, branchList } = toRefs(state);

  const [registerModal, { closeModal, changeOkLoading }] = useModalInner(init);

  function init(data) {
    changeOkLoading(false);
    // 重置表单
    state.dataForm = {
      branchList: [],
      candidateList: [],
    };

    // 初始化分支列表
    state.branchList = (data.branchList || []).map(o => ({
      id: o.nodeId,
      fullName: o.nodeName,
      isCandidates: o.isCandidates,
      hasCandidates: o.hasCandidates,
    }));

    state.taskId = data.taskId || '';
    state.formData = data.formData || {};

    // 初始化默认候选人列表
    state.defaultCandidateList = (data.candidateList || []).map(o => ({
      ...o,
      label: '审批人',
      value: [],
      rules: [{ required: true, message: '审批人不能为空', trigger: 'change', type: 'array' }],
    }));
    state.dataForm.candidateList = state.defaultCandidateList;

    nextTick(() => {
      formElRef.value?.clearValidate();
    });
  }

  // 分支选择变化时更新候选人列表
  function onBranchChange(val) {
    if (!val.length) {
      state.dataForm.candidateList = state.defaultCandidateList;
      return;
    }

    let list: any[] = [];
    for (let i = 0; i < val.length; i++) {
      for (let j = 0; j < state.branchList.length; j++) {
        const o = state.branchList[j];
        if (val[i] === o.id && o.isCandidates) {
          list.push({
            nodeId: o.id,
            nodeName: o.fullName,
            isCandidates: o.isCandidates,
            hasCandidates: o.hasCandidates,
            label: '审批人',
            value: [],
            rules: [{ required: true, message: '审批人不能为空', trigger: 'change', type: 'array' }],
          });
          break;
        }
      }
    }
    state.dataForm.candidateList = [...state.defaultCandidateList, ...list];
  }

  async function handleSubmit() {
    try {
      const values = await formElRef.value?.validate();
      if (!values) return;

      // 构建候选人列表数据
      let candidateList = {};
      if (state.dataForm.candidateList.length) {
        for (let i = 0; i < state.dataForm.candidateList.length; i++) {
          candidateList[state.dataForm.candidateList[i].nodeId] = state.dataForm.candidateList[i].value;
        }
      }

      changeOkLoading(true);

      const data = {
        branchList: state.dataForm.branchList,
        candidateList,
      };

      emit('confirm', data);
      closeModal();
    } catch (error) {
      console.error('[BranchSelectModal] 验证失败:', error);
    }
  }

  function handleCancel() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  :deep(.ant-form-item) {
    margin-bottom: 16px;
  }
</style>
