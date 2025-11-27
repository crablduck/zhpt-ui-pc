<template>
  <BasicPopup v-bind="$attrs" @register="registerPopup" title="流程信息" :width="800">
    <div class="flow-info-container">
      <a-steps :current="currentStep" direction="vertical" size="small">
        <a-step
          v-for="(step, index) in flowSteps"
          :key="index"
          :title="step.title"
          :description="step.description"
          :status="step.status"
        >
          <template #icon>
            <Icon :icon="step.icon" v-if="step.icon" />
          </template>
        </a-step>
      </a-steps>
      
      <div class="flow-details" v-if="flowDetails">
        <a-descriptions title="当前节点详情" :column="2" bordered>
          <a-descriptions-item label="节点名称">{{ flowDetails.currentNode }}</a-descriptions-item>
          <a-descriptions-item label="处理人">{{ flowDetails.currentHandler }}</a-descriptions-item>
          <a-descriptions-item label="开始时间">{{ flowDetails.startTime }}</a-descriptions-item>
          <a-descriptions-item label="处理时间">{{ flowDetails.handleTime || '待处理' }}</a-descriptions-item>
          <a-descriptions-item label="处理意见" :span="2">
            {{ flowDetails.opinion || '暂无意见' }}
          </a-descriptions-item>
        </a-descriptions>
      </div>
    </div>
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { Icon } from '/@/components/Icon';
  import { getDispatchFlowInfoApi } from '../../../../api/pub/document/dispatch';

  defineOptions({ name: 'DispatchFlowInfo' });

  const currentStep = ref(0);
  const flowSteps = ref([]);
  const flowDetails = ref(null);

  const [registerPopup] = usePopupInner(async (data) => {
    try {
      const res = await getDispatchFlowInfoApi(data.record.id);
      if (res && res.code === 200) {
        const flowData = res.data;
        
        // 构建流程步骤
        flowSteps.value = flowData.steps?.map((step, index) => ({
          title: step.nodeName,
          description: `${step.handlerName} - ${step.handleTime || '待处理'}`,
          status: step.status === 'completed' ? 'finish' : 
                  step.status === 'processing' ? 'process' : 
                  step.status === 'error' ? 'error' : 'wait',
          icon: step.status === 'completed' ? 'ant-design:check-circle-outlined' :
                step.status === 'processing' ? 'ant-design:clock-circle-outlined' :
                step.status === 'error' ? 'ant-design:close-circle-outlined' : 
                'ant-design:minus-circle-outlined'
        })) || [];
        
        // 设置当前步骤
        currentStep.value = flowData.currentStepIndex || 0;
        
        // 设置当前节点详情
        flowDetails.value = {
          currentNode: flowData.currentNode,
          currentHandler: flowData.currentHandler,
          startTime: flowData.startTime,
          handleTime: flowData.handleTime,
          opinion: flowData.opinion
        };
      }
    } catch (error) {
      console.error('获取流程信息失败:', error);
    }
  });
</script>

<style lang="less" scoped>
  .flow-info-container {
    padding: 16px;
    
    .flow-details {
      margin-top: 24px;
      padding-top: 24px;
      border-top: 1px solid #f0f0f0;
    }
  }
</style>
