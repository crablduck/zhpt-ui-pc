<template>
  <div class="compose-mail">
    <div class="compose-header">
      <div class="header-actions">
        <a-button type="primary" @click="handleSend">{{ isForwardMode ? '转发' : mode === 'edit-draft' ? '发送' : '发送' }}</a-button>
        <a-button type="primary" ghost @click="handleSaveDraft">存草稿</a-button>
        <a-button @click="handleCancel">取消</a-button>
      </div>
    </div>

    <div class="compose-content">
      <div class="form-section">
        <!-- 收件人 -->
        <div class="form-row">
          <label class="form-label">收件人：</label>
          <div class="form-input-wrapper">
            <a-select
              v-model:value="formData.recipients"
              mode="multiple"
              :label-in-value="true"
              placeholder="请输入收件人"
              :options="recipientOptions"
              :filter-option="false"
              :show-search="true"
              @search="handleRecipientSearch"
              :loading="recipientLoading"
              :disabled="isReplyMode"
              style="width: 100%"
              @blur="handleRecipientBlur"
              @popupScroll="handleRecipientScroll"></a-select>
            <div class="icon-group">
              <Icon icon="ant-design:plus-outlined" class="add-icon" @click="openUserSelect('to')" :class="{ disabled: isReplyMode }" />
              <Icon icon="ant-design:delete-outlined" class="delete-icon" @click="confirmClear('to')" :class="{ disabled: isReplyMode }" />
            </div>
          </div>
        </div>

        <!-- 抄送（可展开/折叠） -->
        <div class="form-row" :class="{ collapsed: !showCc }">
          <label class="form-label">
            抄送：
            <Icon icon="ant-design:down-outlined" class="toggle-icon" @click="showCc = !showCc" v-if="!showCc" />
            <Icon icon="ant-design:up-outlined" class="toggle-icon" @click="showCc = !showCc" v-else />
          </label>
          <div class="form-input-wrapper">
            <a-select
              v-model:value="formData.ccRecipients"
              mode="multiple"
              :label-in-value="true"
              placeholder="请输入抄送人"
              :options="recipientOptions"
              :filter-option="false"
              :show-search="true"
              @search="handleRecipientSearch"
              :loading="recipientLoading"
              v-show="showCc"
              style="width: 100%"
              @blur="handleRecipientBlur"
              @popupScroll="handleRecipientScroll" />
            <div class="icon-group" v-show="showCc">
              <Icon icon="ant-design:plus-outlined" class="add-icon" @click="openUserSelect('cc')" />
              <Icon icon="ant-design:delete-outlined" class="delete-icon" @click="confirmClear('cc')" />
            </div>
          </div>
        </div>

        <!-- 密送（可展开/折叠） -->
        <div class="form-row" :class="{ collapsed: !showBcc }">
          <label class="form-label">
            密送：
            <Icon icon="ant-design:down-outlined" class="toggle-icon" @click="showBcc = !showBcc" v-if="!showBcc" />
            <Icon icon="ant-design:up-outlined" class="toggle-icon" @click="showBcc = !showBcc" v-else />
          </label>
          <div class="form-input-wrapper">
            <a-select
              v-model:value="formData.bccRecipients"
              mode="multiple"
              :label-in-value="true"
              placeholder="请输入密送人"
              :options="recipientOptions"
              :filter-option="false"
              :show-search="true"
              @search="handleRecipientSearch"
              :loading="recipientLoading"
              v-show="showBcc"
              style="width: 100%"
              @blur="handleRecipientBlur"
              @popupScroll="handleRecipientScroll" />
            <div class="icon-group" v-show="showBcc">
              <Icon icon="ant-design:plus-outlined" class="add-icon" @click="openUserSelect('bcc')" />
              <Icon icon="ant-design:delete-outlined" class="delete-icon" @click="confirmClear('bcc')" />
            </div>
          </div>
        </div>

        <!-- 主题 -->
        <div class="form-row">
          <label class="form-label">主题：</label>
          <div class="form-input-wrapper">
            <a-input v-model:value="formData.subject" placeholder="请输入主题" />
          </div>
        </div>
      </div>

      <!-- 附件 -->
      <div class="attachment-section">
        <div class="section-label">附件</div>
        <div class="attachment-content">
          <a-upload v-model:file-list="formData.attachments" :before-upload="() => false" multiple>
            <a-button type="primary" ghost>
              <template #icon>
                <Icon icon="ant-design:paper-clip-outlined" />
              </template>
              附件上传
            </a-button>
          </a-upload>
          <span class="upload-tip">格式要求:支持所有类型文件</span>
          <span class="upload-warning">(严禁上传涉密文件资料)</span>
        </div>
      </div>

      <!-- 其他选项 -->
      <div class="options-section">
        <div class="section-label">其他</div>
        <div class="options-content">
          <a-radio-group v-model:value="formData.importance">
            <a-radio-button value="一般">一般</a-radio-button>
            <a-radio-button value="重要">重要</a-radio-button>
            <a-radio-button value="紧急">紧急</a-radio-button>
          </a-radio-group>
          <a-checkbox v-model:checked="formData.needFeedback" style="margin-left: 12px"> 需要反馈 </a-checkbox>
        </div>
      </div>

      <!-- 富文本编辑器 -->
      <div class="editor-section">
        <Editor v-model:value="formData.content" :height="400" placeholder="请输入邮件内容" @inited="handleEditorInited" />
      </div>
      <!-- 原始邮件展示区域（转发/回复） -->
      <div v-if="originalMailData" class="forward-mail-section">
        <!-- 分隔标题 -->
        <div class="forward-divider">
          <span class="divider-line"></span>
          <span class="divider-text">原始邮件</span>
          <span class="divider-line"></span>
        </div>

        <div class="forward-mail-header">
          <div class="forward-mail-title">{{ originalMailData.subject }}</div>
          <a class="toggle-info" @click="toggleOriginalInfo">
            {{ showOriginalInfo ? '隐藏信息' : '详细信息' }}
            <Icon :icon="showOriginalInfo ? 'ant-design:up-outlined' : 'ant-design:down-outlined'" />
          </a>
        </div>

        <!-- 转发邮件详细信息 -->
        <div v-show="showOriginalInfo" class="forward-mail-info">
          <div class="info-row">
            <span class="info-label">发件人：</span>
            <span class="info-value">
              （{{ extractDeptName(originalMailData.senderDeptName || originalMailData.senderDept) }}）{{
                originalMailData.senderName || originalMailData.sender
              }}
            </span>
          </div>
          <div class="info-row">
            <span class="info-label">时间：</span>
            <span class="info-value">{{ formatFullDate(originalMailData.sendTime || originalMailData.lastModifyTime || originalMailData.creatorTime) }}</span>
          </div>
          <div class="info-row" v-if="originalMailData.allReceiver || (originalMailData.receivers && originalMailData.receivers.length > 0)">
            <span class="info-label">收件人：</span>
            <span class="info-value">{{ originalMailData.allReceiver || formatRecipients(originalMailData.receivers) }}</span>
          </div>
          <div class="info-row" v-if="originalMailData.allCcReceiver || (originalMailData.ccReceivers && originalMailData.ccReceivers.length > 0)">
            <span class="info-label">抄送：</span>
            <span class="info-value">{{ originalMailData.allCcReceiver || formatRecipients(originalMailData.ccReceivers) }}</span>
          </div>
          <div class="info-row" v-if="originalMailData.allBccReceiver || (originalMailData.bccReceivers && originalMailData.bccReceivers.length > 0)">
            <span class="info-label">密送：</span>
            <span class="info-value">{{ originalMailData.allBccReceiver || formatRecipients(originalMailData.bccReceivers) }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">其他：</span>
            <a-radio-group :value="formatImportance(originalMailData.importance)" disabled>
              <a-radio-button value="一般">一般</a-radio-button>
              <a-radio-button value="重要">重要</a-radio-button>
              <a-radio-button value="紧急">紧急</a-radio-button>
            </a-radio-group>
            <a-checkbox :checked="originalMailData.isNeedReport === 1" disabled style="margin-left: 12px"> 需要反馈 </a-checkbox>
          </div>
        </div>

        <!-- 转发邮件附件 -->
        <div v-if="originalMailData.attachments && originalMailData.attachments.length > 0" class="forward-mail-attachments">
          <div class="attachments-count">附件: {{ originalMailData.attachments.length }}个</div>
          <div class="attachments-list">
            <span
              v-for="(attachment, index) in originalMailData.attachments"
              :key="attachment.attachId || index"
              class="attachment-link"
              @click="handlePreviewOriginalAttachment(attachment)">
              <Icon icon="ant-design:paper-clip-outlined" />
              {{ attachment.attachOriginName }}
            </span>
          </div>
        </div>

        <!-- 转发邮件正文 -->
        <div class="forward-mail-body" v-html="originalMailData.content || ''"></div>
      </div>
    </div>
  </div>

  <!-- 人员选择弹窗（支持收件人/抄送/密送） -->
  <AdvancedUsersSelectModal @register="registerUsersSelect" @select="handleUserModalSelect" />

  <!-- Foxit 文档预览 -->
  <FoxitDocEditor ref="foxitEditorRef" :showTaohong="false" :showTrackChange="false" />
</template>

<script lang="ts" setup>
  import { ref, reactive, onBeforeUnmount, onMounted, computed, nextTick } from 'vue';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useRouter } from 'vue-router';
  import Editor from '/@/components/Tinymce/src/Editor.vue';
  import { getUserList, getUserListByIds, sendMail, deleteDraftMail } from '/@/api/pub/mail/index';
  import { uploadFile } from '/@/api/extend/knowledge';
  import { useUserStore } from '/@/store/modules/user';
  import { useModal } from '/@/components/Modal';
  import AdvancedUsersSelectModal from '/@/views/system/knowledge/components/AdvancedUsersSelectModal.vue';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';

  interface Props {
    mode?: 'compose' | 'reply' | 'forward' | 'edit-draft'; // 模式：写邮件、回复、转发、编辑草稿
    replyData?: {
      id?: string;
      senderId?: string;
      senderName?: string;
      senderDeptName?: string;
      senderDept?: string;
      subject?: string;
      content?: string;
      sendTime?: string | number;
      importance?: string | number;
      isNeedReport?: number;
      allReceiver?: string;
      allCcReceiver?: string;
      allBccReceiver?: string;
      receivers?: Array<{ userId: string; userName: string }>;
      ccReceivers?: Array<{ userId: string; userName: string }>;
      bccReceivers?: Array<{ userId: string; userName: string }>;
      allCcReceiverId?: string; // 抄送人ID列表（逗号分隔）
      attachments?: any[]; // 附件列表
    };
    forwardData?: {
      id?: string;
      senderName?: string;
      senderDeptName?: string;
      senderDept?: string;
      sendTime?: string | number;
      subject?: string;
      content?: string;
      importance?: string | number;
      isNeedReport?: number;
      allReceiver?: string;
      allCcReceiver?: string;
      allBccReceiver?: string;
      receivers?: Array<{ userId: string; userName: string }>;
      ccReceivers?: Array<{ userId: string; userName: string }>;
      bccReceivers?: Array<{ userId: string; userName: string }>;
      attachments?: any[];
    };
  }

  const props = withDefaults(defineProps<Props>(), {
    mode: 'compose',
  });

  const emit = defineEmits(['success', 'cancel']);

  const { createMessage, createConfirm } = useMessage();
  const router = useRouter();

  const showCc = ref(true);
  const showBcc = ref(true);
  const showOriginalInfo = ref(true);

  // 是否为回复模式
  const isReplyMode = computed(() => props.mode === 'reply');
  // 是否为转发模式
  const isForwardMode = computed(() => props.mode === 'forward');
  // 转发邮件数据
  const forwardMailData = ref<any>(null);
  // 回复邮件数据
  const replyMailData = ref<any>(null);
  // Foxit 文档预览引用
  const foxitEditorRef = ref();
  // 原始邮件数据（回复/转发）
  const originalMailData = computed(() => {
    if (isForwardMode.value) return forwardMailData.value;
    if (isReplyMode.value) return replyMailData.value;
    return null;
  });
  const editorInstance = ref<any>(null);
  // 草稿ID（用于编辑草稿发送成功后删除）
  const draftId = ref<string>('');
  const recipientOptions = ref<any[]>([]);
  const recipientLoading = ref(false);
  const searchTimer = ref<number | null>(null);
  const initialUserOptions = ref<any[]>([]); // 存储初始的用户列表
  const recipientKeyword = ref<string>(''); // 当前搜索关键词
  const recipientRequestToken = ref(0);
  const recipientPagination = ref({
    currentPage: 1,
    pageSize: 15,
    total: 0,
  });
  const recipientHasMore = ref(true); // 是否还有更多数据

  const formData = reactive({
    recipients: [] as any[],
    ccRecipients: [] as any[],
    bccRecipients: [] as any[],
    subject: '',
    importance: '一般',
    needFeedback: false,
    attachments: [] as any[],
    content: '',
  });

  const userStore = useUserStore();

  // 人员选择弹窗
  const [registerUsersSelect, { openModal: openUsersSelectModal }] = useModal();
  const currentSelectType = ref<'to' | 'cc' | 'bcc'>('to');

  function openUserSelect(type: 'to' | 'cc' | 'bcc') {
    // 回复模式下不允许修改收件人
    if (isReplyMode.value && type === 'to') {
      return;
    }

    currentSelectType.value = type;
    let preSelectedIds: string[] = [];
    if (type === 'to') preSelectedIds = (formData.recipients || []).map((i: any) => i.value);
    if (type === 'cc') preSelectedIds = (formData.ccRecipients || []).map((i: any) => i.value);
    if (type === 'bcc') preSelectedIds = (formData.bccRecipients || []).map((i: any) => i.value);
    openUsersSelectModal(true, { preSelectedIds });
  }

  function handleUserModalSelect(users: any[]) {
    const mapped = users.map(u => {
      const name = u.realName || extractNameFromFullName(u.fullName) || '';
      return {
        label: `${name}（${u.organize || ''}）`,
        value: u.id,
      };
    });
    if (currentSelectType.value === 'to') {
      formData.recipients = mapped;
    } else if (currentSelectType.value === 'cc') {
      formData.ccRecipients = mapped;
    } else {
      formData.bccRecipients = mapped;
    }
  }

  function confirmClear(type: 'to' | 'cc' | 'bcc') {
    // 回复模式下不允许清空收件人
    if (isReplyMode.value && type === 'to') {
      return;
    }

    const label = type === 'to' ? '收件人' : type === 'cc' ? '抄送' : '密送';
    createConfirm({
      iconType: 'warning',
      title: '清空确认',
      content: `确定清空${label}吗？`,
      onOk: () => {
        if (type === 'to') formData.recipients = [];
        else if (type === 'cc') formData.ccRecipients = [];
        else formData.bccRecipients = [];
      },
    });
  }

  const handleEditorInited = (editors: any) => {
    editorInstance.value = Array.isArray(editors) ? editors[0] : editors;
    console.log('编辑器已初始化:', editorInstance.value);
  };

  // 加载用户列表
  const loadUserList = async (keyword?: string, reset: boolean = false) => {
    const requestToken = ++recipientRequestToken.value;
    // 如果是重置，清空当前选项和重置页码
    if (reset) {
      recipientOptions.value = [];
      recipientPagination.value.currentPage = 1;
      recipientKeyword.value = keyword || '';
    }

    recipientLoading.value = true;
    try {
      const response = await getUserList({
        keyword: keyword || recipientKeyword.value,
        currentPage: recipientPagination.value.currentPage,
        pageSize: recipientPagination.value.pageSize,
      });

      if (requestToken !== recipientRequestToken.value) {
        return [];
      }

      const userOptions = response.data.list.map((user: any) => {
        const name = user.realName || extractNameFromFullName(user.fullName) || '';
        return {
          label: `${name}（${user.organize || ''}）`,
          value: user.id,
        };
      });

      // 如果是重置，直接赋值；否则追加
      if (reset) {
        recipientOptions.value = userOptions;
      } else {
        recipientOptions.value = [...recipientOptions.value, ...userOptions];
      }

      // 更新分页信息
      recipientPagination.value = {
        ...recipientPagination.value,
        currentPage: response.data.pagination.currentPage,
        pageSize: response.data.pagination.pageSize,
        total: response.data.pagination.total,
      };

      // 判断是否还有更多数据
      recipientHasMore.value = recipientOptions.value.length < response.data.pagination.total;

      return userOptions;
    } catch (error) {
      console.error('获取用户列表失败:', error);
      createMessage.error('获取用户列表失败');
      return [];
    } finally {
      recipientLoading.value = false;
    }
  };

  // 加载更多用户
  const loadMoreUsers = async () => {
    if (!recipientHasMore.value || recipientLoading.value) return;

    recipientPagination.value.currentPage++;
    await loadUserList();
  };

  // 处理下拉框滚动
  const handleRecipientScroll = (e: any) => {
    const { target } = e;
    if (target.scrollTop + target.offsetHeight >= target.scrollHeight - 10) {
      // 滚动到底部，加载更多
      loadMoreUsers();
    }
  };

  const handleRecipientSearch = async (value: string) => {
    // 清除之前的定时器
    if (searchTimer.value) {
      clearTimeout(searchTimer.value);
      searchTimer.value = null;
    }

    // 设置防抖，延迟 500ms 执行搜索
    searchTimer.value = setTimeout(async () => {
      if (!value.trim()) {
        // 如果搜索为空，重置并加载初始数据
        recipientOptions.value = [];
        recipientPagination.value.currentPage = 1;
        await loadUserList('', true);
        initialUserOptions.value = [...recipientOptions.value];
      } else {
        // 根据关键词搜索，重置页码
        await loadUserList(value, true);
      }
    }, 500) as any;
  };

  const resetRecipientOptions = async () => {
    if (searchTimer.value) {
      clearTimeout(searchTimer.value);
      searchTimer.value = null;
    }
    if (initialUserOptions.value.length > 0) {
      recipientOptions.value = [...initialUserOptions.value];
    }
    await loadUserList('', true);
    initialUserOptions.value = [...recipientOptions.value];
  };

  const handleRecipientBlur = () => {
    if (searchTimer.value) {
      clearTimeout(searchTimer.value);
      searchTimer.value = null;
    }
    if (!recipientKeyword.value) {
      return;
    }
    resetRecipientOptions().catch(error => console.error('重置收件人搜索失败:', error));
  };

  const importanceToCode = (val: string) => (val === '重要' ? '2' : val === '紧急' ? '3' : '1');

  // 提取 fullName 中的名字部分（去掉 / 和后面的内容）
  const extractNameFromFullName = (fullName?: string): string => {
    if (!fullName) return '';
    // 如果包含 /，只取 / 前面的部分
    return fullName.split('/')[0].trim();
  };

  const buildReceiverArray = (arr: any[]) =>
    (arr || []).map((item: any) => {
      // 提取用户名：从 label 中提取括号前的部分（支持中文和英文括号）
      const label = String(item.label || '');
      const userName = label.split(/[（(]/)[0].trim();
      return { userId: item.value, userName };
    });

  // 格式化时间
  const formatFullDate = (dateStr: string | number) => {
    if (!dateStr) return '';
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

  // 格式化收件人列表
  const formatRecipients = (recipients?: Array<{ userId: string; userName: string }>) => {
    if (!recipients || recipients.length === 0) return '';
    return recipients.map(r => r.userName).join('、');
  };

  // 格式化重要程度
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

  // 切换转发邮件信息显示
  const toggleOriginalInfo = () => {
    showOriginalInfo.value = !showOriginalInfo.value;
  };

  // 预览原始邮件附件
  const handlePreviewOriginalAttachment = (attachment: any) => {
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

  // 重置表单数据到初始状态
  const resetForm = () => {
    console.log('清空表单数据');
    // 清空表单数据
    formData.recipients = [];
    formData.ccRecipients = [];
    formData.bccRecipients = [];
    formData.subject = '';
    formData.importance = '一般';
    formData.needFeedback = false;
    formData.attachments = [];
    formData.content = '';

    // 重置其他状态
    showCc.value = true;
    showBcc.value = true;
    showOriginalInfo.value = true;
    forwardMailData.value = null;
    replyMailData.value = null;
    draftId.value = ''; // 清空草稿ID

    // 清空编辑器内容
    if (editorInstance.value) {
      try {
        editorInstance.value.setContent('');
      } catch (e) {
        console.warn('清空编辑器内容失败:', e);
      }
    }

    console.log('表单数据已清空');
  };

  const handleSend = async () => {
    // 验证必填字段
    if (!formData.recipients || formData.recipients.length === 0) {
      createMessage.error('请输入收件人');
      return;
    }
    if (!formData.subject.trim()) {
      createMessage.error('请输入主题');
      return;
    }

    // 处理附件上传，生成 attachments 数组
    const attachments: Array<{ attachName: string; attachId: string; attachSort: number; attachOriginName: string; attachPath: string }> = [];
    for (let i = 0; i < formData.attachments.length; i++) {
      const f = formData.attachments[i];

      // 如果是已存在的附件（从草稿带过来的），直接使用，不需要重新上传
      if (f.isExistingAttachment && f.attachId && f.attachName) {
        attachments.push({
          attachName: f.attachName,
          attachId: f.attachId,
          attachSort: i + 1,
          attachOriginName: f.originalName || f.attachName,
          attachPath: f.filePath || '',
        });
        console.log('使用已存在的附件:', f.attachName);
        continue;
      }

      // 如果附件已经有ID和名称（但不是从草稿来的），也直接使用
      if (f.attachId && f.attachName) {
        attachments.push({
          attachName: f.attachName,
          attachId: f.attachId,
          attachSort: i + 1,
          attachOriginName: f.originalName || f.attachName,
          attachPath: f.filePath || '',
        });
        continue;
      }

      // 新上传的文件，需要调用上传接口
      if (f.originFileObj) {
        const res = await uploadFile(f.originFileObj as File);
        const { fileName, fileId, originalName, filePath } = res.data || {};
        f.attachName = fileName;
        f.attachId = fileId;
        f.originalName = originalName;
        f.filePath = filePath;
        attachments.push({
          attachName: fileName,
          attachId: fileId,
          attachSort: i + 1,
          attachOriginName: originalName || fileName,
          attachPath: filePath || '',
        });
        console.log('上传新附件:', originalName);
      }
    }

    const payload: any = {
      title: formData.subject.trim(),
      senderId: (userStore.getUserInfo as any).userId || (userStore.getUserInfo as any).id || '',
      optType: props.mode === 'reply' ? '1' : props.mode === 'forward' ? '2' : '0',
      importance: importanceToCode(formData.importance),
      status: '1',
      hasAttachment: attachments.length > 0 ? '1' : '0',
      isNeedReport: formData.needFeedback ? '1' : '0',
      receivers: buildReceiverArray(formData.recipients),
      ccReceivers: buildReceiverArray(formData.ccRecipients),
      bccReceivers: buildReceiverArray(formData.bccRecipients),
      attachments,
      content: formData.content || '',
    };

    // 如果是转发模式，添加 forwardId
    if (props.mode === 'forward' && forwardMailData.value?.id) {
      payload.forwardId = forwardMailData.value.id;
    }
    // 如果是回复模式，携带原邮件的 ID 作为 replyId
    if (props.mode === 'reply') {
      const replyId = replyMailData.value?.id || props.replyData?.id;
      if (replyId) {
        payload.replyId = replyId;
      }
    }

    try {
      await sendMail(payload as any);
      createMessage.success('邮件发送成功！');

      // 如果是编辑草稿模式，发送成功后删除草稿
      if (props.mode === 'edit-draft' && draftId.value) {
        try {
          console.log('编辑草稿发送成功，删除草稿ID:', draftId.value);
          await deleteDraftMail(draftId.value);
          console.log('草稿删除成功');
        } catch (deleteError) {
          console.error('删除草稿失败:', deleteError);
          // 删除失败不影响发送成功的提示，只记录错误日志
          createMessage.warning('邮件已发送，但删除草稿失败');
        }
      }

      // 清空表单数据
      resetForm();
      emit('success');
      // 编辑草稿发送后跳转到已发送列表，其他情况也跳转到已发送列表
      router.push('/pub/mail?type=sended');
    } catch (e) {
      console.error(e);
      createMessage.error('发送失败，请重试');
    }
  };

  const handleSaveDraft = async () => {
    console.log('===== 开始保存草稿 =====');
    console.log('当前formData.attachments:', formData.attachments);

    // 与发送一致的校验
    if (!formData.recipients || formData.recipients.length === 0) {
      createMessage.error('请输入收件人');
      return;
    }
    if (!formData.subject.trim()) {
      createMessage.error('请输入主题');
      return;
    }

    // 处理附件上传
    const attachments: Array<{ attachName: string; attachId: string; attachSort: number; attachOriginName: string; attachPath: string }> = [];
    for (let i = 0; i < formData.attachments.length; i++) {
      const f = formData.attachments[i];
      console.log('处理草稿附件:', {
        i,
        attachId: f.attachId,
        attachName: f.attachName,
        originalName: f.originalName,
        filePath: f.filePath,
        isExistingAttachment: f.isExistingAttachment,
      });

      // 如果是已存在的附件（从草稿带过来的），直接使用，不需要重新上传
      if (f.isExistingAttachment && f.attachId && f.attachName) {
        const attachmentItem = {
          attachName: f.attachName,
          attachId: f.attachId,
          attachSort: i + 1,
          attachOriginName: f.originalName || f.attachName,
          attachPath: f.filePath || '',
        };
        console.log('使用已存在的草稿附件:', attachmentItem);
        attachments.push(attachmentItem);
        continue;
      }

      // 如果附件已经有ID和名称（但不是从草稿来的），也直接使用
      if (f.attachId && f.attachName) {
        const attachmentItem = {
          attachName: f.attachName,
          attachId: f.attachId,
          attachSort: i + 1,
          attachOriginName: f.originalName || f.attachName,
          attachPath: f.filePath || '',
        };
        console.log('已上传附件:', attachmentItem);
        attachments.push(attachmentItem);
        continue;
      }

      // 新上传的文件，需要调用上传接口
      if (f.originFileObj) {
        const res = await uploadFile(f.originFileObj as File);
        console.log('草稿上传文件返回:', res.data);
        const { fileName, fileId, originalName, filePath } = res.data || {};
        f.attachName = fileName;
        f.attachId = fileId;
        f.originalName = originalName;
        f.filePath = filePath;
        const attachmentItem = {
          attachName: fileName,
          attachId: fileId,
          attachSort: i + 1,
          attachOriginName: originalName || fileName,
          attachPath: filePath || '',
        };
        console.log('新上传附件:', attachmentItem);
        attachments.push(attachmentItem);
      }
    }

    console.log('草稿最终attachments:', attachments);

    const payload = {
      title: formData.subject.trim(),
      senderId: (userStore.getUserInfo as any).userId || (userStore.getUserInfo as any).id || '',
      optType: props.mode === 'reply' ? '1' : props.mode === 'forward' ? '2' : '0',
      importance: importanceToCode(formData.importance),
      status: '0',
      hasAttachment: attachments.length > 0 ? '1' : '0',
      isNeedReport: formData.needFeedback ? '1' : '0',
      receivers: buildReceiverArray(formData.recipients),
      ccReceivers: buildReceiverArray(formData.ccRecipients),
      bccReceivers: buildReceiverArray(formData.bccRecipients),
      attachments,
      content: formData.content || '',
    };

    console.log('草稿保存payload:', payload);

    try {
      await sendMail(payload as any);
      createMessage.success('草稿已保存！');
      // 清空表单数据
      resetForm();
      emit('success');
      // 保存草稿后跳转到草稿箱
      router.push('/pub/mail?type=draft');
    } catch (e) {
      console.error(e);
      createMessage.error('保存草稿失败，请重试');
    }
  };

  const handleCancel = () => {
    // 清空表单数据
    resetForm();
    emit('cancel');
    // 编辑草稿取消后返回草稿箱，其他情况返回收件箱
    if (props.mode === 'edit-draft') {
      router.push('/pub/mail?type=draft');
    } else {
      router.push('/pub/mail?type=inbox');
    }
  };

  // 初始化转发数据
  const initForwardData = () => {
    if (props.mode === 'forward') {
      const storedData = sessionStorage.getItem('mailForwardData');
      if (storedData) {
        try {
          const data = JSON.parse(storedData);
          forwardMailData.value = data;
          // 读取后立即清除
          sessionStorage.removeItem('mailForwardData');

          // 设置主题（添加 转发： 前缀）
          if (data.subject) {
            const subject = data.subject;
            formData.subject = subject.startsWith('转发：') || subject.startsWith('Fw:') ? subject : `转发：${subject}`;
          }

          // 确保转发模式下富文本编辑器为空（原邮件已在下方显示）
          formData.content = '';
          if (editorInstance.value) {
            try {
              editorInstance.value.setContent('');
            } catch (e) {
              console.warn('清空编辑器内容失败:', e);
            }
          }

          console.log('已加载转发数据:', forwardMailData.value);
        } catch (e) {
          console.error('解析转发数据失败:', e);
        }
      }
    }
  };

  // 初始化回复数据
  const initReplyData = async () => {
    // 优先从 sessionStorage 读取数据
    let replyData = props.replyData;

    if (props.mode === 'reply') {
      const storedData = sessionStorage.getItem('mailReplyData');
      if (storedData) {
        try {
          replyData = JSON.parse(storedData);
          // 读取后立即清除，避免下次打开时还使用旧数据
          sessionStorage.removeItem('mailReplyData');
        } catch (e) {
          console.error('解析回复数据失败:', e);
        }
      }
    }

    console.log('initReplyData - mode:', props.mode, 'replyData:', replyData);

    if (props.mode === 'reply' && replyData) {
      // 设置原始邮件数据
      replyMailData.value = {
        ...replyData,
        attachments: replyData.attachments || [],
        receivers: replyData.receivers || [],
        ccReceivers: replyData.ccReceivers || [],
        bccReceivers: replyData.bccReceivers || [],
      };

      // 设置收件人（回复时收件人为原邮件的发件人）
      if (replyData.senderId) {
        try {
          // 调用接口获取完整用户信息
          const userRes = await getUserListByIds([replyData.senderId]);
          if (userRes.data && userRes.data.list && userRes.data.list.length > 0) {
            const user: any = userRes.data.list[0];
            const name = user.realName || extractNameFromFullName(user.fullName) || '';
            formData.recipients = [
              {
                label: `${name}（${user.organize || ''}）`,
                value: user.id,
              },
            ];
            console.log('已设置收件人（从接口获取）:', formData.recipients);
          } else {
            // 如果接口没有返回数据，使用原始的 senderName
            const fallbackName = extractNameFromFullName(replyData.senderName) || '未知用户';
            formData.recipients = [
              {
                label: fallbackName,
                value: replyData.senderId,
              },
            ];
            console.log('已设置收件人（使用原始数据）:', formData.recipients);
          }
        } catch (error) {
          console.error('获取用户信息失败:', error);
          // 降级处理，使用原始的 senderName
          const fallbackName = extractNameFromFullName(replyData.senderName) || '未知用户';
          formData.recipients = [
            {
              label: fallbackName,
              value: replyData.senderId,
            },
          ];
        }
      }

      // 设置主题（添加 回复： 前缀）
      if (replyData.subject) {
        const subject = replyData.subject;
        formData.subject = subject.startsWith('回复：') || subject.startsWith('Re:') ? subject : `回复：${subject}`;
        console.log('已设置主题:', formData.subject);
      }

      // 确保回复模式下富文本编辑器为空（原邮件已在下方显示）
      formData.content = '';
      if (editorInstance.value) {
        try {
          editorInstance.value.setContent('');
        } catch (e) {
          console.warn('清空编辑器内容失败:', e);
        }
      }

      // 处理抄送人（从allCcReceiverId获取）
      if (replyData.allCcReceiverId) {
        try {
          // 将逗号分隔的ID字符串转换为数组
          const ccUserIds = replyData.allCcReceiverId
            .split(',')
            .map(id => id.trim())
            .filter(id => id);

          if (ccUserIds.length > 0) {
            console.log('开始加载抄送人，ID列表:', ccUserIds);
            // 调用接口获取抄送人的详细信息
            const ccUserRes = await getUserListByIds(ccUserIds);
            if (ccUserRes.data && ccUserRes.data.list && ccUserRes.data.list.length > 0) {
              formData.ccRecipients = ccUserRes.data.list.map((user: any) => {
                const name = user.realName || extractNameFromFullName(user.fullName) || '';
                return {
                  label: `${name}（${user.organize || ''}）`,
                  value: user.id,
                };
              });
              console.log('已设置抄送人（从接口获取）:', formData.ccRecipients);
            }
          }
        } catch (error) {
          console.error('获取抄送人信息失败:', error);
        }
      }

      // 回复模式不自动带入原邮件附件
    }
  };

  // 初始化草稿数据
  const initDraftData = async () => {
    if (props.mode === 'edit-draft') {
      const storedData = sessionStorage.getItem('mailDraftData');
      if (storedData) {
        try {
          const draftData = JSON.parse(storedData);
          // 读取后立即清除
          sessionStorage.removeItem('mailDraftData');

          // 保存草稿ID（用于发送成功后删除草稿）
          if (draftData.id) {
            draftId.value = draftData.id;
            console.log('已保存草稿ID:', draftId.value);
          }

          // 设置主题
          if (draftData.subject) {
            formData.subject = draftData.subject;
          }

          // 设置内容
          if (draftData.content) {
            formData.content = draftData.content;
          }

          // 设置重要程度
          if (draftData.importance) {
            const importanceNum = typeof draftData.importance === 'string' ? parseInt(draftData.importance) : draftData.importance;
            if (importanceNum === 2) formData.importance = '重要';
            else if (importanceNum === 3) formData.importance = '紧急';
            else formData.importance = '一般';
          }

          // 设置是否需要反馈
          formData.needFeedback = draftData.needFeedback || false;

          // 设置附件
          if (draftData.attachments && Array.isArray(draftData.attachments)) {
            formData.attachments = draftData.attachments.map((att, index) => ({
              uid: att.attachId || `draft-${index}`,
              name: att.attachOriginName || att.attachName,
              status: 'done',
              attachId: att.attachId,
              attachName: att.attachName,
              originalName: att.attachOriginName,
              filePath: att.attachPath,
              isExistingAttachment: true, // 标记为已存在的附件，不需要重新上传
            }));
            console.log('草稿附件已加载:', formData.attachments);
          }

          // 处理收件人、抄送、密送（需要调用接口获取用户信息）
          const userIds: string[] = [];
          const receiverMap: { [key: string]: 'to' | 'cc' | 'bcc' } = {};

          if (draftData.receivers && Array.isArray(draftData.receivers)) {
            draftData.receivers.forEach(r => {
              userIds.push(r.userId);
              receiverMap[r.userId] = 'to';
            });
          }

          if (draftData.ccReceivers && Array.isArray(draftData.ccReceivers)) {
            draftData.ccReceivers.forEach(r => {
              userIds.push(r.userId);
              receiverMap[r.userId] = 'cc';
            });
          }

          if (draftData.bccReceivers && Array.isArray(draftData.bccReceivers)) {
            draftData.bccReceivers.forEach(r => {
              userIds.push(r.userId);
              receiverMap[r.userId] = 'bcc';
            });
          }

          // 调用接口获取用户详细信息
          if (userIds.length > 0) {
            try {
              const userRes = await getUserListByIds(userIds);
              if (userRes.data && userRes.data.list && Array.isArray(userRes.data.list)) {
                const toUsers: any[] = [];
                const ccUsers: any[] = [];
                const bccUsers: any[] = [];

                userRes.data.list.forEach((user: any) => {
                  const name = user.realName || extractNameFromFullName(user.fullName) || '';
                  const userInfo = {
                    label: `${name}（${user.organize || ''}）`,
                    value: user.id,
                  };

                  const type = receiverMap[user.id];
                  if (type === 'to') toUsers.push(userInfo);
                  else if (type === 'cc') ccUsers.push(userInfo);
                  else if (type === 'bcc') bccUsers.push(userInfo);
                });

                formData.recipients = toUsers;
                formData.ccRecipients = ccUsers;
                formData.bccRecipients = bccUsers;

                console.log('已加载草稿收件人信息:', { toUsers, ccUsers, bccUsers });
              }
            } catch (error) {
              console.error('获取草稿收件人信息失败:', error);
            }
          }

          console.log('草稿数据已加载:', draftData);
        } catch (e) {
          console.error('解析草稿数据失败:', e);
        }
      }
    }
  };

  // 初始化AI助手传递的数据
  const initAIAssistantData = () => {
    // 回复和转发模式下不处理AI助手数据，避免覆盖content
    if (props.mode === 'reply' || props.mode === 'forward') {
      return;
    }

    const storedData = sessionStorage.getItem('aiAssistantData');
    if (storedData) {
      try {
        const aiData = JSON.parse(storedData);
        console.log('[ComposeMail] 接收到AI助手数据:', aiData);

        // 读取后立即清除，避免下次打开时还使用旧数据
        sessionStorage.removeItem('aiAssistantData');

        // 根据data内容填充表单
        // 可以根据data的其他字段填充表单
        if (aiData.title) {
          formData.subject = aiData.title;
        }
        if (aiData.content) {
          formData.content = aiData.content;
        }
      } catch (e) {
        console.error('[ComposeMail] 解析AI助手数据失败:', e);
      }
    }
  };

  // 组件挂载时加载初始用户列表
  onMounted(async () => {
    // 先清空表单数据，确保是干净的初始状态
    resetForm();

    await loadUserList('', true);
    initialUserOptions.value = [...recipientOptions.value];

    // 初始化AI助手传递的数据（优先处理，但回复/转发模式下跳过）
    initAIAssistantData();

    // 初始化转发数据
    initForwardData();

    // 初始化回复数据（异步）
    await initReplyData();

    // 初始化草稿数据（异步）
    await initDraftData();

    // 确保回复和转发模式下富文本编辑器为空（使用nextTick确保编辑器已初始化）
    if (props.mode === 'reply' || props.mode === 'forward') {
      await nextTick();
      // 使用setTimeout确保编辑器已完全初始化
      setTimeout(() => {
        formData.content = '';
        if (editorInstance.value) {
          try {
            editorInstance.value.setContent('');
          } catch (e) {
            console.warn('清空编辑器内容失败:', e);
          }
        }
      }, 100);
    }
  });

  // 组件卸载前清理定时器和清空表单数据
  onBeforeUnmount(() => {
    if (searchTimer.value) {
      clearTimeout(searchTimer.value);
    }
    // 清空表单数据，防止数据残留
    resetForm();
  });
</script>

<style lang="less" scoped>
  .compose-mail {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    background: #fff;
    border-radius: 6px;
    overflow: hidden;
  }

  .compose-header {
    padding: 16px;
    border-bottom: 1px solid #f0f0f0;

    .header-actions {
      display: flex;
      gap: 8px;
    }
  }

  .compose-content {
    flex: 1;
    overflow: auto;
    padding: 20px;
  }

  .form-section {
    margin-bottom: 16px;

    .form-row {
      display: flex;
      align-items: flex-start;
      margin-bottom: 12px;
      min-height: 32px;

      &.collapsed {
        min-height: 32px;
      }

      .form-label {
        width: 80px;
        font-size: 14px;
        color: #262626;
        padding-top: 6px;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        gap: 4px;

        .toggle-icon {
          cursor: pointer;
          font-size: 12px;
          color: #8c8c8c;
        }
      }

      .form-input-wrapper {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 8px;

        .ant-input {
          flex: 1;
        }

        .icon-group {
          display: flex;
          gap: 4px;

          .add-icon,
          .delete-icon {
            cursor: pointer;
            font-size: 16px;
            padding: 4px;
            color: #595959;
          }

          .add-icon:hover:not(.disabled) {
            color: #1890ff;
          }

          .delete-icon:hover:not(.disabled) {
            color: #ff4d4f;
          }

          .add-icon.disabled,
          .delete-icon.disabled {
            color: #d9d9d9;
            cursor: not-allowed;
          }
        }
      }
    }
  }

  .attachment-section,
  .options-section {
    margin-bottom: 16px;
    padding: 16px;
    background: #fafafa;
    border-radius: 4px;

    .section-label {
      font-size: 14px;
      font-weight: 500;
      color: #262626;
      margin-bottom: 12px;
    }

    .attachment-content {
      display: flex;
      align-items: center;
      gap: 12px;

      .upload-tip {
        font-size: 12px;
        color: #8c8c8c;
      }

      .upload-warning {
        font-size: 12px;
        color: #ff4d4f;
        font-weight: 500;
      }
    }

    .options-content {
      display: flex;
      align-items: center;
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

  .editor-section {
    margin-top: 16px;
    background: #fff;
    border: 1px solid #d9d9d9;
    border-radius: 4px;
    overflow: hidden;
  }
</style>
