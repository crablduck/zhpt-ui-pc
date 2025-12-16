<template>
  <div class="approval-timeline">
    <div class="approval-timeline__content">
      <div class="timeline-list" v-if="props.list.length > 0">
        <div class="timeline-item" v-for="(item, index) in props.list" :key="index">
          <!-- 左侧时间线 -->
          <div class="timeline-item__line">
            <div class="timeline-dot" :class="getStatusClass(item.handleStatus)"></div>
            <div class="timeline-connector" v-if="index < props.list.length - 1"></div>
          </div>
          <!-- 右侧卡片内容 -->
          <div class="timeline-item__card">
            <!-- 第一行：节点名称 + 状态标签 -->
            <div class="card-header">
              <span class="node-name">{{ item.nodeName }}</span>
              <span class="status-tag" :class="getTagClass(item.handleStatus)">
                {{ getStatusText(item.handleStatus) }}
              </span>
            </div>
            <!-- 第二行：用户名 + 时间 + 箭头 -->
            <div class="card-info">
              <span class="user-name">{{ item.userName }}</span>
              <span class="handle-time">{{ formatTime(item.handleTime || item.creatorTime) }}</span>
              <span class="arrow-icon">›</span>
            </div>
            <!-- 第三行：审批意见 -->
            <div class="card-opinion" v-if="item.handleOpinion">
              <span class="opinion-label">审批意见:</span>
              <span class="opinion-text">{{ item.handleOpinion }}</span>
            </div>
            <!-- 签名图片 -->
            <div class="card-sign" v-if="item.signImg">
              <img :src="item.signImg" alt="签名" class="sign-img" @click="handlePreviewSign(item.signImg)" />
            </div>
          </div>
        </div>
      </div>
      <a-empty v-else description="暂无审批记录" />
    </div>
  </div>
</template>

<script lang="ts" setup>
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

  const statusList = [
    '退回',
    '同意',
    '发起',
    '撤回',
    '终止',
    '指派',
    '后加签',
    '转办',
    '变更',
    '复活',
    '前加签',
    '挂起',
    '恢复',
    '审批人为空自动通过',
    '审批人为空自动驳回',
    '审批人和发起人相同自动通过',
    '审批人审批过自动通过',
    '相邻节点审批人相同自动通过',
    '进行中',
    '委派',
    '委派人完成',
    '任务完成',
    '流程结束',
    '节点撤回',
    '不同意',
    '弃权',
    '锁定',
    '协办',
  ];

  function getStatusText(status: number): string {
    return statusList[status] || '未知';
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

  function getTagClass(status: number): string {
    const classMap: Record<number, string> = {
      0: 'tag-reject',
      1: 'tag-approve',
      2: 'tag-start',
      3: 'tag-revoke',
      4: 'tag-cancel',
      18: 'tag-processing',
      24: 'tag-reject',
    };
    return classMap[status] || 'tag-default';
  }

  function formatTime(time: string | undefined): string {
    if (!time) return '-';
    return dayjs(time).format('YYYY-MM-DD HH:mm');
  }

  function handlePreviewSign(img: string): void {
    createImgPreview({ imageList: [img] });
  }
</script>

<style lang="less" scoped>
  .approval-timeline {
    height: 100%;
    display: flex;
    flex-direction: column;
    background: #fff;

    &__content {
      flex: 1;
      overflow: auto;
      padding: 16px 12px;
    }
  }

  .timeline-list {
    display: flex;
    flex-direction: column;
  }

  .timeline-item {
    display: flex;
    position: relative;

    &__line {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 20px;
      flex-shrink: 0;
      padding-top: 18px;
    }

    &__card {
      flex: 1;
      background: #f0f7ff;
      border-radius: 8px;
      padding: 12px 16px;
      margin-left: 12px;
      margin-bottom: 12px;
    }
  }

  // 时间线圆点
  .timeline-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 2px solid #1890ff;
    background: #fff;
    flex-shrink: 0;
    z-index: 1;

    &.status-approve {
      border-color: #52c41a;
    }

    &.status-reject {
      border-color: #ff4d4f;
    }

    &.status-start {
      border-color: #1890ff;
    }

    &.status-revoke {
      border-color: #faad14;
    }

    &.status-cancel {
      border-color: #ff4d4f;
    }

    &.status-processing {
      border-color: #1890ff;
    }

    &.status-default {
      border-color: #d9d9d9;
    }
  }

  // 时间线连接线
  .timeline-connector {
    width: 2px;
    flex: 1;
    background: #d9e8f5;
    margin-top: 4px;
  }

  // 卡片头部
  .card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;

    .node-name {
      font-size: 15px;
      font-weight: 500;
      color: #333;
    }

    .status-tag {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 500;

      &.tag-start {
        background: #1890ff;
        color: #fff;
      }

      &.tag-approve {
        background: #52c41a;
        color: #fff;
      }

      &.tag-reject {
        background: #ff4d4f;
        color: #fff;
      }

      &.tag-revoke {
        background: #faad14;
        color: #fff;
      }

      &.tag-cancel {
        background: #ff4d4f;
        color: #fff;
      }

      &.tag-processing {
        background: #1890ff;
        color: #fff;
      }

      &.tag-default {
        background: #d9d9d9;
        color: #666;
      }
    }
  }

  // 卡片信息行
  .card-info {
    display: flex;
    align-items: center;
    font-size: 13px;
    color: #666;
    margin-bottom: 6px;

    .user-name {
      color: #333;
      margin-right: 12px;
    }

    .handle-time {
      color: #999;
      flex: 1;
    }

    .arrow-icon {
      font-size: 18px;
      color: #999;
      font-weight: 300;
    }
  }

  // 审批意见
  .card-opinion {
    font-size: 13px;
    margin-top: 4px;

    .opinion-label {
      color: #1890ff;
    }

    .opinion-text {
      color: #333;
    }
  }

  // 签名图片
  .card-sign {
    margin-top: 8px;

    .sign-img {
      max-width: 100px;
      max-height: 50px;
      cursor: pointer;
      border: 1px solid #e8e8e8;
      border-radius: 4px;
    }
  }
</style>
