<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="院领导签发"
    :width="500"
    @ok="handleSubmit"
    @cancel="handleCancel">
    <a-form :model="formState" :label-col="{ style: { width: '100px' } }" :rules="formRules" ref="formRef">
      <a-form-item label="签发人" name="signUser" required>
        <a-input 
          v-model:value="formState.signUserName" 
          placeholder="请选择签发人"
          readonly
          @click="handleSelectSignUser"
        >
          <template #suffix>
            <UserOutlined style="cursor: pointer;" @click="handleSelectSignUser" />
          </template>
        </a-input>
      </a-form-item>

      <a-form-item label="校对人" name="proofreadUser">
        <a-input 
          v-model:value="formState.proofreadUserName" 
          placeholder="请选择校对人"
          readonly
          @click="handleSelectProofreadUser"
        >
          <template #suffix>
            <UserOutlined style="cursor: pointer;" @click="handleSelectProofreadUser" />
          </template>
        </a-input>
      </a-form-item>

      <a-form-item label="签发时间" name="signTime" required>
        <a-date-picker 
          v-model:value="formState.signTime" 
          placeholder="请选择签发时间"
          style="width: 100%"
          show-time
          format="YYYY-MM-DD HH:mm:ss"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </a-form-item>

      <a-form-item label="签发意见" name="signOpinion">
        <a-textarea 
          v-model:value="formState.signOpinion" 
          placeholder="请输入签发意见（选填）"
          :rows="3"
        />
      </a-form-item>
    </a-form>

    <!-- 人员选择弹窗 -->
    <UserSelectModal @register="registerUserSelect" @select="handleUserSelected" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { useModal } from '/@/components/Modal';
  import { UserOutlined } from '@ant-design/icons-vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import dayjs from 'dayjs';
  import UserSelectModal from '/@/components/FormExtraPanel/modal/UserSelectModal.vue';

  interface FormState {
    signUserId: string;
    signUserName: string;
    proofreadUserId: string;
    proofreadUserName: string;
    signTime: string;
    signOpinion: string;
  }

  const emit = defineEmits(['register', 'confirm']);
  const { createMessage } = useMessage();
  const formRef = ref();

  // 当前选择的是哪个人员字段
  const currentSelectField = ref<'signUser' | 'proofreadUser'>('signUser');

  const formState = reactive<FormState>({
    signUserId: '',
    signUserName: '',
    proofreadUserId: '',
    proofreadUserName: '',
    signTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    signOpinion: '',
  });

  const formRules = {
    signUser: [{ required: true, message: '请选择签发人' }],
    signTime: [{ required: true, message: '请选择签发时间' }],
  };

  const [registerUserSelect, { openModal: openUserSelectModal }] = useModal();

  const [registerModal, { closeModal }] = useModalInner((data) => {
    // 重置表单
    formState.signUserId = '';
    formState.signUserName = '';
    formState.proofreadUserId = '';
    formState.proofreadUserName = '';
    formState.signTime = dayjs().format('YYYY-MM-DD HH:mm:ss');
    formState.signOpinion = '';

    // 如果有传入数据，使用传入的数据（用于回显）
    if (data) {
      if (data.signUserId) formState.signUserId = data.signUserId;
      if (data.signUserName) formState.signUserName = data.signUserName;
      if (data.proofreadUserId) formState.proofreadUserId = data.proofreadUserId;
      if (data.proofreadUserName) formState.proofreadUserName = data.proofreadUserName;
      if (data.signTime) formState.signTime = data.signTime;
      if (data.signOpinion) formState.signOpinion = data.signOpinion;
    }
  });

  // 选择签发人
  function handleSelectSignUser() {
    currentSelectField.value = 'signUser';
    openUserSelectModal(true, {
      multiple: false,
      title: '选择签发人',
    });
  }

  // 选择校对人
  function handleSelectProofreadUser() {
    currentSelectField.value = 'proofreadUser';
    openUserSelectModal(true, {
      multiple: false,
      title: '选择校对人',
    });
  }

  // 人员选择回调
  function handleUserSelected(users: any[]) {
    if (!users || users.length === 0) return;

    const user = users[0];
    if (currentSelectField.value === 'signUser') {
      formState.signUserId = user.id || user.userId;
      formState.signUserName = user.fullName || user.realName || user.userName;
    } else if (currentSelectField.value === 'proofreadUser') {
      formState.proofreadUserId = user.id || user.userId;
      formState.proofreadUserName = user.fullName || user.realName || user.userName;
    }
  }

  async function handleSubmit() {
    // 验证必填项
    if (!formState.signUserName) {
      createMessage.warning('请选择签发人');
      return;
    }

    if (!formState.signTime) {
      createMessage.warning('请选择签发时间');
      return;
    }

    // 准备返回数据
    const result = {
      signUserId: formState.signUserId,
      signUserName: formState.signUserName,
      proofreadUserId: formState.proofreadUserId,
      proofreadUserName: formState.proofreadUserName,
      signTime: formState.signTime,
      signOpinion: formState.signOpinion,
    };

    // 触发确认事件
    emit('confirm', result);
    
    // 关闭弹窗
    closeModal();
  }

  function handleCancel() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  :deep(.ant-form-item) {
    margin-bottom: 16px;
  }

  :deep(.ant-input[readonly]) {
    cursor: pointer;
    background-color: #fff;

    &:hover {
      border-color: #40a9ff;
    }
  }
</style>
