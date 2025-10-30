<template>
  <div class="mail-container">
    <!-- 写邮件 -->
    <div v-if="mailType === 'send' || mailType === 'reply'" class="compose-container">
      <ComposeMail
        :mode="mailType === 'reply' ? 'reply' : 'compose'"
        :reply-data="replyMailData"
        @success="handleComposeSuccess"
        @cancel="handleComposeCancel" />
    </div>

    <!-- 收件箱/已发送 -->
    <template v-else>
      <!-- 左侧邮件列表 -->
      <div class="mail-sidebar">
        <MailList
          ref="mailListRef"
          :title="mailType === 'sended' ? '已发邮件列表' : '邮件列表'"
          :mail-type="mailType === 'sended' ? 'sended' : 'inbox'"
          :auto-select-first="true"
          @select="handleMailSelect" />
      </div>

      <!-- 右侧邮件详情 -->
      <div class="mail-detail">
        <div class="detail-header">
          <div class="detail-actions">
            <a-button type="primary" @click="handleCompose">
              <Icon icon="ant-design:edit-outlined" style="color: #fff" />
              写邮件
            </a-button>
            <a-button type="primary" @click="handleDelete">
              <Icon icon="ant-design:delete-outlined" style="color: #fff" />
              删除
            </a-button>
            <!-- 收件箱专属按钮 -->
            <template v-if="mailType === 'inbox'">
              <a-button type="primary" @click="handleReply">
                <Icon icon="ant-design:mail-outlined" style="color: #fff" />
                回复
              </a-button>
              <a-button type="primary" @click="handleForward">
                <Icon icon="ant-design:forward-outlined" style="color: #fff" />
                转发
              </a-button>
              <a-button v-if="selectedMail && selectedMail.isNeedReport === 1" type="primary" @click="handleFeedback">
                <Icon icon="ant-design:message-outlined" style="color: #fff" />
                反馈
              </a-button>
            </template>
            <!-- 已发送专属按钮 -->
            <template v-if="mailType === 'sended'">
              <a-button type="primary" @click="handleTrackFeedback">
                <Icon icon="ant-design:eye-outlined" style="color: #fff" />
                跟踪反馈
              </a-button>
            </template>
            <a-button type="primary" @click="handleDownloadAll">
              <Icon icon="ant-design:download-outlined" style="color: #fff" />
              打包下载附件
            </a-button>
            <a-button type="primary" @click="handleExport">
              <Icon icon="ant-design:export-outlined" style="color: #fff" />
              导出邮件列表
            </a-button>
          </div>
        </div>

        <div class="detail-content" v-if="selectedMail && !loading">
          <!-- 标题和附件 -->
          <div class="mail-title-section">
            <h1 class="mail-title">{{ selectedMail.title || selectedMail.subject }}</h1>
            <a class="toggle-info" @click="toggleInfo">
              {{ showInfo ? '隐藏信息' : '详细信息' }}
              <Icon :icon="showInfo ? 'ant-design:up-outlined' : 'ant-design:down-outlined'" />
            </a>
          </div>

          <!-- 详细信息（可折叠） -->
          <div class="mail-info" v-show="showInfo">
            <div class="info-row">
              <span class="info-label">发件人：</span>
              <span class="info-value">【{{ selectedMail.senderDeptName || selectedMail.senderDept || '' }}】{{ selectedMail.senderName }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">时间：</span>
              <span class="info-value">{{ formatFullDate(selectedMail.lastModifyTime || selectedMail.sendTime || selectedMail.creatorTime) }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">收件人：</span>
              <span class="info-value">{{ selectedMail.allReceiver || formatRecipients(selectedMail.receivers) || '-' }}</span>
            </div>
            <div class="info-row" v-if="selectedMail.ccReceivers && selectedMail.ccReceivers.length > 0">
              <span class="info-label">抄送：</span>
              <span class="info-value">{{ formatRecipients(selectedMail.ccReceivers) }}</span>
            </div>
            <div class="info-row" v-if="selectedMail.bccReceivers && selectedMail.bccReceivers.length > 0">
              <span class="info-label">密送：</span>
              <span class="info-value">{{ formatRecipients(selectedMail.bccReceivers) }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">其他：</span>
              <a-radio-group :value="formatImportance(selectedMail.importance)" disabled>
                <a-radio-button value="一般">一般</a-radio-button>
                <a-radio-button value="重要">重要</a-radio-button>
                <a-radio-button value="紧急">紧急</a-radio-button>
              </a-radio-group>
              <a-checkbox :checked="selectedMail.isNeedReport === 1" disabled style="margin-left: 12px"> 需要反馈 </a-checkbox>
            </div>
          </div>

          <!-- 附件 -->
          <div class="mail-attachments" v-if="selectedMail.attachments && selectedMail.attachments.length > 0">
            <div class="attachments-count">附件: {{ selectedMail.attachments.length }}个</div>
            <div class="attachments-list">
              <a
                v-for="(attachment, index) in selectedMail.attachments"
                :key="attachment.attachId || index"
                class="attachment-link"
                @click.prevent="handlePreviewAttachment(attachment)">
                <Icon icon="ant-design:paper-clip-outlined" />
                {{ attachment.attachOriginName }}
              </a>
            </div>
          </div>
          <div class="mail-attachments" v-else-if="selectedMail.hasAttachment === 1">
            <div class="attachments-count">附件: 0个</div>
          </div>

          <!-- 邮件内容 -->
          <div class="mail-body" v-html="selectedMail.content"></div>
        </div>

        <!-- 加载中 -->
        <div class="detail-loading" v-else-if="loading">
          <a-spin size="large" />
          <p style="margin-top: 16px; color: #8c8c8c">加载中...</p>
        </div>

        <!-- 无选中邮件的提示 -->
        <div class="detail-empty" v-else>
          <Icon icon="ant-design:mail-outlined" style="font-size: 64px; color: #d9d9d9; margin-bottom: 16px" />
          <p style="color: #8c8c8c">请从左侧选择一封邮件查看</p>
        </div>
      </div>
    </template>

    <!-- Foxit 文档编辑器 -->
    <FoxitDocEditor ref="foxitEditorRef" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { defHttp } from '/@/utils/http/axios';
  import MailList from './components/MailList.vue';
  import ComposeMail from './components/ComposeMail.vue';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import { getMailDetail, getSentMailDetail, deleteMail, type MailDetailItem } from '/@/api/pub/mail';

  const route = useRoute();
  const router = useRouter();
  const { createMessage, createConfirm } = useMessage();

  // 从路由参数获取邮件类型，默认为收件箱
  const mailType = computed(() => route.query.type || 'inbox');

  const selectedMail = ref<MailDetailItem | null>(null);
  const showInfo = ref(true);
  const loading = ref(false);

  // 邮件列表组件引用
  const mailListRef = ref();

  // Foxit 编辑器引用
  const foxitEditorRef = ref();

  // 回复邮件数据
  const replyMailData = ref<{
    senderId?: string;
    senderName?: string;
    subject?: string;
    content?: string;
  }>({});

  const formatFullDate = (dateStr: string | number) => {
    if (!dateStr) return '';

    // 处理时间戳格式
    let date: Date;
    if (typeof dateStr === 'number' || /^\d+$/.test(dateStr)) {
      const timestamp = typeof dateStr === 'number' ? dateStr : parseInt(dateStr);
      date = new Date(timestamp);
    } else {
      date = new Date(dateStr);
    }

    if (isNaN(date.getTime())) return '';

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

  // 加载邮件详情
  const loadMailDetail = async (mailId: string) => {
    loading.value = true;
    try {
      // 根据邮件类型调用不同的接口
      const apiFunc = mailType.value === 'sended' ? getSentMailDetail : getMailDetail;
      const res = await apiFunc(mailId);
      if (res.data) {
        selectedMail.value = res.data;

        // 加载收件人、抄送、密送的详细信息
        await loadRecipientDetails(res.data);

        // 选中邮件后展开信息
        showInfo.value = true;
      }
    } catch (error) {
      console.error('加载邮件详情失败:', error);
      createMessage.error('加载邮件详情失败');
    } finally {
      loading.value = false;
    }
  };

  // 加载收件人详细信息
  const loadRecipientDetails = async (mailDetail: MailDetailItem) => {
    try {
      // 收集所有需要查询的用户ID
      const userIds: string[] = [];

      if (mailDetail.receivers && mailDetail.receivers.length > 0) {
        userIds.push(...mailDetail.receivers.map(r => r.userId));
      }
      if (mailDetail.ccReceivers && mailDetail.ccReceivers.length > 0) {
        userIds.push(...mailDetail.ccReceivers.map(r => r.userId));
      }
      if (mailDetail.bccReceivers && mailDetail.bccReceivers.length > 0) {
        userIds.push(...mailDetail.bccReceivers.map(r => r.userId));
      }

      // 如果没有用户ID，直接返回
      if (userIds.length === 0) return;

      // 批量查询用户信息（这里简化处理，实际可能需要分批查询）
      // 由于接口可能不支持批量查询，我们这里先使用已有的 userName
      // 如果需要更详细的信息，可以再调用接口
    } catch (error) {
      console.error('加载收件人详情失败:', error);
    }
  };

  // 格式化收件人列表
  const formatRecipients = (recipients?: Array<{ userId: string; userName: string }>) => {
    if (!recipients || recipients.length === 0) return '';
    return recipients.map(r => r.userName).join('、');
  };

  // 格式化重要程度（将数字转换为文字）
  const formatImportance = (importance?: string | number) => {
    if (!importance) return '一般';
    const importanceNum = typeof importance === 'string' ? parseInt(importance) : importance;
    if (importanceNum === 2) return '重要';
    if (importanceNum === 3) return '紧急';
    return '一般';
  };

  // 预览附件
  const handlePreviewAttachment = (attachment: any) => {
    if (!attachment.attachPath || !attachment.attachName) {
      createMessage.error('附件路径信息缺失，无法预览');
      return;
    }

    // 拼接完整路径
    const fullPath = `${attachment.attachPath}${attachment.attachName}`;

    console.log('预览附件:', {
      attachOriginName: attachment.attachOriginName,
      attachName: attachment.attachName,
      attachPath: attachment.attachPath,
      fullPath,
    });

    // 使用 Foxit 编辑器打开（只读模式）
    foxitEditorRef.value?.open({
      disableAutoSave: true,
      mode: 'view',
      filePath: fullPath,
      name: attachment.attachOriginName || attachment.attachName,
    });
  };

  const handleMailSelect = async (mail: any) => {
    // 加载完整的邮件详情
    await loadMailDetail(mail.id);
  };

  const handleDelete = () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择要删除的邮件');
      return;
    }

    createConfirm({
      iconType: 'warning',
      title: '确认删除',
      content: `确定要删除邮件"${selectedMail.value.title || selectedMail.value.subject}"吗？`,
      onOk: async () => {
        try {
          loading.value = true;
          await deleteMail(selectedMail.value!.id);
          createMessage.success('邮件删除成功！');

          // 清空选中的邮件
          selectedMail.value = null;

          // 重新加载邮件列表
          if (mailListRef.value && typeof mailListRef.value.reload === 'function') {
            mailListRef.value.reload();
          }
        } catch (error) {
          console.error('删除邮件失败:', error);
          createMessage.error('删除邮件失败，请重试');
        } finally {
          loading.value = false;
        }
      },
    });
  };

  const handleReply = () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择要回复的邮件');
      return;
    }

    // 准备回复数据并存储到 sessionStorage
    const replyData = {
      senderId: selectedMail.value.senderId,
      senderName: selectedMail.value.senderName,
      subject: selectedMail.value.title || selectedMail.value.subject,
      content: selectedMail.value.content,
    };

    sessionStorage.setItem('mailReplyData', JSON.stringify(replyData));

    // 跳转到写邮件页面，设置为回复模式
    router.push('/pub/mail?type=reply');
  };

  const handleForward = () => {
    console.log('转发邮件');
  };

  const handleFeedback = () => {
    console.log('反馈邮件');
  };

  const handleTrackFeedback = () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择邮件');
      return;
    }
    console.log('跟踪反馈邮件:', selectedMail.value.id);
    // TODO: 实现跟踪反馈功能
  };

  // 下载单个附件
  const downloadSingleAttachment = async (attachId: string, attachOriginName: string) => {
    try {
      // 调用下载接口
      const response = await defHttp.get(
        {
          url: `/api/common/upload/${attachId}`,
          responseType: 'blob',
        },
        {
          isTransformResponse: false, // 不转换响应数据，直接返回blob
        },
      );

      // 创建下载链接
      const blob = new Blob([response], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = attachOriginName;

      // 触发下载
      document.body.appendChild(link);
      link.click();

      // 清理
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`下载附件 ${attachOriginName} 失败:`, error);
      throw error;
    }
  };

  const handleDownloadAll = async () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择邮件');
      return;
    }

    if (!selectedMail.value.attachments || selectedMail.value.attachments.length === 0) {
      createMessage.warning('该邮件没有附件');
      return;
    }

    try {
      loading.value = true;
      const attachments = selectedMail.value.attachments;

      // 依次下载所有附件
      for (let i = 0; i < attachments.length; i++) {
        const attachment = attachments[i];
        if (attachment.attachId) {
          await downloadSingleAttachment(attachment.attachId, attachment.attachOriginName);
          // 添加短暂延迟，避免同时下载太多文件
          if (i < attachments.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 300));
          }
        }
      }

      createMessage.success(`成功下载 ${attachments.length} 个附件！`);
    } catch (error) {
      console.error('下载附件失败:', error);
      createMessage.error('下载附件失败，请重试');
    } finally {
      loading.value = false;
    }
  };

  const handleExport = () => {
    console.log('导出邮件列表');
  };

  const handleComposeSuccess = () => {
    // 返回收件箱
    router.push('/pub/mail?type=inbox');
  };

  const handleComposeCancel = () => {
    // 返回收件箱
    router.push('/pub/mail?type=inbox');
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
      display: flex;
      flex-direction: column;
      gap: 8px;

      .attachment-link {
        color: #1890ff;
        text-decoration: none;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        transition: all 0.3s;
        line-height: 1.5;

        &:hover {
          color: #40a9ff;
          text-decoration: underline;
        }

        :deep(.anticon) {
          font-size: 14px;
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

  .detail-empty,
  .detail-loading {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
</style>
