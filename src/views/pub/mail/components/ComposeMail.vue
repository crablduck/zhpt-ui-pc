<template>
  <div class="compose-mail">
    <div class="compose-header">
      <div class="header-actions">
        <a-button type="primary" @click="handleSend">发送</a-button>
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
              placeholder="请输入收件人"
              :options="recipientOptions"
              :filter-option="false"
              :show-search="true"
              @search="handleRecipientSearch"
              :loading="recipientLoading"
              style="width: 100%"
              @popupScroll="handleRecipientScroll"></a-select>
            <div class="icon-group">
              <Icon icon="ant-design:plus-outlined" class="add-icon" />
              <Icon icon="ant-design:delete-outlined" class="delete-icon" />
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
            <a-input v-model:value="formData.cc" placeholder="请输入抄送人" v-show="showCc" />
            <div class="icon-group" v-show="showCc">
              <Icon icon="ant-design:plus-outlined" class="add-icon" />
              <Icon icon="ant-design:delete-outlined" class="delete-icon" />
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
            <a-input v-model:value="formData.bcc" placeholder="请输入密送人" v-show="showBcc" />
            <div class="icon-group" v-show="showBcc">
              <Icon icon="ant-design:plus-outlined" class="add-icon" />
              <Icon icon="ant-design:delete-outlined" class="delete-icon" />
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
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, reactive, onBeforeUnmount, onMounted } from 'vue';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useRouter } from 'vue-router';
  import Editor from '/@/components/Tinymce/src/Editor.vue';
  import { getUserList } from '/@/api/pub/mail/index';

  const emit = defineEmits(['success', 'cancel']);

  const { createMessage } = useMessage();
  const router = useRouter();

  const showCc = ref(false);
  const showBcc = ref(false);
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
    recipients: [] as string[],
    cc: '',
    bcc: '',
    subject: '',
    importance: '一般',
    needFeedback: false,
    attachments: [] as any[],
    content: '',
  });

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
        label: user.realName + '(' + user.account + '##' + user.organize + ')',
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

  const handleSend = () => {
    // 验证必填字段
    if (!formData.recipients || formData.recipients.length === 0) {
      createMessage.error('请输入收件人');
      return;
    }
    if (!formData.subject.trim()) {
      createMessage.error('请输入主题');
      return;
    }

    // TODO: 发送邮件
    createMessage.success('邮件发送成功！');
    emit('success');
    // 跳转回收件箱
    router.push('/pub/mail?type=inbox');
  };

  const handleSaveDraft = () => {
    // TODO: 保存草稿
    createMessage.success('草稿已保存！');
    emit('success');
    router.push('/pub/mail?type=inbox');
  };

  const handleCancel = () => {
    emit('cancel');
    router.push('/pub/mail?type=inbox');
  };

  // 组件挂载时加载初始用户列表
  onMounted(async () => {
    await loadUserList('', true);
    initialUserOptions.value = [...recipientOptions.value];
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

          .add-icon:hover {
            color: #1890ff;
          }

          .delete-icon:hover {
            color: #ff4d4f;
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

  .editor-section {
    margin-top: 16px;
    background: #fff;
    border: 1px solid #d9d9d9;
    border-radius: 4px;
    overflow: hidden;
  }
</style>
