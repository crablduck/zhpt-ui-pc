<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="审核意见" width="700px">
    <div class="review-opinion-wrapper">
      <div class="opinion-list">
        <div 
          v-for="(item, index) in opinionList" 
          :key="index" 
          class="opinion-item">
          <div class="opinion-header">
            <span class="step-name">{{ item.stepName }}</span>
            <span class="status-label" :class="getStatusClass(item.status)">{{ item.statusText }}</span>
          </div>
          <div class="opinion-content">
            <div class="opinion-text">{{ item.opinion }}</div>
            <div class="opinion-meta">
              <span class="reviewer">{{ item.reviewer }}</span>
              <span class="review-time">{{ item.reviewTime }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    <template #footer>
      <a-button type="primary" @click="handleClose">关闭</a-button>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';

  defineOptions({ name: 'ReviewOpinionModal' });

  const emit = defineEmits(['register']);

  const opinionList = ref<any[]>([]);

  const [registerModal, { closeModal }] = useModalInner((data) => {
    // 接收传入的数据
    const record = data?.record || null;
    console.log('审核意见弹窗数据:', data);

    // 加载审核意见数据
    loadOpinionData(record);
  });

  // 加载审核意见数据
  function loadOpinionData(record: any) {
    // TODO: 调用实际接口获取数据
    // 这里使用模拟数据
    opinionList.value = [
      {
        stepName: '科室考评组办理',
        statusText: '发送科主任申核',
        status: 'completed',
        opinion: '已完成所有人员评分，请科主任申核',
        reviewer: 'XXX',
        reviewTime: '2025-11-18 15:46:00'
      },
      {
        stepName: '科主任申核',
        statusText: '发送给人事科申核',
        status: 'completed',
        opinion: '请人事科申核',
        reviewer: 'XXX',
        reviewTime: '2025-11-18 15:46:00'
      },
      {
        stepName: '人事科申核',
        statusText: '退回',
        status: 'rejected',
        opinion: '请科主任再次核对XX人员年度评分，再次提交',
        reviewer: 'XXX',
        reviewTime: '2025-11-18 15:46:00'
      },
      {
        stepName: '科主任申核',
        statusText: '发送给人事科申核',
        status: 'completed',
        opinion: '已经对XX人员重新评分，请人事科再次申核',
        reviewer: 'XXX',
        reviewTime: '2025-11-18 15:46:00'
      },
      {
        stepName: '人事科申核',
        statusText: '归档',
        status: 'archived',
        opinion: '同意XX科室年度考评结果，已归档处理',
        reviewer: 'XXX',
        reviewTime: '2025-11-18 15:46:00'
      }
    ];
  }

  // 获取状态样式类
  function getStatusClass(status: string) {
    switch (status) {
      case 'completed':
        return 'status-completed';
      case 'rejected':
        return 'status-rejected';
      case 'archived':
        return 'status-archived';
      default:
        return 'status-default';
    }
  }

  function handleClose() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  .review-opinion-wrapper {
    min-height: 400px;
    max-height: 500px;
    overflow-y: auto;
    padding: 16px 0;

    .opinion-list {
      .opinion-item {
        margin-bottom: 24px;
        padding-bottom: 20px;
        border-bottom: 1px solid #f0f0f0;

        &:last-child {
          margin-bottom: 0;
          border-bottom: none;
        }

        .opinion-header {
          display: flex;
          align-items: center;
          margin-bottom: 12px;

          .step-name {
            font-weight: 600;
            font-size: 14px;
            color: #333;
            margin-right: 8px;
          }

          .status-label {
            font-size: 12px;
            padding: 2px 8px;
            border-radius: 4px;
            font-weight: 500;

            &.status-completed {
              background-color: #f6ffed;
              color: #52c41a;
              border: 1px solid #b7eb8f;
            }

            &.status-rejected {
              background-color: #fff2e8;
              color: #fa8c16;
              border: 1px solid #ffd591;
            }

            &.status-archived {
              background-color: #e6f7ff;
              color: #1890ff;
              border: 1px solid #91d5ff;
            }

            &.status-default {
              background-color: #fafafa;
              color: #666;
              border: 1px solid #d9d9d9;
            }
          }
        }

        .opinion-content {
          padding-left: 16px;
          border-left: 3px solid #f0f0f0;

          .opinion-text {
            font-size: 14px;
            color: #333;
            line-height: 1.6;
            margin-bottom: 8px;
          }

          .opinion-meta {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 12px;
            color: #999;

            .reviewer {
              font-weight: 500;
            }

            .review-time {
              font-family: 'Courier New', monospace;
            }
          }
        }
      }
    }
  }
</style>
