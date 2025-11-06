<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="公告置顶优先级管理"
    :width="600"
    @ok="handleSubmit"
    cancelText="取消"
    okText="确定"
  >
    <a-form :label-col="{ style: { width: '100px' } }">
      <a-form-item label="标题">
        <a-input v-model:value="formState.title" disabled />
      </a-form-item>
      
      <a-form-item label="是否置顶">
        <a-checkbox v-model:checked="formState.isTop" />
      </a-form-item>
      
      <a-form-item label="置顶期限" v-if="formState.isTop">
        <ZhptDatePicker
          v-model:value="formState.topExpireDate"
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
  import { setAnnouncementTopApi } from '../../../api/pub/announcement/announcement';

  defineOptions({ name: 'AnnouncementTopManage' });

  const emit = defineEmits(['success', 'register']);
  const { createMessage } = useMessage();

  interface FormState {
    id: string;
    title: string;
    isTop: boolean;
    topExpireDate: string;
  }

  const formState = reactive<FormState>({
    id: '',
    title: '',
    isTop: true,
    topExpireDate: '',
  });

  const [registerModal, { closeModal }] = useModalInner((data) => {
    formState.id = data.id;
    formState.title = data.title;
    // 根据传入的数据设置是否置顶
    formState.isTop = data.isTop !== undefined ? data.isTop : true;
    // 清空置顶期限，让用户选择
    formState.topExpireDate = data.topExpireDate;
  });

  async function handleSubmit() {
    try {
      // 如果选择置顶但没有设置期限，则提示
      if (formState.isTop && !formState.topExpireDate) {
        createMessage.warning('请选择置顶期限');
        return;
      }

      // 调用设置置顶API
      const res = await setAnnouncementTopApi(
        formState.id, 
        formState.isTop, 
        formState.isTop ? formState.topExpireDate : ''
      );

      createMessage.success(res.msg || '操作成功');
      closeModal();
      emit('success');
    } catch (error) {
      createMessage.error('操作失败');
    }
  }
</script>

