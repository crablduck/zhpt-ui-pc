<template>
  <BasicModal 
    v-bind="$attrs" 
    @register="registerModal" 
    title="查看传阅详情" 
    :width="800"
    :showOkBtn="false"
    :showCancelBtn="false"
  >
    <div class="circulation-detail">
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
        <DescriptionsItem label="传阅状态">
          <Tag :color="getStatusColor(detailData?.circulationStatus)">
            {{ detailData?.circulationStatus }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="是否需要反馈">
          {{ detailData?.needFeedback ? '是' : '否' }}
        </DescriptionsItem>
        <DescriptionsItem label="创建时间">
          {{ detailData?.createTime }}
        </DescriptionsItem>
        <DescriptionsItem label="更新时间">
          {{ detailData?.updateTime }}
        </DescriptionsItem>
      </Descriptions>
      
      <Divider>传阅内容</Divider>
      
      <div class="content-section">
        <div v-if="detailData?.content" class="content-text">
          {{ detailData.content }}
        </div>
        <div v-else class="no-content">
          <Empty description="暂无传阅内容" />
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
        createMessage.error(result.msg || '加载传阅详情失败');
      }
    } catch (error) {
      console.error('加载传阅详情失败:', error);
      createMessage.error('加载传阅详情失败，请重试');
    } finally {
      changeLoading(false);
    }
  }

  function getStatusColor(status?: string): string {
    const colorMap = {
      '待阅': 'orange',
      '已阅': 'blue',
      '已完成': 'green',
    };
    return colorMap[status || ''] || 'default';
  }
</script>

<style lang="less" scoped>
  .circulation-detail {
    .content-section {
      min-height: 200px;
      
      .content-text {
        padding: 16px;
        background: #fafafa;
        border-radius: 6px;
        line-height: 1.6;
        white-space: pre-wrap;
      }
      
      .no-content {
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 200px;
      }
    }
  }
</style>