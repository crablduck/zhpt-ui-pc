<template>
  <div class="compose-mail">
    <div class="compose-header">
      <div class="header-actions">
        <a-button type="primary" @click="handleSend">{{ isForwardMode ? '转发' : '发送' }}</a-button>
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

      <!-- 转发邮件展示区域 -->
      <div v-if="isForwardMode && forwardMailData" class="forward-mail-section">
        <!-- 分隔标题 -->
        <div class="forward-divider">
          <span class="divider-line"></span>
          <span class="divider-text">原始邮件</span>
          <span class="divider-line"></span>
        </div>

        <div class="forward-mail-header">
          <div class="forward-mail-title">{{ forwardMailData.subject }}</div>
          <a class="toggle-info" @click="toggleForwardInfo">
            {{ showForwardInfo ? '隐藏信息' : '详细信息' }}
            <Icon :icon="showForwardInfo ? 'ant-design:up-outlined' : 'ant-design:down-outlined'" />
          </a>
        </div>

        <!-- 转发邮件详细信息 -->
        <div v-show="showForwardInfo" class="forward-mail-info">
          <div class="info-row">
            <span class="info-label">发件人：</span>
            <span class="info-value">【{{ forwardMailData.senderDeptName || '' }}】{{ forwardMailData.senderName }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">时间：</span>
            <span class="info-value">{{ formatFullDate(forwardMailData.sendTime) }}</span>
          </div>
          <div class="info-row" v-if="forwardMailData.receivers && forwardMailData.receivers.length > 0">
            <span class="info-label">收件人：</span>
            <span class="info-value">{{ formatRecipients(forwardMailData.receivers) }}</span>
          </div>
          <div class="info-row" v-if="forwardMailData.ccReceivers && forwardMailData.ccReceivers.length > 0">
            <span class="info-label">抄送：</span>
            <span class="info-value">{{ formatRecipients(forwardMailData.ccReceivers) }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">其他：</span>
            <a-radio-group :value="formatImportance(forwardMailData.importance)" disabled>
              <a-radio-button value="一般">一般</a-radio-button>
              <a-radio-button value="重要">重要</a-radio-button>
              <a-radio-button value="紧急">紧急</a-radio-button>
            </a-radio-group>
            <a-checkbox :checked="forwardMailData.isNeedReport === 1" disabled style="margin-left: 12px"> 需要反馈 </a-checkbox>
          </div>
        </div>

        <!-- 转发邮件附件 -->
        <div v-if="forwardMailData.attachments && forwardMailData.attachments.length > 0" class="forward-mail-attachments">
          <div class="attachments-count">附件: {{ forwardMailData.attachments.length }}个</div>
          <div class="attachments-list">
            <span v-for="(attachment, index) in forwardMailData.attachments" :key="attachment.attachId || index" class="attachment-link">
              <Icon icon="ant-design:paper-clip-outlined" />
              {{ attachment.attachOriginName }}
            </span>
          </div>
        </div>

        <!-- 转发邮件正文 -->
        <div class="forward-mail-body" v-html="forwardMailData.content"></div>
      </div>

      <!-- 富文本编辑器 -->
      <div class="editor-section">
        <Editor v-model:value="formData.content" :height="400" placeholder="请输入邮件内容" @inited="handleEditorInited" />
      </div>
    </div>
  </div>

  <!-- 人员选择弹窗（支持收件人/抄送/密送） -->
  <AdvancedUsersSelectModal @register="registerUsersSelect" @select="handleUserModalSelect" />
</template>

<script lang="ts" setup>
  import { ref, reactive, onBeforeUnmount, onMounted, computed } from 'vue';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useRouter } from 'vue-router';
  import Editor from '/@/components/Tinymce/src/Editor.vue';
  import { getUserList, getUserListByIds, sendMail } from '/@/api/pub/mail/index';
  import { uploadFile } from '/@/api/extend/knowledge';
  import { useUserStore } from '/@/store/modules/user';
  import { useModal } from '/@/components/Modal';
  import AdvancedUsersSelectModal from '/@/views/system/knowledge/components/AdvancedUsersSelectModal.vue';

  interface Props {
    mode?: 'compose' | 'reply' | 'forward'; // 模式：写邮件、回复、转发
    replyData?: {
      senderId?: string;
      senderName?: string;
      subject?: string;
      content?: string;
    };
    forwardData?: {
      id?: string;
      senderName?: string;
      senderDeptName?: string;
      sendTime?: string | number;
      subject?: string;
      content?: string;
      importance?: string | number;
      isNeedReport?: number;
      receivers?: Array<{ userId: string; userName: string }>;
      ccReceivers?: Array<{ userId: string; userName: string }>;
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
  const showForwardInfo = ref(true);

  // 是否为回复模式
  const isReplyMode = computed(() => props.mode === 'reply');
  // 是否为转发模式
  const isForwardMode = computed(() => props.mode === 'forward');
  // 转发邮件数据
  const forwardMailData = ref<any>(null);
  const editorInstance = ref<any>(null);
  const recipientOptions = ref<any[]>([]);
  const recipientLoading = ref(false);
  const searchTimer = ref<number | null>(null);
  const initialUserOptions = ref<any[]>([]); // 存储初始的用户列表
  const recipientKeyword = ref<string>(''); // 当前搜索关键词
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
    const mapped = users.map(u => ({ label: u.fullName, value: u.id }));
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

      const userOptions = response.data.list.map(user => ({
        label: `${user.realName}(${user.account || ''}##${user.organize || ''})`,
        value: user.id,
      }));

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

  const importanceToCode = (val: string) => (val === '重要' ? '2' : val === '紧急' ? '3' : '1');

  const buildReceiverArray = (arr: any[]) => (arr || []).map((item: any) => ({ userId: item.value, userName: String(item.label).split('(')[0] }));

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

  // 切换转发邮件信息显示
  const toggleForwardInfo = () => {
    showForwardInfo.value = !showForwardInfo.value;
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

    try {
      await sendMail(payload as any);
      createMessage.success('邮件发送成功！');
      emit('success');
      router.push('/pub/mail?type=sended');
    } catch (e) {
      console.error(e);
      createMessage.error('发送失败，请重试');
    }
  };

  const handleSaveDraft = async () => {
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
    const attachments: Array<{ attachName: string; attachId: string; attachSort: number }> = [];
    for (let i = 0; i < formData.attachments.length; i++) {
      const f = formData.attachments[i];
      if (f.attachId && f.attachName) {
        attachments.push({ attachName: f.attachName, attachId: f.attachId, attachSort: i + 1 });
        continue;
      }
      if (f.originFileObj) {
        const res = await uploadFile(f.originFileObj as File);
        const { fileName, fileId } = res.data || {};
        f.attachName = fileName;
        f.attachId = fileId;
        attachments.push({ attachName: fileName, attachId: fileId, attachSort: i + 1 });
      }
    }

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

    try {
      await sendMail(payload as any);
      createMessage.success('草稿已保存！');
      emit('success');
      router.push('/pub/mail?type=draft');
    } catch (e) {
      console.error(e);
      createMessage.error('保存草稿失败，请重试');
    }
  };

  const handleCancel = () => {
    emit('cancel');
    router.push('/pub/mail?type=inbox');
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

          // 设置主题（添加 Fw: 前缀）
          if (data.subject) {
            const subject = data.subject;
            formData.subject = subject.startsWith('Fw:') ? subject : `Fw: ${subject}`;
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
      // 设置收件人（回复时收件人为原邮件的发件人）
      if (replyData.senderId) {
        try {
          // 调用接口获取完整用户信息
          const userRes = await getUserListByIds([replyData.senderId]);
          if (userRes.data && userRes.data.list && userRes.data.list.length > 0) {
            const user = userRes.data.list[0];
            formData.recipients = [
              {
                label: `${user.realName}(${user.account || ''}##${user.organize || ''})`,
                value: user.id,
              },
            ];
            console.log('已设置收件人（从接口获取）:', formData.recipients);
          } else {
            // 如果接口没有返回数据，使用原始的 senderName
            formData.recipients = [
              {
                label: replyData.senderName || '未知用户',
                value: replyData.senderId,
              },
            ];
            console.log('已设置收件人（使用原始数据）:', formData.recipients);
          }
        } catch (error) {
          console.error('获取用户信息失败:', error);
          // 降级处理，使用原始的 senderName
          formData.recipients = [
            {
              label: replyData.senderName || '未知用户',
              value: replyData.senderId,
            },
          ];
        }
      }

      // 设置主题（添加 Re: 前缀）
      if (replyData.subject) {
        const subject = replyData.subject;
        formData.subject = subject.startsWith('Re:') ? subject : `Re: ${subject}`;
        console.log('已设置主题:', formData.subject);
      }

      // 设置引用内容
      if (replyData.content) {
        formData.content = `<br/><br/>--- 原始邮件 ---<br/>${replyData.content}`;
        console.log('已设置引用内容');
      }
    }
  };

  // 组件挂载时加载初始用户列表
  onMounted(async () => {
    await loadUserList('', true);
    initialUserOptions.value = [...recipientOptions.value];

    // 初始化转发数据
    initForwardData();

    // 初始化回复数据（异步）
    await initReplyData();
  });

  // 组件卸载前清理定时器
  onBeforeUnmount(() => {
    if (searchTimer.value) {
      clearTimeout(searchTimer.value);
    }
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
