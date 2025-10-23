<template>
  <div class="zhpt-flow-selector">
    <a-input-group compact>
      <a-input
        :value="flowName"
        :placeholder="placeholder || '请选择流程'"
        :disabled="disabled"
        readonly
        style="width: calc(100% - 80px)"
      />
      <a-button 
        :disabled="disabled" 
        @click="openFlowModal"
        style="width: 80px"
      >
        <i class="icon-zhpt icon-zhpt-search"></i>
        选择
      </a-button>
    </a-input-group>
    
    <!-- 流程选择弹窗 -->
    <SelectFlowModal @register="registerSelectFlowModal" @change="handleFlowSelect" />
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch } from 'vue';
import { SelectFlowModal } from '/@/components/CommonModal';
import { useModal } from '/@/components/Modal';
import { getFlowEnginePageList } from '/@/api/workFlow/flowEngine';
import { useMessage } from '/@/hooks/web/useMessage';

interface FlowItem {
  id: string;
  fullName: string;
  enCode?: string;
}

interface Props {
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
}

interface Emits {
  (e: 'update:value', value: string): void;
  (e: 'update:name', name: string): void;
  (e: 'change', value: string, item: FlowItem): void;
}

const props = withDefaults(defineProps<Props>(), {
  value: '',
  placeholder: '请选择流程',
  disabled: false,
  allowClear: true,
});

const emit = defineEmits<Emits>();

const { createMessage } = useMessage();

const flowList = ref<FlowItem[]>([]);
const flowName = ref('');

// 注册流程选择弹窗
const [registerSelectFlowModal, { openModal: openSelectFlowModal }] = useModal();

// 监听value变化，更新显示名称
watch(
  () => props.value,
  async (newValue) => {
    if (newValue && flowList.value.length === 0) {
      await loadFlowList();
    }
    updateFlowName(newValue);
  },
  { immediate: true }
);

// 加载流程列表
async function loadFlowList() {
  try {
    const res = await getFlowEnginePageList({
      currentPage: 1,
      pageSize: 100,
      sort: 'desc',
      sidx: '',
    });
    flowList.value = res.data.list || [];
  } catch (error) {
    createMessage.error('加载流程列表失败');
    console.error('加载流程列表失败:', error);
  }
}

// 更新流程名称显示
function updateFlowName(flowId: string) {
  if (!flowId) {
    flowName.value = '';
    return;
  }
  const flow = flowList.value.find(item => item.id === flowId);
  flowName.value = flow ? flow.fullName : '';
}

// 打开流程选择弹窗
async function openFlowModal() {
  if (props.disabled) return;
  
  if (flowList.value.length === 0) {
    await loadFlowList();
  }
  
  openSelectFlowModal(true, { flowList: flowList.value });
}

// 处理流程选择
function handleFlowSelect(item: FlowItem) {
  emit('update:value', item.id);
  emit('update:name', item.fullName);
  emit('change', item.id, item);
  flowName.value = item.fullName;
}

// 暴露方法供外部调用
defineExpose({
  loadFlowList,
});
</script>

<style lang="less" scoped>
.zhpt-flow-selector {
  width: 100%;
  
  .ant-input-group {
    display: flex;
    
    .ant-input {
      border-top-right-radius: 0;
      border-bottom-right-radius: 0;
    }
    
    .ant-btn {
      border-top-left-radius: 0;
      border-bottom-left-radius: 0;
      border-left: 0;
      
      i {
        margin-right: 4px;
      }
    }
  }
}
</style>