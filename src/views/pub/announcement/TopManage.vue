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
          :disabledDate="disabledDate"
          :disabledTime="disabledTime"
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

  // 禁用当前日期之前的日期
  const disabledDate = (current: any) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return current && current < today;
  };

  // 只有选择今天时，才禁用当前时间之前的时间（精确到秒）
  const disabledTime = (current: any) => {
    if (!current) return {};
    
    const now = new Date();
    const selectedDate = new Date(current);
    const isToday = selectedDate.getFullYear() === now.getFullYear() &&
                   selectedDate.getMonth() === now.getMonth() &&
                   selectedDate.getDate() === now.getDate();
    
    // 如果不是今天，不禁用任何时间
    if (!isToday) return {};
    
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentSecond = now.getSeconds();
    
    return {
      disabledHours: () => {
        const hours: number[] = [];
        for (let i = 0; i < currentHour; i++) {
          hours.push(i);
        }
        return hours;
      },
      disabledMinutes: (selectedHour: number) => {
        if (selectedHour < currentHour) {
          return Array.from({ length: 60 }, (_, i) => i);
        }
        if (selectedHour === currentHour) {
          const minutes: number[] = [];
          for (let i = 0; i < currentMinute; i++) {
            minutes.push(i);
          }
          return minutes;
        }
        return [];
      },
      disabledSeconds: (selectedHour: number, selectedMinute: number) => {
        if (selectedHour < currentHour) {
          return Array.from({ length: 60 }, (_, i) => i);
        }
        if (selectedHour === currentHour && selectedMinute < currentMinute) {
          return Array.from({ length: 60 }, (_, i) => i);
        }
        if (selectedHour === currentHour && selectedMinute === currentMinute) {
          const seconds: number[] = [];
          for (let i = 0; i <= currentSecond; i++) {
            seconds.push(i);
          }
          return seconds;
        }
        return [];
      },
    };
  };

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

