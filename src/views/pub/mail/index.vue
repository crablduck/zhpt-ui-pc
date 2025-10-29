<template>
  <div class="mail-container">
    <!-- 写邮件 -->
    <div v-if="mailType === 'send'" class="compose-container">
      <ComposeMail @success="handleComposeSuccess" @cancel="handleComposeCancel" />
    </div>

    <!-- 收件箱 -->
    <template v-else>
      <!-- 左侧邮件列表 -->
      <div class="mail-sidebar">
        <MailList title="邮件列表" :auto-select-first="true" @select="handleMailSelect" />
      </div>

      <!-- 右侧邮件详情 -->
      <div class="mail-detail">
        <div class="detail-header">
          <div class="detail-actions">
            <a-button type="primary" @click="handleCompose">
              <Icon icon="ant-design:edit-outlined" />
              写邮件
            </a-button>
            <a-button type="primary" @click="handleDelete">
              <Icon icon="ant-design:delete-outlined" />
              删除
            </a-button>
            <a-button type="primary" @click="handleReply">
              <Icon icon="ant-design:reply-outlined" />
              回复
            </a-button>
            <a-button type="primary" @click="handleForward">
              <Icon icon="ant-design:forward-outlined" />
              转发
            </a-button>
            <a-button type="primary" @click="handleFeedback">
              <Icon icon="ant-design:message-outlined" />
              反馈
            </a-button>
            <a-button type="primary" @click="handleDownloadAll">
              <Icon icon="ant-design:download-outlined" />
              打包下载附件
            </a-button>
            <a-button type="primary" @click="handleExport">
              <Icon icon="ant-design:export-outlined" />
              导出邮件列表
            </a-button>
          </div>
        </div>

        <div class="detail-content" v-if="selectedMail">
          <!-- 标题和附件 -->
          <div class="mail-title-section">
            <h1 class="mail-title">{{ selectedMail.subject }}</h1>
            <a class="toggle-info" @click="toggleInfo">
              {{ showInfo ? '隐藏信息' : '详细信息' }}
              <Icon :icon="showInfo ? 'ant-design:up-outlined' : 'ant-design:down-outlined'" />
            </a>
          </div>

          <!-- 详细信息（可折叠） -->
          <div class="mail-info" v-show="showInfo">
            <div class="info-row">
              <span class="info-label">发件人：</span>
              <span class="info-value">{{ selectedMail.senderName }}({{ selectedMail.senderId }}#{{ selectedMail.senderDept }})</span>
            </div>
            <div class="info-row">
              <span class="info-label">时间：</span>
              <span class="info-value">{{ formatFullDate(selectedMail.sendTime) }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">收件人：</span>
              <span class="info-value">{{ selectedMail.recipients }}</span>
            </div>
            <div class="info-row" v-if="selectedMail.cc">
              <span class="info-label">抄送：</span>
              <span class="info-value">{{ selectedMail.cc }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">其他：</span>
              <a-radio-group v-model:value="selectedMail.importance" disabled>
                <a-radio-button value="一般">一般</a-radio-button>
                <a-radio-button value="重要">重要</a-radio-button>
                <a-radio-button value="紧急">紧急</a-radio-button>
              </a-radio-group>
              <a-checkbox v-model:checked="selectedMail.needFeedback" disabled style="margin-left: 12px"> 需要反馈 </a-checkbox>
            </div>
          </div>

          <!-- 附件 -->
          <div class="mail-attachments" v-if="selectedMail.attachments && selectedMail.attachments.length > 0">
            <div class="attachments-count">附件: {{ selectedMail.attachments.length }}个</div>
            <div class="attachments-list">
              <a v-for="(attachment, index) in selectedMail.attachments" :key="index" :href="attachment.url" class="attachment-link" target="_blank">
                <Icon icon="ant-design:download-outlined" />
                {{ attachment.name }}
                <span v-if="index < selectedMail.attachments.length - 1"> | </span>
              </a>
            </div>
          </div>

          <!-- 邮件内容 -->
          <div class="mail-body" v-html="selectedMail.content"></div>
        </div>

        <!-- 无选中邮件的提示 -->
        <div class="detail-empty" v-else>
          <Icon icon="ant-design:mail-outlined" style="font-size: 64px; color: #d9d9d9; margin-bottom: 16px" />
          <p style="color: #8c8c8c">请从左侧选择一封邮件查看</p>
        </div>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import { Icon } from '/@/components/Icon';
  import MailList from './components/MailList.vue';
  import ComposeMail from './components/ComposeMail.vue';
  import type { MailItem } from '/@/api/pub/mail';

  const route = useRoute();
  const router = useRouter();

  // 从路由参数获取邮件类型，默认为收件箱
  const mailType = computed(() => route.query.type || 'inbox');

  const selectedMail = ref<MailItem | null>(null);
  const showInfo = ref(true);

  const formatFullDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const toggleInfo = () => {
    showInfo.value = !showInfo.value;
  };

  const handleMailSelect = (mail: MailItem) => {
    selectedMail.value = mail;
    // 选中邮件后展开信息
    showInfo.value = true;
  };

  const handleDelete = () => {
    console.log('删除邮件');
  };

  const handleReply = () => {
    console.log('回复邮件');
  };

  const handleForward = () => {
    console.log('转发邮件');
  };

  const handleFeedback = () => {
    console.log('反馈邮件');
  };

  const handleDownloadAll = () => {
    console.log('打包下载附件');
  };

  const handleExport = () => {
    console.log('导出邮件列表');
  };

  const handleComposeSuccess = () => {
    console.log('写邮件成功');
  };

  const handleComposeCancel = () => {
    console.log('取消写邮件');
  };

  const handleCompose = () => {
    // 跳转到写邮件页面
    router.push('/pub/mail?type=send');
  };
</script>

<style lang="less" scoped>
  .mail-container {
    display: flex;
    height: calc(100vh - 48px);
    gap: 16px;
    padding: 16px;
    background: #f5f5f5;
  }

  .compose-container {
    width: 100%;
    height: 100%;
  }

  .mail-sidebar {
    width: 300px;
    height: 100%;
  }

  .mail-detail {
    flex: 1;
    height: 100%;
    background: #fff;
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .detail-header {
    padding: 16px;
    border-bottom: 1px solid #f0f0f0;
    background: #fff;

    .detail-actions {
      display: flex;
      gap: 8px;

      :deep(.ant-btn) {
        display: flex;
        align-items: center;
        gap: 4px;
      }
    }
  }

  .detail-content {
    flex: 1;
    overflow: auto;
    padding: 20px;
  }

  .mail-title-section {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;

    .mail-title {
      font-size: 20px;
      font-weight: 600;
      color: #262626;
      margin: 0;
    }

    .toggle-info {
      color: #1890ff;
      cursor: pointer;
      font-size: 14px;
      display: flex;
      align-items: center;
      gap: 4px;

      &:hover {
        color: #40a9ff;
      }
    }
  }

  .mail-info {
    margin-bottom: 16px;
    padding: 16px;
    background: #fafafa;
    border-radius: 4px;

    .info-row {
      margin-bottom: 8px;
      font-size: 14px;
      line-height: 24px;

      &:last-child {
        margin-bottom: 0;
      }

      .info-label {
        color: #8c8c8c;
        margin-right: 8px;
      }

      .info-value {
        color: #262626;
      }
    }
  }

  .mail-attachments {
    margin-bottom: 16px;
    padding: 16px;
    background: #fafafa;
    border-radius: 4px;

    .attachments-count {
      font-size: 14px;
      font-weight: 500;
      color: #262626;
      margin-bottom: 8px;
    }

    .attachments-list {
      font-size: 14px;
      color: #1890ff;

      .attachment-link {
        color: #1890ff;
        text-decoration: none;
        margin-right: 8px;

        &:hover {
          color: #40a9ff;
          text-decoration: underline;
        }
      }
    }
  }

  .mail-body {
    font-size: 14px;
    line-height: 1.8;
    color: #262626;
    padding: 16px;
    background: #fafafa;
    border-radius: 4px;

    :deep(ol),
    :deep(ul) {
      padding-left: 24px;
      margin: 8px 0;
    }

    :deep(li) {
      margin-bottom: 4px;
    }

    :deep(p) {
      margin: 8px 0;
    }
  }

  .detail-empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
</style>
