<template>
  <div class="flow-form announcement-flow-form">
    <a-form :colon="false" :labelCol="{ style: { width: '120px' } }" :model="dataForm" ref="formRef" :disabled="config.disabled">
      <div class="form-container-inner">
        <!-- 左侧：基本信息 -->
        <div class="left-section-flow">
          <!-- 快速发起 -->
          <a-row :gutter="16">
            <a-col :span="24">
              <a-form-item label="快速发起">
                <div class="flex items-center gap-2">
                  <a-button type="primary" ghost @click="handleWordImport" class="bg-blue-50 border-blue-300"> 📄 导入WORD </a-button>
                  <span class="text-red-500 text-sm">快速将word的内容导入到下面的内容编辑框中</span>
                  <input ref="wordFileInput" type="file" accept=".doc,.docx" style="display: none" @change="handleWordFileChange" />
                </div>
              </a-form-item>
            </a-col>

            <!-- 标题 -->
            <a-col :span="24">
              <a-form-item label="标题" name="title" :rules="[{ required: true, message: '请输入公告标题', trigger: 'blur' }]">
                <a-input v-model:value="dataForm.title" placeholder="请输入公告标题" />
              </a-form-item>
            </a-col>

            <!-- 第一行：公告类型，发布处室，发布人 -->
            <a-col :span="8">
              <a-form-item label="公告类型" name="type">
                <a-select v-model:value="dataForm.type" placeholder="请选择公告类型" :options="noticeTypeOptions" :field-names="{ label: 'fullName', value: 'enCode' }" />
              </a-form-item>
            </a-col>

            <a-col :span="8">
              <a-form-item label="发布处室" name="department">
                <zhpt-dep-select v-model:value="dataForm.department" placeholder="请选择发布处室" :multiple="false" />
              </a-form-item>
            </a-col>

            <a-col :span="8">
              <a-form-item label="发布人" name="publisher">
                <zhpt-users-select v-model:value="dataForm.publisher" placeholder="请选择发布人" :multiple="false" :disabled="true" />
              </a-form-item>
            </a-col>

            <!-- 第二行：发布时间，截止期限 -->
            <a-col :span="12">
              <a-form-item label="发布时间" name="publishTime">
                <zhpt-date-picker v-model:value="dataForm.publishTime" placeholder="请选择发布时间" format="YYYY/MM/DD HH:mm:ss" :show-time="true" />
              </a-form-item>
            </a-col>

            <a-col :span="12">
              <a-form-item label="截止期限" name="deadline">
                <a-select v-model:value="dataForm.deadline" placeholder="请选择截止期限">
                  <a-select-option value="forever">永久</a-select-option>
                  <a-select-option value="1day">1天</a-select-option>
                  <a-select-option value="3days">3天</a-select-option>
                  <a-select-option value="7days">7天</a-select-option>
                  <a-select-option value="30days">30天</a-select-option>
                  <a-select-option value="custom">自定义</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>

            <!-- 附件上传 -->
            <a-col :span="12">
              <a-form-item label="附件" name="attachments">
                <FileManager
                  v-model:value="attachmentFileList"
                  type="annex"
                  :limit="10"
                  :maxSize="50"
                  buttonText="上传附件"
                  tipText="支持所有类型文件，单个文件不超过50MB，能上传多个"
                  :enableOfficePreview="true"
                  :showPreview="true"
                  :showDownload="true"
                  :showDelete="!config.disabled"
                  :disabled="config.disabled"
                />
              </a-form-item>
            </a-col>

            <a-col :span="12">
              <a-form-item label="附件可下载" name="attachmentDownload" :rules="[{ required: true, message: '请选择附件是否可以下载', trigger: 'change' }]">
                <a-switch v-model:checked="dataForm.attachmentDownload" checked-children="是" un-checked-children="否" :checked-value="1" :un-checked-value="0" />
              </a-form-item>
            </a-col>

            <!-- 内容编辑器 -->
            <a-col :span="24">
              <a-form-item label="内容" name="content">
                <zhpt-editor
                  v-model:value="dataForm.content"
                  placeholder="请输入公告详细内容"
                  :height="600"
                  @init="handleEditorInit"
                />
              </a-form-item>
            </a-col>
          </a-row>
        </div>

        <!-- 右侧：高级配置 -->
        <div class="right-section-flow" :class="{ collapsed: isAdvancedCollapsed }">
          <!-- 折叠按钮 -->
          <div class="collapse-button" @click="toggleAdvancedCollapse" :title="isAdvancedCollapsed ? '展开高级配置' : '收起高级配置'">
            <Icon :icon="isAdvancedCollapsed ? 'ant-design:double-left-outlined' : 'ant-design:double-right-outlined'" class="collapse-icon" />
            <div class="collapse-tooltip">
              {{ isAdvancedCollapsed ? '展开' : '收起' }}
            </div>
          </div>

          <div class="advanced-config-panel">
            <h3 class="config-title">高级配置</h3>
            <a-row :gutter="16">
              <!-- 公告范围 -->
              <a-col :span="24">
                <a-form-item label="公告范围" name="scope" :rules="[{ required: true, message: '请选择公告范围', trigger: 'change' }]">
                  <a-radio-group v-model:value="dataForm.scope" @change="handleScopeChange">
                    <a-radio value="all">全院</a-radio>
                    <a-radio value="department">本科室</a-radio>
                    <a-radio value="specific">特定人群</a-radio>
                  </a-radio-group>
                </a-form-item>
              </a-col>

              <!-- 特定人员 -->
              <a-col :span="24" v-if="dataForm.scope === 'specific'">
                <a-form-item label="特定人员" name="specificUsers" :rules="[{ required: true, message: '请选择特定人员', trigger: 'change' }]">
                  <zhpt-user-select 
                    v-model:value="dataForm.specificUsers" 
                    placeholder="请选择人员" 
                    :multiple="true"
                    modalTitle="选择特定人员"
                    @change="handleSpecificUsersChange"
                  />
                </a-form-item>
              </a-col>

              <!-- 是否消息推送 -->
              <a-col :span="24">
                <a-form-item label="是否消息推送" name="messagePush" :rules="[{ required: true, message: '请选择是否消息推送', trigger: 'change' }]">
                  <a-switch v-model:checked="dataForm.messagePush" checked-children="是" un-checked-children="否" :checked-value="1" :un-checked-value="0" />
                </a-form-item>
              </a-col>

              <!-- 消息推送范围 -->
              <a-col :span="24" v-if="dataForm.messagePush === 1">
                <a-form-item label="消息推送范围" name="pushScope" :rules="[{ required: true, message: '请选择消息推送范围', trigger: 'change' }]">
                  <a-radio-group v-model:value="dataForm.pushScope">
                    <a-radio value="all" v-if="dataForm.scope === 'all'">全院</a-radio>
                    <a-radio value="department">本科室</a-radio>
                    <a-radio value="specific">特定人群</a-radio>
                  </a-radio-group>
                </a-form-item>
              </a-col>

              <!-- 需推送人员 -->
              <a-col :span="24" v-if="dataForm.messagePush === 1 && dataForm.pushScope === 'specific'">
                <a-form-item label="需推送人员" name="pushUsers" :rules="[{ required: true, message: '请选择需推送人员', trigger: 'change' }]">
                  <ScopedUsersSelect
                    v-model:value="dataForm.pushUsers"
                    v-bind="pushUsersSelectProps"
                    @change="handlePushUsersChange"
                  />
                </a-form-item>
              </a-col>

              <!-- 是否置顶 -->
              <a-col :span="24">
                <a-form-item label="是否置顶" name="isTop" :rules="[{ required: true, message: '请选择是否置顶', trigger: 'change' }]">
                  <a-switch v-model:checked="dataForm.isTop" checked-children="是" un-checked-children="否" :checked-value="1" :un-checked-value="0" />
                </a-form-item>
              </a-col>

              <!-- 置顶期限 -->
              <a-col :span="24" v-if="dataForm.isTop === 1">
                <a-form-item label="置顶期限" name="topDeadline">
                  <zhpt-date-picker
                    v-model:value="dataForm.topDeadline"
                    placeholder="请选择置顶期限"
                    format="YYYY/MM/DD HH:mm:ss"
                    :show-time="true"
                    :disabledDate="disabledDate"
                    :disabledTime="disabledTime" />
                </a-form-item>
              </a-col>

              <!-- 是否需要反馈 -->
              <a-col :span="24">
                <a-form-item label="是否需要反馈" name="needFeedback" :rules="[{ required: true, message: '请选择是否需要反馈', trigger: 'change' }]">
                  <a-switch v-model:checked="dataForm.needFeedback" checked-children="是" un-checked-children="否" :checked-value="1" :un-checked-value="0" />
                </a-form-item>
              </a-col>

              <!-- 需反馈人员范围 -->
              <a-col :span="24" v-if="dataForm.needFeedback === 1">
                <a-form-item label="需反馈人员" name="feedbackScope" :rules="[{ required: true, message: '请选择需反馈人员范围', trigger: 'change' }]">
                  <a-radio-group v-model:value="dataForm.feedbackScope">
                    <a-radio value="all" v-if="dataForm.scope === 'all'">全院</a-radio>
                    <a-radio value="department">本科室</a-radio>
                    <a-radio value="specific">特定人群</a-radio>
                  </a-radio-group>
                </a-form-item>
              </a-col>

              <!-- 需反馈人员 -->
              <a-col :span="24" v-if="dataForm.needFeedback === 1 && dataForm.feedbackScope === 'specific'">
                <a-form-item label="需反馈人员" name="feedbackUsers" :rules="[{ required: true, message: '请选择需反馈人员', trigger: 'change' }]">
                  <ScopedUsersSelect
                    v-model:value="dataForm.feedbackUsers"
                    v-bind="feedbackUsersSelectProps"
                    @change="handleFeedbackUsersChange"
                  />
                </a-form-item>
              </a-col>

              <!-- 是否安全水印 -->
              <a-col :span="24">
                <a-form-item label="是否安全水印" name="watermark" :rules="[{ required: true, message: '请选择是否安全水印', trigger: 'change' }]">
                  <a-switch v-model:checked="dataForm.watermark" checked-children="是" un-checked-children="否" :checked-value="1" :un-checked-value="0" />
                </a-form-item>
              </a-col>
            </a-row>
          </div>
        </div>
      </div>
    </a-form>
  </div>
</template>

<script lang="ts" setup>
  import { reactive, toRefs, onMounted, ref, computed } from 'vue';
  import { useFlowForm } from '/@/views/workFlow/workFlowForm/hooks/useFlowForm';
  import { useBaseStore } from '/@/store/modules/base';
  import { useUserStore } from '/@/store/modules/user';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { FileManager } from '/@/components/FileManager';
  import { Icon } from '/@/components/Icon';
  import { docToHtml } from '/@/api/common';
  import ScopedUsersSelect from '/@/components/Zhpt/Organize/src/ScopedUsersSelect.vue';
  import type { FormInstance } from 'ant-design-vue';

  interface State {
    dataForm: any;
    dataRule: any;
    attachmentFileList: any[];
    isAdvancedCollapsed: boolean;
  }

  defineOptions({ name: 'AnnouncementFormFlow' });

  const props = defineProps({
    config: {
      type: Object,
      default: () => ({}),
    },
  });

  const emit = defineEmits(['setPageLoad', 'eventReceiver']);

  const formRef = ref<FormInstance>();
  const wordFileInput = ref<HTMLInputElement>();
  const editorInstance = ref<any>(null);
  const baseStore = useBaseStore();
  const userStore = useUserStore();
  const { createMessage } = useMessage();

  // 字典数据
  const noticeTypeOptions = ref<any[]>([]);

  // 存储选人组件的完整对象信息
  const specificUsersObjects = ref<any[]>([]);
  const pushUsersObjects = ref<any[]>([]);
  const feedbackUsersObjects = ref<any[]>([]);

  const state = reactive<State>({
    dataForm: {
      flowId: '',
      id: '',
      billNo: '',
      flowTitle: '',
      flowUrgent: 1,
      title: '',
      type: '2',
      department: '',
      publisher: '',
      publishTime: new Date(),
      deadline: 'forever',
      content: '',
      scope: 'all',
      specificUsers: [],
      messagePush: 0,
      pushScope: 'all',
      pushUsers: [],
      isTop: 0,
      topDeadline: undefined,
      needFeedback: 0,
      feedbackScope: 'all',
      feedbackUsers: [],
      watermark: 0,
      attachmentDownload: 1,
      flowStatus: 0,
    },
    dataRule: {
      title: [{ required: true, message: '请输入公告标题', trigger: 'blur' }],
    },
    attachmentFileList: [],
    isAdvancedCollapsed: false,
  });

  const { dataForm, attachmentFileList, isAdvancedCollapsed } = toRefs(state);

  // 禁用当前日期之前的日期
  const disabledDate = (current: any) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return current && current < today;
  };

  // 只有选择今天时，才禁用当前时间之前的时间（精确到秒）
  const disabledTime = (current: any) => {
    if (!current) return {};
    
    const now = new Date();
    const selectedDate = new Date(current);
    const isToday = selectedDate.getFullYear() === now.getFullYear() &&
                   selectedDate.getMonth() === now.getMonth() &&
                   selectedDate.getDate() === now.getDate();
    
    // 如果不是今天，不禁用任何时间
    if (!isToday) return {};
    
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentSecond = now.getSeconds();
    
    return {
      disabledHours: () => {
        const hours: number[] = [];
        for (let i = 0; i < currentHour; i++) {
          hours.push(i);
        }
        return hours;
      },
      disabledMinutes: (selectedHour: number) => {
        if (selectedHour < currentHour) {
          return Array.from({ length: 60 }, (_, i) => i);
        }
        if (selectedHour === currentHour) {
          const minutes: number[] = [];
          for (let i = 0; i < currentMinute; i++) {
            minutes.push(i);
          }
          return minutes;
        }
        return [];
      },
      disabledSeconds: (selectedHour: number, selectedMinute: number) => {
        if (selectedHour < currentHour) {
          return Array.from({ length: 60 }, (_, i) => i);
        }
        if (selectedHour === currentHour && selectedMinute < currentMinute) {
          return Array.from({ length: 60 }, (_, i) => i);
        }
        if (selectedHour === currentHour && selectedMinute === currentMinute) {
          const seconds: number[] = [];
          for (let i = 0; i <= currentSecond; i++) {
            seconds.push(i);
          }
          return seconds;
        }
        return [];
      },
    };
  };

  // 推送人员选择器配置
  const pushUsersSelectProps = computed(() => {
    const pushScope = state.dataForm.pushScope || 'all';
    const scope = state.dataForm.scope || 'all';
    const specificUsers = state.dataForm.specificUsers || [];

    let modalTitle = '选择需推送人员';
    let scopeTitle = '可选人员';
    let availableUsers: any[] = [];
    let isDepartmentScope = false;
    let isAllUsersScope = false;

    if (scope === 'department') {
      modalTitle = '选择本科室推送人员';
      scopeTitle = '本科室人员';
      isDepartmentScope = true;
    } else if (pushScope === 'specific' && scope === 'specific' && specificUsers.length > 0) {
      modalTitle = '从公告人员中选择推送人员';
      scopeTitle = '公告范围人员';
      availableUsers = specificUsersObjects.value || [];
    } else {
      modalTitle = '选择需推送人员';
      scopeTitle = '全院人员';
      isAllUsersScope = true;
      availableUsers = pushUsersObjects.value.length > 0 ? pushUsersObjects.value : [];
    }

    return {
      modalTitle,
      scopeTitle,
      availableUsers,
      isDepartmentScope,
      isAllUsersScope,
    };
  });

  // 反馈人员选择器配置
  const feedbackUsersSelectProps = computed(() => {
    const feedbackScope = state.dataForm.feedbackScope || 'all';
    const scope = state.dataForm.scope || 'all';
    const specificUsers = state.dataForm.specificUsers || [];

    let modalTitle = '选择需反馈人员';
    let scopeTitle = '可选人员';
    let availableUsers: any[] = [];
    let isDepartmentScope = false;
    let isAllUsersScope = false;

    if (scope === 'department') {
      modalTitle = '选择本科室反馈人员';
      scopeTitle = '本科室人员';
      isDepartmentScope = true;
    } else if (feedbackScope === 'specific' && scope === 'specific' && specificUsers.length > 0) {
      modalTitle = '从公告人员中选择反馈人员';
      scopeTitle = '公告范围人员';
      availableUsers = specificUsersObjects.value || [];
    } else {
      modalTitle = '选择需反馈人员';
      scopeTitle = '全院人员';
      isAllUsersScope = true;
      availableUsers = feedbackUsersObjects.value.length > 0 ? feedbackUsersObjects.value : [];
    }

    return {
      modalTitle,
      scopeTitle,
      availableUsers,
      isDepartmentScope,
      isAllUsersScope,
    };
  });

  const { init, dataFormSubmit } = useFlowForm({
    config: props.config,
    selfState: state,
    emit,
    formRef,
    selfInit,
    selfGetInfo,
    beforeSubmit,
  });

  // 加载字典数据
  async function loadDictionaryData() {
    try {
      const [typeList] = await Promise.all([baseStore.getDictionaryData('NoticeType') as Promise<any[]>]);
      noticeTypeOptions.value = Array.isArray(typeList) ? typeList : [];
    } catch (error) {
      console.error('[字典数据] 加载失败:', error);
    }
  }

  // 切换高级配置折叠状态
  function toggleAdvancedCollapse() {
    state.isAdvancedCollapsed = !state.isAdvancedCollapsed;
  }

  // 公告范围变化处理
  function handleScopeChange(e: any) {
    const value = e.target ? e.target.value : e;
    // 清空特定人员选择
    if (value !== state.dataForm.scope) {
      state.dataForm.specificUsers = [];
      specificUsersObjects.value = [];
      
      if (state.dataForm.messagePush === 1 && state.dataForm.pushScope === 'specific') {
        state.dataForm.pushUsers = [];
        pushUsersObjects.value = [];
      }
      if (state.dataForm.needFeedback === 1 && state.dataForm.feedbackScope === 'specific') {
        state.dataForm.feedbackUsers = [];
        feedbackUsersObjects.value = [];
      }
    }
  }

  // 特定人员变化处理
  function handleSpecificUsersChange(ids: string[], selectedObjects: any[]) {
    // ZhptUserSelect 只能选择用户，无需过滤
    const userObjects = selectedObjects || [];
    specificUsersObjects.value = userObjects;
    state.dataForm.specificUsers = ids;
    
    // 当特定人员变化时，需要清空依赖于特定人员的推送和反馈人员
    if (state.dataForm.messagePush === 1 && state.dataForm.pushScope === 'specific') {
      state.dataForm.pushUsers = [];
      pushUsersObjects.value = [];
    }
    if (state.dataForm.needFeedback === 1 && state.dataForm.feedbackScope === 'specific') {
      state.dataForm.feedbackUsers = [];
      feedbackUsersObjects.value = [];
    }
  }

  // 推送人员变化处理
  function handlePushUsersChange(ids: string[], selectedObjects: any[]) {
    pushUsersObjects.value = selectedObjects || [];
    state.dataForm.pushUsers = ids;
  }

  // 反馈人员变化处理
  function handleFeedbackUsersChange(ids: string[], selectedObjects: any[]) {
    feedbackUsersObjects.value = selectedObjects || [];
    state.dataForm.feedbackUsers = ids;
  }

  // Word导入
  function handleWordImport() {
    wordFileInput.value?.click();
  }

  // 处理Word文件导入
  async function handleWordFileChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];

    if (!file) return;

    if (!file.name.endsWith('.docx') && !file.name.endsWith('.doc')) {
      createMessage.error('请选择.doc或.docx格式的Word文档');
      target.value = '';
      return;
    }

    try {
      const response = await docToHtml(file);
      if (!response || !response.msg) {
        throw new Error('Word文档转换失败');
      }

      let html = response.msg;
      if (editorInstance.value && editorInstance.value.setContent) {
        editorInstance.value.setContent(html);
      }

      // 如果标题为空，使用文件名作为标题
      if (!state.dataForm.title) {
        const fileName = file.name.replace(/\.(docx?|DOCX?)$/, '');
        state.dataForm.title = fileName;
        state.dataForm.flowTitle = fileName;
      }

      createMessage.success('Word文档导入成功！');
    } catch (error: any) {
      console.error('Word文档转换失败:', error);
      createMessage.error('Word文档转换失败: ' + (error.message || '未知错误'));
    }

    target.value = '';
  }

  // 编辑器初始化回调
  function handleEditorInit(editor: any) {
    editorInstance.value = editor;
  }

  // 编辑回显时处理数据
  function selfGetInfo(formData: any) {
    // 处理附件回显（支持多文件）
    if (formData.attachmentUrl && Array.isArray(formData.attachmentUrl) && formData.attachmentUrl.length > 0) {
      // 优先使用 attachmentUrl（多文件数组）
      state.attachmentFileList = formData.attachmentUrl.map((file: any) => {
        const fullPath = file.path && file.fileName ? `${file.path}${file.fileName}` : file.filePath || '';
        return {
          fileId: file.id,
          name: file.originalFilename || file.fileName || '未命名文件',
          fileName: file.originalFilename || file.fileName,
          fileExtension: file.ext || (file.fileName || '').split('.').pop() || '',
          fileSize: file.size || 0,
          url: file.url || '',
          filePath: fullPath,
        };
      });
    } else if (formData.attachment && formData.attachmentUrl && !Array.isArray(formData.attachmentUrl)) {
      // 兼容单个附件对象（attachmentUrl 是对象而非数组）
      const file = formData.attachmentUrl;
      const fullPath = file.path && file.fileName ? `${file.path}${file.fileName}` : '';
      state.attachmentFileList = [
        {
          fileId: formData.attachment || file.id,
          name: file.originalFilename || file.fileName || '未命名文件',
          fileName: file.originalFilename || file.fileName,
          fileExtension: file.ext || '',
          fileSize: file.size || 0,
          url: file.url || '',
          filePath: fullPath,
        },
      ];
    } else if (formData.attachmentList && Array.isArray(formData.attachmentList) && formData.attachmentList.length > 0) {
      // 兼容旧版本的 attachmentList 字段
      state.attachmentFileList = formData.attachmentList.map((file: any) => {
        const fullPath = file.path && file.fileName ? `${file.path}${file.fileName}` : file.filePath || '';
        return {
          fileId: file.fileId || file.id,
          name: file.originalFilename || file.name || file.fileName || '未命名文件',
          fileName: file.originalFilename || file.name || file.fileName,
          fileExtension: file.ext || (file.fileName || '').split('.').pop() || '',
          fileSize: file.size || file.fileSize || 0,
          url: file.url || '',
          filePath: fullPath,
        };
      });
    }

    // 处理范围数据
    if (formData.range !== undefined) {
      state.dataForm.scope = formData.range === 0 ? 'all' : formData.range === 1 ? 'department' : 'specific';
    }

    // 处理特定人员数据回显
    if (formData.visibleScopes && Array.isArray(formData.visibleScopes) && formData.visibleScopes.length > 0) {
      state.dataForm.specificUsers = formData.visibleScopes.map((item: any) => item.userId).filter(Boolean);
      specificUsersObjects.value = formData.visibleScopes
        .map((item: any) => ({
          id: item.userId,
          userId: item.userId,
          fullName: item.userName || item.userId,
          userName: item.userName || item.userId,
          headIcon: '/api/file/Image/userAvatar/001.png',
          organize: '',
          type: 'user',
        }))
        .filter(item => item.userId);
    }

    // 处理推送人员和反馈人员数据回显
    if (formData.notifyScopes && Array.isArray(formData.notifyScopes) && formData.notifyScopes.length > 0) {
      state.dataForm.pushUsers = formData.notifyScopes.map((item: any) => item.userId).filter(Boolean);
      pushUsersObjects.value = formData.notifyScopes
        .map((item: any) => ({
          id: item.userId,
          userId: item.userId,
          fullName: item.userName || item.userId,
          userName: item.userName || item.userId,
          headIcon: '/api/file/Image/userAvatar/001.png',
          organize: '',
          type: 'user',
        }))
        .filter(item => item.userId);
    }

    if (formData.feedbackScopes && Array.isArray(formData.feedbackScopes) && formData.feedbackScopes.length > 0) {
      state.dataForm.feedbackUsers = formData.feedbackScopes.map((item: any) => item.userId).filter(Boolean);
      feedbackUsersObjects.value = formData.feedbackScopes
        .map((item: any) => ({
          id: item.userId,
          userId: item.userId,
          fullName: item.userName || item.userId,
          userName: item.userName || item.userId,
          headIcon: '/api/file/Image/userAvatar/001.png',
          organize: '',
          type: 'user',
        }))
        .filter(item => item.userId);
    }

    // 处理其他字段映射
    if (formData.subject) state.dataForm.title = formData.subject;
    if (formData.bulletinType) state.dataForm.type = formData.bulletinType.toString();
    if (formData.isTop !== undefined) state.dataForm.isTop = Number(formData.isTop);
    if (formData.isMessagePush !== undefined) state.dataForm.messagePush = Number(formData.isMessagePush);
    if (formData.messagePushScope !== undefined) state.dataForm.pushScope = formData.messagePushScope === 0 ? 'all' : formData.messagePushScope === 1 ? 'department' : 'specific';
    if (formData.isRequireFeedback !== undefined) state.dataForm.needFeedback = Number(formData.isRequireFeedback);
    if (formData.feedbackScope !== undefined) state.dataForm.feedbackScope = formData.feedbackScope === 0 ? 'all' : formData.feedbackScope === 1 ? 'department' : 'specific';
    if (formData.isWatermark !== undefined) state.dataForm.watermark = Number(formData.isWatermark);
    if (formData.isAttachmentDownload !== undefined) state.dataForm.attachmentDownload = Number(formData.isAttachmentDownload);
  }

  // 初始化表单
  function selfInit() {
    const userInfo = userStore.getUserInfo;
    if (!userInfo) return;

    // 设置默认值
    state.dataForm.publisher = userInfo.userId || '';
    state.dataForm.department = userInfo.departmentId || userInfo.organizeId || '';
    state.dataForm.flowTitle = userInfo.userName + '的公告申请';
  }

  // 转换用户对象为后端期望格式
  function transformUserObjectToScopeConfig(userObjects: any[], scopeType: number) {
    return userObjects.map(user => {
      const actualUserId = user.id?.replace('--user', '').replace('--department', '').replace('--role', '').replace('--position', '').replace('--group', '') || user.userId;
      
      return {
        scopeType: scopeType,
        userId: actualUserId,
        userName: user.fullName || user.userName,
        orgType: 'user',
      };
    });
  }

  // 获取推送范围配置
  function getNotifyScopeConfig() {
    const pushScope = state.dataForm.pushScope || 'all';
    const userInfo = userStore.getUserInfo;

    if (pushScope === 'all') {
      return [{ scopeType: 0, groupId: null, groupName: null, orgType: null }];
    } else if (pushScope === 'department') {
      return [
        {
          scopeType: 1,
          groupId: userInfo?.departmentId || userInfo?.organizeId,
          groupName: userInfo?.departmentName || userInfo?.organizeName,
          orgType: 'dept',
        },
      ];
    } else if (pushScope === 'specific') {
      return transformUserObjectToScopeConfig(pushUsersObjects.value, 2);
    }

    return [];
  }

  // 获取反馈范围配置
  function getFeedbackScopeConfig() {
    const feedbackScope = state.dataForm.feedbackScope || 'all';
    const userInfo = userStore.getUserInfo;

    if (feedbackScope === 'all') {
      return [{ scopeType: 0, groupId: null, groupName: null, orgType: null }];
    } else if (feedbackScope === 'department') {
      return [
        {
          scopeType: 1,
          groupId: userInfo?.departmentId || userInfo?.organizeId,
          groupName: userInfo?.departmentName || userInfo?.organizeName,
          orgType: 'dept',
        },
      ];
    } else if (feedbackScope === 'specific') {
      return transformUserObjectToScopeConfig(feedbackUsersObjects.value, 2);
    }

    return [];
  }

  // 获取可见范围配置
  function getVisibleScopeConfig() {
    const scope = state.dataForm.scope || 'all';
    const userInfo = userStore.getUserInfo;

    if (scope === 'all') {
      return [{ scopeType: 0, groupId: null, groupName: null, orgType: null }];
    } else if (scope === 'department') {
      return [
        {
          scopeType: 1,
          groupId: userInfo?.departmentId || userInfo?.organizeId,
          groupName: userInfo?.departmentName || userInfo?.organizeName,
          orgType: 'dept',
        },
      ];
    } else if (scope === 'specific') {
      return transformUserObjectToScopeConfig(specificUsersObjects.value, 2);
    }

    return [];
  }

  // 提交前处理数据
  function beforeSubmit() {
    const formData = { ...state.dataForm };

    // 处理附件（支持多文件，逗号分隔）
    if (state.attachmentFileList && state.attachmentFileList.length > 0) {
      formData.attachment = state.attachmentFileList.map((file: any) => file.fileId).filter(Boolean).join(',');
    }

    // 数据映射：将前端字段映射到后端字段
    formData.subject = formData.title;
    formData.bulletinType = parseInt(formData.type) || 2;
    formData.range = formData.scope === 'all' ? 0 : formData.scope === 'department' ? 1 : 2;
    formData.isTop = formData.isTop ? 1 : 0;
    formData.isMessagePush = formData.messagePush ? 1 : 0;
    formData.messagePushScope = formData.messagePush ? (formData.pushScope === 'all' ? 0 : formData.pushScope === 'department' ? 1 : 2) : 0;
    formData.isRequireFeedback = formData.needFeedback ? 1 : 0;
    formData.feedbackScope = formData.needFeedback ? (formData.feedbackScope === 'all' ? 0 : formData.feedbackScope === 'department' ? 1 : 2) : 0;
    formData.isWatermark = formData.watermark ? 1 : 0;
    formData.isAttachmentDownload = formData.attachmentDownload ? 1 : 0;

    // 添加范围配置
    formData.visibleScopeConfig = getVisibleScopeConfig();
    formData.notifyScopeConfig = getNotifyScopeConfig();
    formData.feedbackScopeConfig = getFeedbackScopeConfig();

    return formData;
  }

  // 暴露方法供外部调用
  defineExpose({ dataFormSubmit });

  onMounted(() => {
    // 加载字典数据
    loadDictionaryData();
    // 初始化表单
    init();
  });
</script>

<style lang="less" scoped>
  .flow-form.announcement-flow-form {
    .form-container-inner {
      display: flex;
      gap: 10px;
      height: 100%;
      width: 100%;

      .left-section-flow {
        flex: 1;
        background: #ffffff;
        padding: 20px;
        overflow-y: auto;
      }

      .right-section-flow {
        width: 380px;
        flex-shrink: 0;
        position: relative;
        transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        overflow: hidden;

        &.collapsed {
          width: 40px;
          min-width: 40px;

          .advanced-config-panel {
            opacity: 0;
            transform: translateX(100%);
            pointer-events: none;
          }

          .collapse-button {
            right: 2px;
          }
        }

        .collapse-button {
          position: absolute;
          right: 2px;
          top: 50%;
          transform: translateY(-50%);
          width: 36px;
          height: 36px;
          background: #ffffff;
          border: 1px solid #d9d9d9;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          z-index: 10;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
          transition: all 0.2s ease;

          &:hover {
            background: #f5f5f5;
            border-color: #1890ff;
            box-shadow: 0 4px 12px rgba(24, 144, 255, 0.15);
          }

          .collapse-icon {
            font-size: 16px;
            color: #666;
            transition: color 0.2s ease;
          }

          &:hover .collapse-icon {
            color: #1890ff;
          }

          .collapse-tooltip {
            position: absolute;
            left: -90px;
            top: 50%;
            transform: translateY(-50%);
            padding: 6px 10px;
            background: rgba(0, 0, 0, 0.75);
            color: white;
            font-size: 12px;
            border-radius: 6px;
            white-space: nowrap;
            opacity: 0;
            pointer-events: none;
            transition: all 0.2s ease;

            &::after {
              content: '';
              position: absolute;
              left: 100%;
              top: 50%;
              transform: translateY(-50%);
              border: 5px solid transparent;
              border-left-color: rgba(0, 0, 0, 0.75);
            }
          }

          &:hover .collapse-tooltip {
            opacity: 1;
          }
        }

        .advanced-config-panel {
          background: #ffffff;
          padding: 20px;
          height: 100%;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          transform: translateX(0);
          opacity: 1;

          .config-title {
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 20px;
            text-align: center;
            color: #333;
            border-bottom: 1px solid #f0f0f0;
            padding-bottom: 12px;
            flex-shrink: 0;
          }
        }
      }
    }

    :deep(.ant-form-item) {
      margin-bottom: 16px;
    }
  }
</style>


