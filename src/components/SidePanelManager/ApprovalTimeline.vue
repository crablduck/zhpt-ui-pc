<template>
  <div class="approval-timeline">
    <div class="approval-timeline__header">
      <span class="approval-timeline__title">审批意见</span>
      <a-tooltip title="全屏查看">
        <a-button type="text" size="small" @click="handleFullscreen">
          <template #icon>
            <FullscreenOutlined />
          </template>
        </a-button>
      </a-tooltip>
    </div>
    <div class="approval-timeline__content">
      <a-timeline mode="left" v-if="props.list.length > 0">
        <a-timeline-item
          v-for="(item, index) in props.list"
          :key="index"
          :color="getStatusColor(item.handleStatus)"
        >
          <template #dot>
            <div class="timeline-dot" :class="getStatusClass(item.handleStatus)"></div>
          </template>
          <div class="timeline-item">
            <div class="timeline-item__header">
              <span class="timeline-item__node">{{ item.nodeName }}</span>
              <a-tag :color="getTagColor(item.handleStatus)" size="small">
                {{ getStatusText(item.handleStatus) }}
              </a-tag>
            </div>
            <div class="timeline-item__user">
              <span class="user-name">{{ item.userName }}</span>
              <span class="user-time">{{ formatTime(item.handleTime || item.creatorTime) }}</span>
            </div>
            <div class="timeline-item__opinion" v-if="item.handleOpinion">
              <span class="opinion-label">办理意见：</span>
              <span class="opinion-text">{{ item.handleOpinion }}</span>
            </div>
            <div class="timeline-item__sign" v-if="item.signImg">
              <img :src="item.signImg" alt="签名" class="sign-img" @click="handlePreviewSign(item.signImg)" />
            </div>
          </div>
        </a-timeline-item>
      </a-timeline>
      <a-empty v-else description="暂无审批记录" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import { FullscreenOutlined } from '@ant-design/icons-vue';
import dayjs from 'dayjs';
import { createImgPreview } from '/@/components/Preview/index';

interface RecordItem {
  nodeName: string;
  userName: string;
  handleStatus: number;
  handleTime?: string;
  creatorTime?: string;
  handleOpinion?: string;
  signImg?: string;
  operatorId?: string;
}

const props = defineProps<{
  list: RecordItem[];
}>();

const emit = defineEmits<{
  (e: 'fullscreen'): void;
}>();

const statusList = [
  '退回', '同意', '发起', '撤回', '终止', '指派', '后加签', '转办', '变更', '复活', '前加签', '挂起',
  '恢复', '审批人为空自动通过',
  '审批人为空自动驳回', '审批人和发起人相同自动通过', '审批人审批过自动通过',
  '相邻节点审批人相同自动通过', '进行中', '委派',
  '委派人完成', '任务完成', '流程结束', '节点撤回', '不同意', '弃权', '锁定', '协办'
];

function getStatusText(status: number): string {
  return statusList[status] || '未知';
}

function getStatusColor(status: number): string {
  // 0-退回, 1-同意, 2-发起, 3-撤回, 4-终止, 5-指派...
  const colorMap: Record<number, string> = {
    0: 'red',      // 退回
    1: 'green',    // 同意
    2: 'blue',     // 发起
    3: 'orange',   // 撤回
    4: 'red',      // 终止
    5: 'cyan',     // 指派
    6: 'green',    // 后加签
    7: 'blue',     // 转办
    18: 'processing', // 进行中
    24: 'red',     // 不同意
  };
  return colorMap[status] || 'gray';
}

function getTagColor(status: number): string {
  const colorMap: Record<number, string> = {
    0: 'error',      // 退回
    1: 'success',    // 同意
    2: 'processing', // 发起
    3: 'warning',    // 撤回
    4: 'error',      // 终止
    18: 'processing', // 进行中
    24: 'error',     // 不同意
  };
  return colorMap[status] || 'default';
}

function getStatusClass(status: number): string {
  const classMap: Record<number, string> = {
    0: 'status-reject',
    1: 'status-approve',
    2: 'status-start',
    3: 'status-revoke',
    4: 'status-cancel',
    18: 'status-processing',
    24: 'status-reject',
  };
  return classMap[status] || 'status-default';
}

function formatTime(time: string | undefined): string {
  if (!time) return '-';
  return dayjs(time).format('YYYY-MM-DD HH:mm');
}

function handlePreviewSign(img: string): void {
  createImgPreview({ imageList: [img] });
}

function handleFullscreen(): void {
  emit('fullscreen');
}
</script>

<style lang="less" scoped>
.approval-timeline {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid #f0f0f0;
    flex-shrink: 0;
  }

  &__title {
    font-size: 14px;
    font-weight: 500;
    color: #333;
  }

  &__content {
    flex: 1;
    overflow: auto;
    padding: 16px;
  }
}

.timeline-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid #1890ff;
  background: #fff;

  &.status-approve {
    border-color: #52c41a;
    background: #52c41a;
  }

  &.status-reject {
    border-color: #ff4d4f;
    background: #ff4d4f;
  }

  &.status-start {
    border-color: #1890ff;
    background: #1890ff;
  }

  &.status-revoke {
    border-color: #faad14;
    background: #faad14;
  }

  &.status-cancel {
    border-color: #ff4d4f;
    background: #ff4d4f;
  }

  &.status-processing {
    border-color: #1890ff;
    background: #fff;
  }

  &.status-default {
    border-color: #d9d9d9;
    background: #fff;
  }
}

.timeline-item {
  padding-bottom: 8px;

  &__header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }

  &__node {
    font-weight: 500;
    font-size: 14px;
    color: #333;
  }

  &__user {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 12px;
    color: #666;
    margin-bottom: 4px;

    .user-name {
      color: #333;
    }

    .user-time {
      color: #999;
    }
  }

  &__opinion {
    font-size: 12px;
    color: #666;
    margin-top: 4px;
    padding: 8px;
    background: #f5f5f5;
    border-radius: 4px;

    .opinion-label {
      color: #999;
    }

    .opinion-text {
      color: #333;
    }
  }

  &__sign {
    margin-top: 8px;

    .sign-img {
      max-width: 100px;
      max-height: 50px;
      cursor: pointer;
      border: 1px solid #f0f0f0;
      border-radius: 4px;
    }
  }
}

:deep(.ant-timeline-item-tail) {
  border-left: 2px solid #e8e8e8;
}

:deep(.ant-timeline-item-head) {
  background: transparent;
}
</style>
