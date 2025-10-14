<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="公告置顶优先级管理"
    :width="600"
    @ok="handleSubmit"
  >
    <a-form :label-col="{ style: { width: '100px' } }">
      <a-form-item label="标题">
        <a-input v-model:value="formState.title" disabled />
      </a-form-item>
      
      <a-form-item label="是否置顶">
        <a-checkbox v-model:checked="formState.isTop" />
      </a-form-item>
      
      <a-form-item label="置顶期限">
        <ZhptDatePicker
          v-model:value="formState.topDeadline"
          format="YYYY/MM/DD H:mm:ss"
          placeholder="请选择置顶期限"
          style="width: 100%;"
        />
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { ZhptDatePicker } from '/@/components/Zhpt';
  import { useMessage } from '/@/hooks/web/useMessage';
  import dayjs from 'dayjs';
  import { setAnnouncementTopApi } from '/@/api/system/announcement';

  defineOptions({ name: 'AnnouncementTopManage' });

  const emit = defineEmits(['success', 'register']);
  const { createMessage } = useMessage();

  interface FormState {
    id: string;
    title: string;
    isTop: boolean;
    topDeadline: string;
  }

  const formState = reactive<FormState>({
    id: '',
    title: '',
    isTop: true,
    topDeadline: '',
  });

  const [registerModal, { closeModal }] = useModalInner((data) => {
    formState.id = data.id;
    formState.title = data.title;
    formState.isTop = true;
    // 清空置顶期限，让用户选择
    formState.topDeadline = '';
  });

  async function handleSubmit() {
    try {
      if (!formState.topDeadline) {
        createMessage.warning('请选择置顶期限');
        return;
      }

      // 调用设置置顶API
      const res = await setAnnouncementTopApi({
        ids: [formState.id],
        topFlag: formState.isTop ? 0 : 1,
        topExpireTime: formState.topDeadline
      });

      createMessage.success(res.msg);
      closeModal();
      emit('success');
    } catch (error) {
      createMessage.error('操作失败');
    }
  }
</script>

