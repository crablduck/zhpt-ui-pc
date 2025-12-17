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
        <ADatePicker
          v-model:value="formState.signTime"
          placeholder="请选择签发时间"
          style="width: 100%"
          :show-time="{ format: 'HH:mm:ss' }"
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
    <UserSelectModal @register="registerUserSelect" @confirm="handleUserSelected" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref } from 'vue';
  import { DatePicker } from 'ant-design-vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { useModal } from '/@/components/Modal';
  import { UserOutlined } from '@ant-design/icons-vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import dayjs from 'dayjs';
  import UserSelectModal from '/@/components/FormExtraPanel/modal/UserSelectModal.vue';
  import { issuedDispatchApi } from '/@/api/pub/document/dispatch';

  const ADatePicker = DatePicker;

  interface FormState {
    docId: string; // 发文表单ID
    signUserId: string;
    signUserName: string;
    proofreadUserId: string;
    proofreadUserName: string;
    signTime: string;
    signOpinion: string;
  }

  const emit = defineEmits(['register', 'confirm', 'success']);
  const { createMessage } = useMessage();
  const formRef = ref();
  const submitLoading = ref(false);

  // 当前选择的是哪个人员字段
  const currentSelectField = ref<'signUser' | 'proofreadUser'>('signUser');

  const formState = reactive<FormState>({
    docId: '',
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

  const [registerModal, { closeModal, setModalProps }] = useModalInner((data) => {
    // 重置表单
    formState.docId = '';
    formState.signUserId = '';
    formState.signUserName = '';
    formState.proofreadUserId = '';
    formState.proofreadUserName = '';
    formState.signTime = dayjs().format('YYYY-MM-DD HH:mm:ss');
    formState.signOpinion = '';

    // 如果有传入数据，使用传入的数据（用于回显）
    if (data) {
      if (data.docId) formState.docId = data.docId;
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

    if (!formState.proofreadUserName) {
      createMessage.warning('请选择校对人');
      return;
    }

    if (!formState.docId) {
      createMessage.warning('缺少发文表单ID');
      return;
    }

    try {
      submitLoading.value = true;
      setModalProps({ confirmLoading: true });

      // 调用签发接口
      const res = await issuedDispatchApi({
        docId: formState.docId,
        issuedUser: formState.signUserName,
        issuedDate: formState.signTime,
        reviewPerson: formState.proofreadUserName,
      });

      if (res.code === 200) {
        createMessage.success('签发成功');

        // 准备返回数据
        const result = {
          docId: formState.docId,
          signUserId: formState.signUserId,
          signUserName: formState.signUserName,
          proofreadUserId: formState.proofreadUserId,
          proofreadUserName: formState.proofreadUserName,
          signTime: formState.signTime,
          signOpinion: formState.signOpinion,
        };

        // 触发确认事件和成功事件
        emit('confirm', result);
        emit('success', result);

        // 关闭弹窗
        closeModal();
      } else {
        createMessage.error(res.msg || '签发失败');
      }
    } catch (error: any) {
      console.error('签发失败:', error);
      createMessage.error(error.message || '签发失败，请重试');
    } finally {
      submitLoading.value = false;
      setModalProps({ confirmLoading: false });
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

  :deep(.ant-input[readonly]) {
    cursor: pointer;
    background-color: #fff;

    &:hover {
      border-color: #40a9ff;
    }
  }
</style>
