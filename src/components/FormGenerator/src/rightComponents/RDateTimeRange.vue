<template>
  <a-form-item label="占位文本">
    <a-input 
      v-model:value="activeData.placeholder[0]" 
      :placeholder="showTimeSwitch ? '开始时间' : '开始日期'" 
      style="width: 48%; margin-right: 4%" 
    />
    <a-input 
      v-model:value="activeData.placeholder[1]" 
      :placeholder="showTimeSwitch ? '结束时间' : '结束日期'" 
      style="width: 48%" 
    />
  </a-form-item>
  <a-form-item>
    <template #label>
      时间选择
      <BasicHelp text="开启后可选择具体时间（时分秒），格式会自动调整" />
    </template>
    <a-switch v-model:checked="showTimeSwitch" @change="onShowTimeChange" />
  </a-form-item>
  <a-form-item label="显示格式">
    <a-input 
      v-model:value="activeData.format" 
      :placeholder="showTimeSwitch ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD'" 
    />
  </a-form-item>
  <a-form-item label="值格式">
    <a-input 
      v-model:value="activeData.valueFormat" 
      :placeholder="showTimeSwitch ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD'" 
    />
  </a-form-item>
  <a-form-item label="可清空">
    <a-switch v-model:checked="activeData.clearable" />
  </a-form-item>
</template>

<script lang="ts" setup>
  import { ref, watch } from 'vue';
  import { BasicHelp } from '/@/components/Basic';

  defineOptions({ inheritAttrs: false });
  const props = defineProps(['activeData']);

  const showTimeSwitch = ref(!!props.activeData.showTime);

  watch(() => props.activeData.showTime, (val) => {
    showTimeSwitch.value = !!val;
  });

  function onShowTimeChange(checked: boolean) {
    if (checked) {
      // 启用时间选择
      props.activeData.showTime = { format: 'HH:mm:ss' };
      // 自动调整格式为包含时间
      if (props.activeData.format === 'YYYY-MM-DD') {
        props.activeData.format = 'YYYY-MM-DD HH:mm:ss';
      }
      if (props.activeData.valueFormat === 'YYYY-MM-DD') {
        props.activeData.valueFormat = 'YYYY-MM-DD HH:mm:ss';
      }
      // 更新占位文本
      if (props.activeData.placeholder[0] === '开始日期') {
        props.activeData.placeholder[0] = '开始时间';
      }
      if (props.activeData.placeholder[1] === '结束日期') {
        props.activeData.placeholder[1] = '结束时间';
      }
    } else {
      // 关闭时间选择
      props.activeData.showTime = false;
      // 自动调整格式为只有日期
      if (props.activeData.format.includes('HH:mm:ss')) {
        props.activeData.format = 'YYYY-MM-DD';
      }
      if (props.activeData.valueFormat.includes('HH:mm:ss')) {
        props.activeData.valueFormat = 'YYYY-MM-DD';
      }
      // 更新占位文本
      if (props.activeData.placeholder[0] === '开始时间') {
        props.activeData.placeholder[0] = '开始日期';
      }
      if (props.activeData.placeholder[1] === '结束时间') {
        props.activeData.placeholder[1] = '结束日期';
      }
    }
  }
</script>
