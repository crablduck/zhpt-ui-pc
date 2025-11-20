<template>
  <DatePicker.RangePicker
    v-bind="attrs"
    :value="dateValue"
    :show-time="showTime"
    :format="format"
    :value-format="valueFormat"
    :placeholder="placeholder"
    @change="handleChange"
  />
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import { DatePicker } from 'ant-design-vue';
  import { useAttrs } from '/@/hooks/core/useAttrs';
  import dayjs from 'dayjs';

  defineOptions({ name: 'ZhptDateTimeRange', inheritAttrs: false });
  
  const props = defineProps({
    value: { type: Array, default: () => [] },
    format: { type: String, default: 'YYYY-MM-DD' },
    valueFormat: { type: String, default: 'YYYY-MM-DD' },
    placeholder: { type: Array, default: () => ['开始日期', '结束日期'] },
    showTime: { 
      type: [Boolean, Object], 
      default: false
    },
  });

  const emit = defineEmits(['update:value', 'change']);
  const attrs: any = useAttrs({ excludeDefaultKeys: false });

  const dateValue = computed(() => {
    if (!props.value || !Array.isArray(props.value) || props.value.length === 0) {
      return undefined;
    }
    const [start, end] = props.value;
    if (!start || !end) return undefined;
    
    return [
      dayjs(start as string, props.valueFormat),
      dayjs(end as string, props.valueFormat)
    ];
  });

  function handleChange(dates: any, dateStrings: [string, string]) {
    if (!dates || dates.length === 0) {
      emit('update:value', []);
      emit('change', []);
      return;
    }
    
    const values = dateStrings || dates.map((d: any) => d ? d.format(props.valueFormat) : '');
    emit('update:value', values);
    emit('change', values);
  }
</script>
