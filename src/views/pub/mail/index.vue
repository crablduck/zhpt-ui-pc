<template>
  <div class="mail-container">
    <!-- 写邮件 -->
    <div v-if="mailType === 'send' || mailType === 'reply' || mailType === 'forward' || mailType === 'edit-draft'" class="compose-container">
      <ComposeMail
        :mode="mailType === 'reply' ? 'reply' : mailType === 'forward' ? 'forward' : mailType === 'edit-draft' ? 'edit-draft' : 'compose'"
        :reply-data="replyMailData"
        @success="handleComposeSuccess"
        @cancel="handleComposeCancel" />
    </div>

    <!-- 收件箱/已发送 -->
    <template v-else>
      <!-- 左侧邮件列表 -->
      <div class="mail-sidebar" :class="{ 'with-tabs': mailType === 'deleted' }">
        <!-- 已删除邮件的标签页 -->
        <div v-if="mailType === 'deleted'" class="deleted-tabs-wrapper">
          <a-tabs v-model:activeKey="deletedActiveTab" @change="handleDeletedTabChange">
            <a-tab-pane key="inbox" tab="收件箱">
              <MailList ref="mailListRef" title="已删除邮件" mail-type="deleted" :auto-select-first="true" @select="handleMailSelect" />
            </a-tab-pane>
            <a-tab-pane key="sent" tab="已发送">
              <MailList ref="sentDeletedMailListRef" title="已删除邮件" mail-type="deleted-sent" :auto-select-first="true" @select="handleMailSelect" />
            </a-tab-pane>
          </a-tabs>
        </div>
        <!-- 其他邮件类型 -->
        <MailList
          v-else
          ref="mailListRef"
          :title="mailType === 'sended' ? '已发邮件' : mailType === 'draft' ? '草稿箱' : '收件箱'"
          :mail-type="mailType === 'sended' ? 'sended' : mailType === 'draft' ? 'draft' : 'inbox'"
          :auto-select-first="true"
          @select="handleMailSelect" />
      </div>

      <!-- 右侧邮件详情 -->
      <div class="mail-detail">
        <!-- 按钮区域 -->
        <div class="detail-header">
          <div class="detail-actions">
            <!-- 草稿箱专属按钮 -->
            <template v-if="mailType === 'draft'">
              <a-button type="primary" @click="handleEditDraft">
                <Icon icon="ant-design:edit-outlined" style="color: #fff" />
                编辑
              </a-button>
              <a-button type="primary" @click="handleDeleteDraft">
                <Icon icon="ant-design:delete-outlined" style="color: #fff" />
                删除
              </a-button>
            </template>
            <!-- 已删除邮件专属按钮 -->
            <template v-else-if="mailType === 'deleted'">
              <a-button type="primary" @click="handlePermanentlyDelete">
                <Icon icon="ant-design:delete-outlined" style="color: #fff" />
                彻底删除
              </a-button>
              <a-button type="primary" @click="handleRecovery">
                <Icon icon="ant-design:undo-outlined" style="color: #fff" />
                恢复
              </a-button>
            </template>
            <!-- 其他邮件类型按钮 -->
            <template v-else>
              <!-- <a-button type="primary" @click="handleCompose">
                <Icon icon="ant-design:edit-outlined" style="color: #fff" />
                写邮件
              </a-button> -->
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
                <a-button v-if="selectedMail && selectedMail.isNeedReport === 1 && selectedMail.receiverType === 1" type="primary" @click="handleFeedback">
                  <Icon icon="ant-design:message-outlined" style="color: #fff" />
                  反馈
                </a-button>
              </template>
              <!-- 已发送专属按钮 -->
              <template v-if="mailType === 'sended'">
                <a-button v-if="selectedMail && selectedMail.isNeedReport === 1" type="primary" @click="handleTrackFeedback">
                  <Icon icon="ant-design:eye-outlined" style="color: #fff" />
                  跟踪反馈
                </a-button>
              </template>
              <a-button type="primary" @click="handleDownloadAll">
                <Icon icon="ant-design:download-outlined" style="color: #fff" />
                打包下载附件
              </a-button>
              <!-- 导出邮件列表按钮 - 只在收件箱和已发送列表显示 -->
              <a-button v-if="mailType === 'inbox' || mailType === 'sended'" type="primary" @click="handleExport">
                <Icon icon="ant-design:export-outlined" style="color: #fff" />
                导出邮件列表
              </a-button>
            </template>
          </div>
        </div>

        <div class="detail-content" v-if="selectedMail && !loading">
          <!-- 标题和附件 -->
          <div class="mail-title-section">
            <h1 class="mail-title">{{ displayMailData.title || displayMailData.subject }}</h1>
            <a class="toggle-info" @click="toggleInfo">
              {{ showInfo ? '隐藏信息' : '详细信息' }}
              <Icon :icon="showInfo ? 'ant-design:up-outlined' : 'ant-design:down-outlined'" />
            </a>
          </div>

          <!-- 详细信息（可折叠） -->
          <div class="mail-info" v-show="showInfo">
            <!-- 只在收件箱和已删除收件箱显示发件人，已发送、草稿箱和已删除已发送不显示 -->
            <div v-if="mailType === 'inbox' || (mailType === 'deleted' && deletedActiveTab === 'inbox')" class="info-row">
              <span class="info-label">发件人：</span>
              <span class="info-value"
                >（{{ extractDeptName(displayMailData.senderDeptName || displayMailData.senderDept) }}）{{ displayMailData.senderName }}</span
              >
            </div>
            <!-- 如果是转发邮件，显示转发人 -->
            <!-- <div v-if="isForwardedMail && (mailType === 'inbox' || (mailType === 'deleted' && deletedActiveTab === 'inbox'))" class="info-row forward-info">
              <span class="info-label">转发人：</span>
              <span class="info-value">【{{ selectedMail.senderDeptName || selectedMail.senderDept || '' }}】{{ selectedMail.senderName }}</span>
            </div> -->
            <div class="info-row">
              <span class="info-label">时间：</span>
              <span class="info-value">{{ formatFullDate(displayMailData.lastModifyTime || displayMailData.sendTime || displayMailData.creatorTime) }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">收件人：</span>
              <span class="info-value">{{ displayMailData.allReceiver || formatRecipients(displayMailData.receivers) || '-' }}</span>
            </div>
            <!-- 收件箱显示抄送人（使用allCcReceiver） -->
            <div v-if="(mailType === 'inbox' || (mailType === 'deleted' && deletedActiveTab === 'inbox')) && displayMailData.allCcReceiver" class="info-row">
              <span class="info-label">抄送：</span>
              <span class="info-value">{{ displayMailData.allCcReceiver }}</span>
            </div>
            <!-- 其他情况显示原有的ccReceivers -->
            <div
              v-else-if="
                !(mailType === 'inbox' || (mailType === 'deleted' && deletedActiveTab === 'inbox')) &&
                displayMailData.ccReceivers &&
                displayMailData.ccReceivers.length > 0
              "
              class="info-row">
              <span class="info-label">抄送：</span>
              <span class="info-value">{{ formatRecipients(displayMailData.ccReceivers) }}</span>
            </div>
            <div class="info-row" v-if="displayMailData.bccReceivers && displayMailData.bccReceivers.length > 0">
              <span class="info-label">密送：</span>
              <span class="info-value">{{ formatRecipients(displayMailData.bccReceivers) }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">其他：</span>
              <a-radio-group :value="formatImportance(displayMailData.importance)" disabled>
                <a-radio-button value="一般">一般</a-radio-button>
                <a-radio-button value="重要">重要</a-radio-button>
                <a-radio-button value="紧急">紧急</a-radio-button>
              </a-radio-group>
              <a-checkbox :checked="displayMailData.isNeedReport === 1" disabled style="margin-left: 12px"> 需要反馈 </a-checkbox>
            </div>
          </div>

          <!-- 附件 -->
          <div class="mail-attachments" v-if="displayMailData.attachments && displayMailData.attachments.length > 0">
            <div class="attachments-count">附件: {{ displayMailData.attachments.length }}个</div>
            <div class="attachments-list">
              <a
                v-for="(attachment, index) in displayMailData.attachments"
                :key="attachment.attachId || index"
                class="attachment-link"
                @click.prevent="handlePreviewAttachment(attachment)">
                <Icon icon="ant-design:paper-clip-outlined" />
                {{ attachment.attachOriginName }}
              </a>
            </div>
          </div>
          <div class="mail-attachments" v-else-if="displayMailData.hasAttachment === 1">
            <div class="attachments-count">附件: 0个</div>
          </div>

          <!-- 邮件内容 -->
          <div class="mail-body" v-html="displayMailData.content"></div>

          <div v-if="replyInfoData" class="forward-mail-section">
            <div class="forward-divider">
              <span class="divider-line"></span>
              <span class="divider-text">原始邮件</span>
              <span class="divider-line"></span>
            </div>

            <div class="forward-mail-header">
              <div class="forward-mail-title">{{ replyInfoData.subject }}</div>
              <a class="toggle-info" @click="toggleReplyOriginalInfo">
                {{ showReplyInfoDetails ? '隐藏信息' : '详细信息' }}
                <Icon :icon="showReplyInfoDetails ? 'ant-design:up-outlined' : 'ant-design:down-outlined'" />
              </a>
            </div>

            <div v-show="showReplyInfoDetails" class="forward-mail-info">
              <div class="info-row">
                <span class="info-label">发件人：</span>
                <span class="info-value"
                  >（{{ extractDeptName(replyInfoData.senderDeptName || replyInfoData.senderDept) }}）{{
                    replyInfoData.senderName || replyInfoData.sender
                  }}</span
                >
              </div>
              <div class="info-row">
                <span class="info-label">时间：</span>
                <span class="info-value">
                  {{ formatFullDate(replyInfoData.sendTime || replyInfoData.lastModifyTime || replyInfoData.creatorTime) }}
                </span>
              </div>
              <div class="info-row" v-if="getReceiverDisplay(replyInfoData)">
                <span class="info-label">收件人：</span>
                <span class="info-value">{{ getReceiverDisplay(replyInfoData) }}</span>
              </div>
              <div class="info-row" v-if="getCcDisplay(replyInfoData)">
                <span class="info-label">抄送：</span>
                <span class="info-value">{{ getCcDisplay(replyInfoData) }}</span>
              </div>
              <div class="info-row" v-if="getBccDisplay(replyInfoData)">
                <span class="info-label">密送：</span>
                <span class="info-value">{{ getBccDisplay(replyInfoData) }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">其他：</span>
                <a-radio-group :value="formatImportance(replyInfoData.importance)" disabled>
                  <a-radio-button value="一般">一般</a-radio-button>
                  <a-radio-button value="重要">重要</a-radio-button>
                  <a-radio-button value="紧急">紧急</a-radio-button>
                </a-radio-group>
                <a-checkbox :checked="replyInfoData.isNeedReport === 1" disabled style="margin-left: 12px"> 需要反馈 </a-checkbox>
              </div>
            </div>

            <div v-if="replyInfoData.attachments && replyInfoData.attachments.length > 0" class="forward-mail-attachments">
              <div class="attachments-count">附件: {{ replyInfoData.attachments.length }}个</div>
              <div class="attachments-list">
                <span
                  v-for="(attachment, index) in replyInfoData.attachments"
                  :key="attachment.attachId || index"
                  class="attachment-link"
                  @click="handlePreviewInfoAttachment(attachment)">
                  <Icon icon="ant-design:paper-clip-outlined" />
                  {{ attachment.attachOriginName }}
                </span>
              </div>
            </div>

            <div class="forward-mail-body" v-html="replyInfoData.content || ''"></div>
          </div>

          <div v-if="forwardInfoData" class="forward-mail-section">
            <div class="forward-divider">
              <span class="divider-line"></span>
              <span class="divider-text">原始邮件</span>
              <span class="divider-line"></span>
            </div>

            <div class="forward-mail-header">
              <div class="forward-mail-title">{{ forwardInfoData.subject }}</div>
              <a class="toggle-info" @click="toggleForwardOriginalInfo">
                {{ showForwardInfoDetails ? '隐藏信息' : '详细信息' }}
                <Icon :icon="showForwardInfoDetails ? 'ant-design:up-outlined' : 'ant-design:down-outlined'" />
              </a>
            </div>

            <div v-show="showForwardInfoDetails" class="forward-mail-info">
              <div class="info-row">
                <span class="info-label">发件人：</span>
                <span class="info-value"
                  >（{{ extractDeptName(forwardInfoData.senderDeptName || forwardInfoData.senderDept) }}）{{
                    forwardInfoData.senderName || forwardInfoData.sender
                  }}</span
                >
              </div>
              <div class="info-row">
                <span class="info-label">时间：</span>
                <span class="info-value">
                  {{ formatFullDate(forwardInfoData.sendTime || forwardInfoData.lastModifyTime || forwardInfoData.creatorTime) }}
                </span>
              </div>
              <div class="info-row" v-if="getReceiverDisplay(forwardInfoData)">
                <span class="info-label">收件人：</span>
                <span class="info-value">{{ getReceiverDisplay(forwardInfoData) }}</span>
              </div>
              <div class="info-row" v-if="getCcDisplay(forwardInfoData)">
                <span class="info-label">抄送：</span>
                <span class="info-value">{{ getCcDisplay(forwardInfoData) }}</span>
              </div>
              <div class="info-row" v-if="getBccDisplay(forwardInfoData)">
                <span class="info-label">密送：</span>
                <span class="info-value">{{ getBccDisplay(forwardInfoData) }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">其他：</span>
                <a-radio-group :value="formatImportance(forwardInfoData.importance)" disabled>
                  <a-radio-button value="一般">一般</a-radio-button>
                  <a-radio-button value="重要">重要</a-radio-button>
                  <a-radio-button value="紧急">紧急</a-radio-button>
                </a-radio-group>
                <a-checkbox :checked="forwardInfoData.isNeedReport === 1" disabled style="margin-left: 12px"> 需要反馈 </a-checkbox>
              </div>
            </div>

            <div v-if="forwardInfoData.attachments && forwardInfoData.attachments.length > 0" class="forward-mail-attachments">
              <div class="attachments-count">附件: {{ forwardInfoData.attachments.length }}个</div>
              <div class="attachments-list">
                <span
                  v-for="(attachment, index) in forwardInfoData.attachments"
                  :key="attachment.attachId || index"
                  class="attachment-link"
                  @click="handlePreviewInfoAttachment(attachment)">
                  <Icon icon="ant-design:paper-clip-outlined" />
                  {{ attachment.attachOriginName }}
                </span>
              </div>
            </div>

            <div class="forward-mail-body" v-html="forwardInfoData.content || ''"></div>
          </div>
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

    <!-- 反馈弹窗 -->
    <FeedbackModal @register="registerFeedbackModal" @success="handleFeedbackSuccess" />

    <!-- 跟踪反馈弹窗 -->
    <TrackFeedbackModal
      @register="registerTrackFeedbackModal"
      bizTitleLabel="邮件主题"
      :getFeedbackListApi="getFeedbackListApi"
      :getUnfeedbackListApi="getUnfeedbackListApi"
      :remindSingleApi="remindSingleApi"
      :batchRemindApi="batchRemindApi" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, watch, onMounted } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useModal } from '/@/components/Modal';
  import { useTabs } from '/@/hooks/web/useTabs';
  import { defHttp } from '/@/utils/http/axios';
  import JSZip from 'jszip';
  import MailList from './components/MailList.vue';
  import ComposeMail from './components/ComposeMail.vue';
  import FeedbackModal from './components/FeedbackModal.vue';
  import TrackFeedbackModal from '/@/components/CommonModal/TrackFeedbackModal/index.vue';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import {
    getMailDetail,
    getSentMailDetail,
    getDeletedMailDetail,
    deleteMail,
    deleteSentMail,
    deleteDraftMail,
    getFeedbackList,
    getUnfeedbackUsers,
    remindSingle,
    batchRemind,
    permanentlyDeleteMail,
    permanentlyDeleteSentMail,
    recoveryMail,
    recoverySentMail,
    type MailDetailItem,
  } from '/@/api/pub/mail/index';

  const route = useRoute();
  const router = useRouter();
  const { createMessage, createConfirm } = useMessage();
  const { setTitle } = useTabs();

  // 从路由参数获取邮件类型，默认为收件箱
  const mailType = computed(() => route.query.type || 'inbox');

  const selectedMail = ref<MailDetailItem | null>(null);
  const showInfo = ref(true);
  const loading = ref(false);
  const showReplyInfoDetails = ref(true);
  const showForwardInfoDetails = ref(true);

  // 邮件列表组件引用
  const mailListRef = ref();
  const sentDeletedMailListRef = ref();

  // 已删除邮件的标签页状态
  const deletedActiveTab = ref('inbox');

  // Foxit 编辑器引用
  const foxitEditorRef = ref();

  // 反馈弹窗
  const [registerFeedbackModal, { openModal: openFeedbackModal }] = useModal();

  // 跟踪反馈弹窗
  const [registerTrackFeedbackModal, { openModal: openTrackFeedbackModal }] = useModal();

  // 反馈列表API
  const getFeedbackListApi = async (relationId: string) => {
    const res = await getFeedbackList(relationId);
    return res || { list: [], pagination: { total: 0 } };
  };

  // 未反馈人员列表API
  const getUnfeedbackListApi = async (relationId: string, params?: { currentPage?: number; pageSize?: number }) => {
    const res = await getUnfeedbackUsers(relationId, params);
    return res || { items: [], total: 0 };
  };

  // 单个提醒API
  const remindSingleApi = async (relationId: string, userId: string) => {
    await remindSingle(relationId, userId);
  };

  // 批量提醒API
  const batchRemindApi = async (relationId: string, userIds: string[]) => {
    await batchRemind(relationId, userIds);
  };

  // 回复邮件数据
  const replyMailData = ref<{
    id?: string;
    senderId?: string;
    senderName?: string;
    subject?: string;
    content?: string;
  }>({});

  // 判断是否为转发邮件
  const isForwardedMail = computed(() => {
    return !!(selectedMail.value && (selectedMail.value as any).forwardInfo && Object.keys((selectedMail.value as any).forwardInfo || {}).length > 0);
  });

  const replyInfoData = computed<any>(() => (selectedMail.value as any)?.replyInfo || null);
  const forwardInfoData = computed<any>(() => (selectedMail.value as any)?.forwardInfo || null);

  // 获取要显示的邮件数据（转发邮件显示 forwardInfo，否则显示原始数据）
  const displayMailData = computed(() => {
    const mail = selectedMail.value || {};

    if (isForwardedMail.value && (mail as any).forwardInfo) {
      const forwardInfo = (mail as any).forwardInfo || {};
      const contentParts: string[] = [];

      if (mail.content) {
        contentParts.push(mail.content);
      }

      if (forwardInfo.content) {
        contentParts.push(forwardInfo.content);
      }

      return {
        ...mail,
        content: contentParts.join('<br/><br/>'),
        attachments: mail.attachments,
      };
    }

    return mail;
  });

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

  const toggleReplyOriginalInfo = () => {
    showReplyInfoDetails.value = !showReplyInfoDetails.value;
  };

  const toggleForwardOriginalInfo = () => {
    showForwardInfoDetails.value = !showForwardInfoDetails.value;
  };

  // 加载邮件详情
  const loadMailDetail = async (mailId: string) => {
    loading.value = true;
    try {
      // 根据邮件类型调用不同的接口
      let apiFunc;
      if (mailType.value === 'inbox') {
        apiFunc = getMailDetail;
      } else if (mailType.value === 'deleted' && deletedActiveTab.value === 'inbox') {
        // 已删除收件箱使用特定接口
        apiFunc = getDeletedMailDetail;
      } else {
        // 草稿箱、已发送、已删除已发送都使用 getSentMailDetail
        apiFunc = getSentMailDetail;
      }
      const res = await apiFunc(mailId);
      if (res.data) {
        selectedMail.value = res.data;

        // 加载收件人、抄送、密送的详细信息
        await loadRecipientDetails(res.data);

        // 选中邮件后展开信息
        showInfo.value = true;

        return true; // 返回成功标志
      }
      return false;
    } catch (error) {
      console.error('加载邮件详情失败:', error);
      createMessage.error('加载邮件详情失败');
      return false;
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

  const extractTextField = (info: any, fields: string[]) => {
    if (!info) return '';
    for (const field of fields) {
      const value = info[field];
      if (typeof value === 'string' && value.trim()) {
        return value;
      }
    }
    return '';
  };

  const extractListField = (info: any, fields: string[]) => {
    if (!info) return '';
    for (const field of fields) {
      const list = info[field];
      if (Array.isArray(list) && list.length > 0) {
        return formatRecipients(list);
      }
    }
    return '';
  };

  const getReceiverDisplay = (info: any) => {
    const text = extractTextField(info, ['allReceiver', 'allReceiverName', 'allReceivers']);
    if (text) return text;
    return extractListField(info, ['receivers', 'receiverList']);
  };

  const getCcDisplay = (info: any) => {
    const text = extractTextField(info, ['allCcReceiver', 'allCcReceiverName', 'allCcReceivers']);
    if (text) return text;
    return extractListField(info, ['ccReceivers', 'ccReceiverList']);
  };

  const getBccDisplay = (info: any) => {
    const text = extractTextField(info, ['allBccReceiver', 'allBccReceiverName', 'allBccReceivers']);
    if (text) return text;
    return extractListField(info, ['bccReceivers', 'bccReceiverList']);
  };

  // 格式化重要程度（将数字转换为文字）
  const formatImportance = (importance?: string | number) => {
    if (!importance) return '一般';
    const importanceNum = typeof importance === 'string' ? parseInt(importance) : importance;
    if (importanceNum === 2) return '重要';
    if (importanceNum === 3) return '紧急';
    return '一般';
  };

  // 提取部门名称（取最后一个 / 后面的字符）
  const extractDeptName = (deptName?: string): string => {
    if (!deptName) return '';
    const lastSlashIndex = deptName.lastIndexOf('/');
    if (lastSlashIndex >= 0 && lastSlashIndex < deptName.length - 1) {
      return deptName.substring(lastSlashIndex + 1);
    }
    return deptName;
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

  const handlePreviewInfoAttachment = (attachment: any) => {
    if (!attachment) {
      return;
    }

    const attachPath = attachment.attachPath || attachment.filePath || attachment.path || '';
    const attachName = attachment.attachName || attachment.fileName || '';
    const displayName = attachment.attachOriginName || attachment.originalName || attachName;

    let fullPath = '';

    if (attachPath && attachName) {
      const separator = attachPath.endsWith('/') || attachPath.endsWith('\\') ? '' : '/';
      fullPath = `${attachPath}${separator}${attachName}`;
    } else if (attachPath && !attachName) {
      fullPath = attachPath;
    } else if (!attachPath && attachName) {
      fullPath = attachName;
    }

    if (!fullPath) {
      createMessage.error('附件路径信息缺失，无法预览');
      return;
    }

    foxitEditorRef.value?.open({
      disableAutoSave: true,
      mode: 'view',
      filePath: fullPath,
      name: displayName || '附件预览',
    });
  };

  // 切换已删除邮件的标签页
  const handleDeletedTabChange = (activeKey: string) => {
    // 清空选中的邮件
    selectedMail.value = null;

    // 清空对应列表的搜索条件
    const currentListRef = activeKey === 'inbox' ? mailListRef : sentDeletedMailListRef;
    if (currentListRef.value) {
      // 调用列表的清空筛选方法
      if (typeof currentListRef.value.reload === 'function') {
        currentListRef.value.reload();
      }
    }
  };

  watch(
    () => selectedMail.value?.id,
    () => {
      showReplyInfoDetails.value = true;
      showForwardInfoDetails.value = true;
    },
  );

  watch(replyInfoData, val => {
    if (!val) {
      showReplyInfoDetails.value = true;
    }
  });

  watch(forwardInfoData, val => {
    if (!val) {
      showForwardInfoDetails.value = true;
    }
  });

  const handleMailSelect = async (mail: any) => {
    // 记录是否为未读邮件
    const wasUnread = mailType.value === 'inbox' && mail.isRead === 0;

    // 加载完整的邮件详情
    const success = await loadMailDetail(mail.id);

    // 如果是收件箱且邮件原本未读，在加载详情成功后更新本地状态
    if (success && wasUnread && mailListRef.value && typeof mailListRef.value.markAsRead === 'function') {
      mailListRef.value.markAsRead(mail.id);
    }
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
          const deleteApi = mailType.value === 'sended' ? deleteSentMail : deleteMail;
          await deleteApi(selectedMail.value!.id);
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

  // 删除草稿
  const handleDeleteDraft = () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择要删除的草稿');
      return;
    }

    createConfirm({
      iconType: 'warning',
      title: '确认删除',
      content: `确定要删除草稿"${selectedMail.value.title || selectedMail.value.subject}"吗？`,
      onOk: async () => {
        try {
          loading.value = true;
          await deleteDraftMail(selectedMail.value!.id);
          createMessage.success('草稿删除成功！');

          // 清空选中的邮件
          selectedMail.value = null;

          // 重新加载草稿列表
          if (mailListRef.value && typeof mailListRef.value.reload === 'function') {
            mailListRef.value.reload();
          }
        } catch (error) {
          console.error('删除草稿失败:', error);
          createMessage.error('删除草稿失败，请重试');
        } finally {
          loading.value = false;
        }
      },
    });
  };

  // 编辑草稿
  const handleEditDraft = () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择要编辑的草稿');
      return;
    }

    // 准备草稿数据并存储到 sessionStorage
    const draftData = {
      id: selectedMail.value.id,
      receivers: selectedMail.value.receivers,
      ccReceivers: selectedMail.value.ccReceivers,
      bccReceivers: selectedMail.value.bccReceivers,
      subject: selectedMail.value.title || selectedMail.value.subject,
      content: selectedMail.value.content,
      importance: selectedMail.value.importance,
      needFeedback: selectedMail.value.isNeedReport === 1,
      attachments: selectedMail.value.attachments || [],
    };

    sessionStorage.setItem('mailDraftData', JSON.stringify(draftData));

    // 跳转到写邮件页面，设置为编辑草稿模式
    router.push('/pub/mail?type=edit-draft');
  };

  const handleReply = () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择要回复的邮件');
      return;
    }

    // 准备回复数据并存储到 sessionStorage
    // 如果是转发邮件，回复给转发人（外层发件人），否则回复给原发件人
    const mailData = displayMailData.value;
    const replyData = {
      id: selectedMail.value.id,
      senderId: selectedMail.value.senderId,
      senderName: selectedMail.value.senderName,
      senderDeptName: mailData.senderDeptName || selectedMail.value.senderDeptName,
      senderDept: mailData.senderDept || selectedMail.value.senderDept,
      subject: mailData?.title || mailData?.subject || '',
      content: mailData?.content || '',
      sendTime:
        mailData.lastModifyTime ||
        mailData.sendTime ||
        mailData.creatorTime ||
        selectedMail.value.lastModifyTime ||
        selectedMail.value.sendTime ||
        selectedMail.value.creatorTime,
      importance: mailData.importance ?? selectedMail.value.importance,
      isNeedReport: mailData.isNeedReport ?? selectedMail.value.isNeedReport,
      allReceiver: mailData.allReceiver || selectedMail.value.allReceiver,
      allCcReceiver: mailData.allCcReceiver || selectedMail.value.allCcReceiver,
      allBccReceiver: mailData.allBccReceiver || selectedMail.value.allBccReceiver,
      receivers: mailData.receivers || selectedMail.value.receivers,
      ccReceivers: mailData.ccReceivers || selectedMail.value.ccReceivers,
      bccReceivers: mailData.bccReceivers || selectedMail.value.bccReceivers,
      // 添加抄送人ID列表（收件箱会有allCcReceiverId字段）
      allCcReceiverId: selectedMail.value.allCcReceiverId || '',
      // 添加附件列表（回复时带上原邮件的附件）
      attachments: mailData?.attachments || selectedMail.value.attachments || [],
    };

    sessionStorage.setItem('mailReplyData', JSON.stringify(replyData));

    // 跳转到写邮件页面，设置为回复模式
    router.push('/pub/mail?type=reply');
  };

  const handleForward = () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择要转发的邮件');
      return;
    }

    // 获取要显示的邮件数据（如果是转发邮件，使用 forwardInfo 中的数据）
    const mailData = displayMailData.value;

    // 准备转发数据并存储到 sessionStorage
    const forwardData = {
      id: selectedMail.value.id,
      senderName: mailData.senderName || selectedMail.value.senderName,
      senderDeptName: mailData.senderDeptName || mailData.senderDept || selectedMail.value.senderDeptName || selectedMail.value.senderDept,
      senderDept: mailData.senderDept || selectedMail.value.senderDept,
      sendTime:
        mailData.lastModifyTime ||
        mailData.sendTime ||
        mailData.creatorTime ||
        selectedMail.value.lastModifyTime ||
        selectedMail.value.sendTime ||
        selectedMail.value.creatorTime,
      subject: mailData.title || mailData.subject || selectedMail.value.title || selectedMail.value.subject,
      content: mailData.content || selectedMail.value.content,
      importance: mailData.importance || selectedMail.value.importance,
      isNeedReport: mailData.isNeedReport ?? selectedMail.value.isNeedReport,
      allReceiver: mailData.allReceiver || selectedMail.value.allReceiver,
      allCcReceiver: mailData.allCcReceiver || selectedMail.value.allCcReceiver,
      allBccReceiver: mailData.allBccReceiver || selectedMail.value.allBccReceiver,
      receivers: mailData.receivers || selectedMail.value.receivers,
      ccReceivers: mailData.ccReceivers || selectedMail.value.ccReceivers,
      bccReceivers: mailData.bccReceivers || selectedMail.value.bccReceivers,
      attachments: mailData.attachments || selectedMail.value.attachments,
    };

    sessionStorage.setItem('mailForwardData', JSON.stringify(forwardData));

    // 跳转到写邮件页面，设置为转发模式
    router.push('/pub/mail?type=forward');
  };

  const handleFeedback = () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择邮件');
      return;
    }

    // 打开反馈弹窗，传递邮件详情信息
    openFeedbackModal(true, {
      mailId: selectedMail.value.mailId || selectedMail.value.id,
      senderId: selectedMail.value.senderId,
      receiverName: selectedMail.value.senderName,
    });
  };

  const handleFeedbackSuccess = () => {
    createMessage.success('反馈已提交');
  };

  const handleTrackFeedback = () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择邮件');
      return;
    }

    // 打开跟踪反馈弹窗
    openTrackFeedbackModal(true, {
      bizId: selectedMail.value.mailId || selectedMail.value.id,
      bizTitle: selectedMail.value.title || selectedMail.value.subject || '',
    });
  };

  // 彻底删除邮件
  const handlePermanentlyDelete = () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择要删除的邮件');
      return;
    }

    createConfirm({
      iconType: 'warning',
      title: '确认彻底删除',
      content: `确定要彻底删除邮件"${selectedMail.value.title || selectedMail.value.subject}"吗？删除后将无法恢复！`,
      onOk: async () => {
        try {
          loading.value = true;

          // 根据当前标签页选择不同的接口
          const deleteFunc = deletedActiveTab.value === 'inbox' ? permanentlyDeleteMail : permanentlyDeleteSentMail;
          await deleteFunc(selectedMail.value!.id);

          createMessage.success('邮件已彻底删除！');

          // 清空选中的邮件
          selectedMail.value = null;

          // 重新加载对应标签页的邮件列表
          const currentListRef = deletedActiveTab.value === 'inbox' ? mailListRef : sentDeletedMailListRef;
          if (currentListRef.value && typeof currentListRef.value.reload === 'function') {
            currentListRef.value.reload();
          }
        } catch (error) {
          console.error('彻底删除邮件失败:', error);
          createMessage.error('彻底删除邮件失败，请重试');
        } finally {
          loading.value = false;
        }
      },
    });
  };

  // 恢复邮件
  const handleRecovery = () => {
    if (!selectedMail.value) {
      createMessage.warning('请先选择要恢复的邮件');
      return;
    }

    const targetBox = deletedActiveTab.value === 'inbox' ? '收件箱' : '已发送';

    createConfirm({
      iconType: 'info',
      title: '确认恢复',
      content: `确定要恢复邮件"${selectedMail.value.title || selectedMail.value.subject}"吗？`,
      onOk: async () => {
        try {
          loading.value = true;

          // 根据当前标签页选择不同的接口
          const recoveryFunc = deletedActiveTab.value === 'inbox' ? recoveryMail : recoverySentMail;
          await recoveryFunc(selectedMail.value!.id);

          createMessage.success(`邮件已恢复到${targetBox}！`);

          // 清空选中的邮件
          selectedMail.value = null;

          // 重新加载对应标签页的邮件列表
          const currentListRef = deletedActiveTab.value === 'inbox' ? mailListRef : sentDeletedMailListRef;
          if (currentListRef.value && typeof currentListRef.value.reload === 'function') {
            currentListRef.value.reload();
          }
        } catch (error) {
          console.error('恢复邮件失败:', error);
          createMessage.error('恢复邮件失败，请重试');
        } finally {
          loading.value = false;
        }
      },
    });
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

      // 创建 JSZip 实例
      const zip = new JSZip();
      const hideLoading = createMessage.loading('正在打包附件，请稍候...', 0);

      // 下载所有附件并添加到压缩包
      for (let i = 0; i < attachments.length; i++) {
        const attachment = attachments[i];
        if (attachment.attachId) {
          try {
            // 下载附件数据（Blob格式）
            const response = await defHttp.get(
              {
                url: `/api/common/upload/${attachment.attachId}`,
                responseType: 'blob',
              },
              {
                isTransformResponse: false,
              },
            );

            // 将附件添加到压缩包，使用原始文件名
            const fileName = attachment.attachOriginName || `attachment_${i + 1}`;
            zip.file(fileName, response);

            console.log(`已添加附件到压缩包: ${fileName}`);
          } catch (error) {
            console.error(`下载附件 ${attachment.attachOriginName} 失败:`, error);
            hideLoading();
            createMessage.error(`下载附件 ${attachment.attachOriginName} 失败`);
            return;
          }
        }
      }

      hideLoading();

      // 生成压缩包
      const showProgress = createMessage.loading('正在生成压缩包...', 0);
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      showProgress();

      // 创建下载链接
      const url = window.URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;

      // 生成压缩包文件名（使用第一个附件的名称）
      const firstAttachmentName = attachments[0].attachOriginName || '附件';
      // 移除第一个附件名称的扩展名（如果有）
      const firstNameWithoutExt = firstAttachmentName.includes('.')
        ? firstAttachmentName.substring(0, firstAttachmentName.lastIndexOf('.'))
        : firstAttachmentName;
      const zipFileName = `${firstNameWithoutExt}等文件压缩包.zip`;
      link.download = zipFileName;

      // 触发下载
      document.body.appendChild(link);
      link.click();

      // 清理
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      createMessage.success(`成功打包下载 ${attachments.length} 个附件！`);
    } catch (error) {
      console.error('打包下载附件失败:', error);
      createMessage.error('打包下载失败，请重试');
    } finally {
      loading.value = false;
    }
  };

  const handleExport = async () => {
    try {
      loading.value = true;

      // 调用导出接口，获取完整的响应对象（包括响应头）
      const response = await defHttp.request(
        {
          url: '/api/pub/mail/receive/export',
          method: 'GET',
          responseType: 'blob',
        },
        {
          isTransformResponse: false, // 不转换响应数据
          isReturnNativeResponse: true, // 返回原生响应对象，以便获取响应头
        },
      );

      // 从响应头中获取文件名
      let filename = '邮件列表.xls'; // 默认文件名
      const contentDisposition = response.headers['content-disposition'] || response.headers['Content-Disposition'];

      if (contentDisposition) {
        // 解析 Content-Disposition 头，提取文件名
        // 格式: attachment;filename=文件名 或 attachment; filename=文件名
        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1].replace(/['"]/g, '');
          // URL解码文件名
          try {
            filename = decodeURIComponent(filename);
          } catch (e) {
            // 如果解码失败，使用原始文件名
            console.warn('文件名解码失败，使用原始文件名');
          }
        }
      }

      // 创建下载链接
      const blob = new Blob([response.data], { type: response.headers['content-type'] || 'application/vnd.ms-excel' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;

      // 触发下载
      document.body.appendChild(link);
      link.click();

      // 清理
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      createMessage.success('导出成功！');
    } catch (error) {
      console.error('导出邮件列表失败:', error);
      createMessage.error('导出失败，请重试');
    } finally {
      loading.value = false;
    }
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

  // 更新页面标题
  function updatePageTitle() {
    let title = '电子邮箱';
    const type = mailType.value;

    if (type === 'inbox') {
      title = '收件箱';
    } else if (type === 'send') {
      title = '写邮件';
    } else if (type === 'sended') {
      title = '已发送邮件';
    } else if (type === 'draft') {
      title = '草稿箱';
    } else if (type === 'deleted') {
      title = '已删除邮件';
    } else if (type === 'reply') {
      title = '回复邮件';
    } else if (type === 'forward') {
      title = '转发邮件';
    } else if (type === 'edit-draft') {
      title = '编辑草稿';
    }

    setTitle(title);
  }

  // 监听邮件类型变化，更新标题
  watch(mailType, () => {
    updatePageTitle();
  });

  // 组件挂载时更新标题
  onMounted(() => {
    updatePageTitle();
  });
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

    &.with-tabs {
      display: flex;
      flex-direction: column;
    }

    .deleted-tabs-wrapper {
      flex: 1;
      display: flex;
      flex-direction: column;
      background: #fff;
      border-radius: 6px;
      overflow: hidden;

      :deep(.ant-tabs) {
        flex: 1;
        display: flex;
        flex-direction: column;

        .ant-tabs-nav {
          margin-bottom: 0;
          padding: 0 16px;
          background: #fff;
        }

        .ant-tabs-content-holder {
          flex: 1;
          overflow: hidden;

          .ant-tabs-content {
            height: 100%;

            .ant-tabs-tabpane {
              height: 100%;
            }
          }
        }
      }
    }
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

      &.forward-info {
        padding: 8px;
        background: #e6f7ff;
        border-left: 3px solid #1890ff;
        border-radius: 2px;
        margin: 8px 0;

        .info-label {
          color: #0050b3;
          font-weight: 500;
        }

        .info-value {
          color: #0050b3;
        }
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

  .forward-mail-section {
    margin-top: 16px;
    margin-bottom: 16px;
    padding: 20px;
    background: #eff4f3;
    border: 1px solid #d9e5e3;
    border-radius: 4px;

    .forward-divider {
      display: flex;
      align-items: center;
      margin-bottom: 16px;
      gap: 12px;

      .divider-line {
        flex: 1;
        height: 1px;
        background: linear-gradient(to right, transparent, #b8ccc7, transparent);
      }

      .divider-text {
        font-size: 14px;
        color: #5a7971;
        font-weight: 500;
        white-space: nowrap;
      }
    }

    .forward-mail-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      padding: 12px 16px;
      background: #fff;
      border-radius: 4px;
      box-shadow: 0 1px 2px rgb(0 0 0 / 5%);

      .forward-mail-title {
        font-size: 18px;
        font-weight: 600;
        color: #262626;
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

    .forward-mail-info {
      margin-bottom: 16px;
      padding: 16px;
      background: #fff;
      border-radius: 4px;
      box-shadow: 0 1px 2px rgb(0 0 0 / 5%);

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

    .forward-mail-attachments {
      margin-bottom: 16px;
      padding: 16px;
      background: #fff;
      border-radius: 4px;
      box-shadow: 0 1px 2px rgb(0 0 0 / 5%);

      .attachments-count {
        font-size: 14px;
        font-weight: 500;
        color: #262626;
        margin-bottom: 8px;
      }

      .attachments-list {
        display: flex;
        flex-direction: column;
        gap: 8px;

        .attachment-link {
          color: #1890ff;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 14px;
          line-height: 1.5;
          cursor: pointer;

          :deep(.anticon) {
            font-size: 14px;
          }
        }
      }
    }

    .forward-mail-body {
      padding: 16px;
      background: #fff;
      border-radius: 4px;
      box-shadow: 0 1px 2px rgb(0 0 0 / 5%);
      font-size: 14px;
      line-height: 1.8;
      color: #262626;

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
