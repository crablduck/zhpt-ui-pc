<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="zhpt-content-wrapper-content">
        <BasicForm @register="registerForm" @submit="handleSubmit" />
        <div class="form-notes">
          <div class="note-item">1、"是否开启"为"是"时根据下面的时间配置开启考勤上报期限限制,"否"时不限制,下面的日期也不起作用;</div>
          <div class="note-item">2、限制时间范围为本月的日期号到下月的日期号,如:本月25-下月10。</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getTimeConfig, updateTimeConfig } from '/@/api/hr/attendance';

  const { createMessage } = useMessage();

  const formSchemas: FormSchema[] = [
    {
      field: 'enable',
      label: '是否开启',
      component: 'Radio',
      componentProps: {
        options: [
          { fullName: '是', id: 1 },
          { fullName: '否', id: 0 },
        ],
      },
      required: true,
    },
    {
      field: 'startTimeType',
      label: '开始时间类型',
      component: 'Radio',
      componentProps: {
        options: [
          { fullName: '本月', id: 1 },
          { fullName: '下月', id: 2 },
        ],
      },
      required: true,
    },
    {
      field: 'startTimeDay',
      label: '开始时间日期',
      component: 'InputNumber',
      componentProps: {
        min: 1,
        max: 31,
        placeholder: '请输入1-31之间的数字',
      },
      required: true,
    },
    {
      field: 'endTimeType',
      label: '结束时间类型',
      component: 'Radio',
      componentProps: {
        options: [
          { fullName: '本月', id: 1 },
          { fullName: '下月', id: 2 },
        ],
      },
      required: true,
    },
    {
      field: 'endTimeDay',
      label: '结束时间日期',
      component: 'InputNumber',
      componentProps: {
        min: 1,
        max: 31,
        placeholder: '请输入1-31之间的数字',
      },
      required: true,
    },
  ];

  const [registerForm, { setFieldsValue, validate, resetFields }] = useForm({
    labelWidth: 120,
    schemas: formSchemas,
    showActionButtonGroup: true,
    showResetButton: false,
    submitButtonOptions: {
      text: '保存',
    },
    baseColProps: { span: 24 },
  });

  // 加载数据
  async function loadData() {
    try {
      const res = await getTimeConfig();
      const data = res.data || {};
      setFieldsValue({
        enable: data.enable !== undefined ? Number(data.enable) : 0,
        startTimeType: data.startTimeType !== undefined ? Number(data.startTimeType) : 1,
        startTimeDay: data.startTimeDay !== undefined ? Number(data.startTimeDay) : 1,
        endTimeType: data.endTimeType !== undefined ? Number(data.endTimeType) : 1,
        endTimeDay: data.endTimeDay !== undefined ? Number(data.endTimeDay) : 1,
      });
    } catch (error) {
      console.error('加载数据失败:', error);
      createMessage.error('加载数据失败');
    }
  }

  // 提交表单
  async function handleSubmit() {
    try {
      const values = await validate();
      if (!values) return;

      const params = {
        enable: Number(values.enable),
        startTimeType: Number(values.startTimeType),
        startTimeDay: Number(values.startTimeDay),
        endTimeType: Number(values.endTimeType),
        endTimeDay: Number(values.endTimeDay),
      };

      await updateTimeConfig(params);
      createMessage.success('保存成功！');
    } catch (error) {
      console.error('保存失败:', error);
      createMessage.error('保存失败，请重试');
    }
  }

  onMounted(() => {
    loadData();
  });
</script>

<style lang="less" scoped>
  .form-notes {
    margin-top: 24px;
    padding: 16px;
    background: #fff;

    .note-item {
      color: #ff4d4f;
      font-size: 14px;
      line-height: 1.8;
      margin-bottom: 8px;

      &:last-child {
        margin-bottom: 0;
      }
    }
  }
</style>
