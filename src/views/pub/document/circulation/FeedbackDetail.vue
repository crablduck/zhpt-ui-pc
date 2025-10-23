<template>
  <BasicModal 
    v-bind="$attrs" 
    @register="registerModal" 
    title="查看传阅反馈" 
    :width="800"
    :showOkBtn="false"
    :showCancelBtn="false"
  >
    <div class="feedback-detail">
      <Descriptions :column="2" bordered>
        <DescriptionsItem label="公文标题" :span="2">
          {{ detailData?.title }}
        </DescriptionsItem>
        <DescriptionsItem label="传阅人">
          {{ detailData?.circulator }}
        </DescriptionsItem>
        <DescriptionsItem label="传阅时间">
          {{ detailData?.circulationTime }}
        </DescriptionsItem>
        <DescriptionsItem label="反馈状态">
          <Tag :color="getFeedbackStatusColor(detailData?.feedbackStatus)">
            {{ detailData?.feedbackStatus || '未反馈' }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="反馈时间">
          {{ detailData?.feedbackTime || '暂无' }}
        </DescriptionsItem>
      </Descriptions>
      
      <Divider>反馈内容</Divider>
      
      <div class="feedback-section">
        <div v-if="detailData?.feedbackContent" class="feedback-content">
          {{ detailData.feedbackContent }}
        </div>
        <div v-else class="no-feedback">
          <Empty description="暂无反馈内容" />
        </div>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { Descriptions, DescriptionsItem, Tag, Divider, Empty } from 'ant-design-vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { getCirculationInfoApi } from '/@/api/pub/document/circulation';
  import { useMessage } from '/@/hooks/web/useMessage';
  import type { CirculationRecord } from './types';

  const detailData = ref<CirculationRecord | null>(null);
  const { createMessage } = useMessage();

  const [registerModal, { changeLoading }] = useModalInner(async (data) => {
    if (data?.id) {
      await loadDetail(data.id);
    }
  });

  async function loadDetail(id: string) {
    try {
      changeLoading(true);
      const result = await getCirculationInfoApi(id);
      if (result.code === 200) {
        detailData.value = result.data;
      } else {
        createMessage.error(result.msg || '加载反馈详情失败');
      }
    } catch (error) {
      console.error('加载反馈详情失败:', error);
      createMessage.error('加载反馈详情失败，请重试');
    } finally {
      changeLoading(false);
    }
  }

  function getFeedbackStatusColor(status?: string): string {
    const colorMap = {
      '未反馈': 'orange',
      '已反馈': 'green',
    };
    return colorMap[status || ''] || 'default';
  }
</script>

<style lang="less" scoped>
  .feedback-detail {
    .feedback-section {
      min-height: 200px;
      
      .feedback-content {
        padding: 16px;
        background: #fafafa;
        border-radius: 6px;
        line-height: 1.6;
        white-space: pre-wrap;
      }
      
      .no-feedback {
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 200px;
      }
    }
  }
</style>