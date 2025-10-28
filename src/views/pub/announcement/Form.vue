<template>
  <BasicPopup v-bind="$attrs" @register="registerPopup" :title="getTitle" showOkBtn @ok="handleSubmit" okText="发布" class="announcement-popup">
    <template #insertToolbar>
      <a-button @click="handlePreview" class="mr-2">
        <template #icon>
          <Icon icon="ant-design:eye-outlined" />
        </template>
        预览
      </a-button>
      <a-button @click="handleSaveDraft" class="mr-2" v-if="!unref(id)">
        <template #icon>
          <Icon icon="ant-design:save-outlined" />
        </template>
        保存草稿
      </a-button>
      <!-- <a-button @click="handleSubmitByFlow" type="primary" class="mr-2" v-if="!id">
        <template #icon>
          <Icon icon="ant-design:cluster-outlined" />
        </template>
        流程提交
      </a-button> -->
    </template>
    <div class="form-container">
      <!-- 左侧：基本信息 -->
      <div class="left-section">
        <BasicForm @register="registerBasicForm" class="basic-form">
          <template #wordImport>
            <div class="flex items-center gap-2">
              <a-button type="primary" ghost @click="handleWordImport" class="bg-blue-50 border-blue-300"> 📄 导入WORD </a-button>
              <span class="text-red-500 text-sm">快速将word的内容导入到下面的内容编辑框中</span>
              <input ref="wordFileInput" type="file" accept=".doc,.docx" style="display: none" @change="handleWordFileChange" />
            </div>
          </template>
          <template #attachmentUpload>
            <div class="attachment-upload-wrapper">
              <Upload
                v-model:file-list="attachmentFileList"
                :before-upload="handleAttachmentUpload"
                @remove="handleAttachmentRemove"
                :accept="'*'"
                :multiple="false"
                :max-count="1"
                :disabled="uploadingAttachment"
                :show-upload-list="{
                  showRemoveIcon: true,
                  showPreviewIcon: false,
                }">
                <Button type="primary" :loading="uploadingAttachment" :disabled="attachmentFileList.length >= 1">
                  <PaperClipOutlined v-if="!uploadingAttachment" />
                  {{ uploadingAttachment ? '上传中...' : '附件上传' }}
                </Button>
              </Upload>
              <div class="upload-tip">支持所有类型文件，只能上传1个</div>
            </div>
          </template>
        </BasicForm>
      </div>

      <!-- 右侧：高级配置 -->
      <div class="right-section" :class="{ collapsed: isAdvancedCollapsed }">
        <!-- 折叠按钮 -->
        <div class="collapse-button" @click="toggleAdvancedCollapse" :title="isAdvancedCollapsed ? '展开高级配置' : '收起高级配置'">
          <Icon :icon="isAdvancedCollapsed ? 'ant-design:double-left-outlined' : 'ant-design:double-right-outlined'" class="collapse-icon" />
          <div class="collapse-tooltip">
            {{ isAdvancedCollapsed ? '展开' : '收起' }}
          </div>
        </div>

        <div class="advanced-config-panel">
          <h3 class="config-title">高级配置</h3>
          <BasicForm @register="registerAdvancedForm" class="advanced-form" />
        </div>
      </div>
    </div>
    <Preview @register="registerPreview" />
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { ref, unref, computed, onMounted } from 'vue';
  import { Upload, Button } from 'ant-design-vue';
  import { PaperClipOutlined } from '@ant-design/icons-vue';
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { Icon } from '/@/components/Icon';
  import { useModal } from '/@/components/Modal';
  import { getAnnouncementInfoApi, createAnnouncementApi, updateAnnouncementApi } from '../../../api/pub/announcement/announcement';
  import { upload } from '/@/api/common';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useOrganizeStore } from '/@/store/modules/organize';
  import { useUserStore } from '/@/store/modules/user';
  import { useBaseStore } from '/@/store/modules/base';
  import mammoth from 'mammoth';
  import Preview from './Preview.vue';

  const id = ref('');
  const wordFileInput = ref<HTMLInputElement>();
  const editorInstance = ref<any>(null);
  const specificUsersObjects = ref<any[]>([]); // 存储特定人员的完整对象信息
  const pushUsersObjects = ref<any[]>([]); // 存储推送人员的完整对象信息
  const feedbackUsersObjects = ref<any[]>([]); // 存储反馈人员的完整对象信息
  const isAdvancedCollapsed = ref(false); // 高级配置面板折叠状态
  const attachmentFileList = ref<any[]>([]); // 附件列表（用于 UI 显示）
  const uploadedFileId = ref<string>(''); // 直接存储上传的 fileId
  const uploadingAttachment = ref(false); // 附件上传状态
  const { createMessage } = useMessage();
  const organizeStore = useOrganizeStore();
  const userStore = useUserStore();
  const baseStore = useBaseStore();
  const [registerPreview, { openModal: openPreviewModal }] = useModal();

  // 字典数据
  const noticeTypeOptions = ref<any[]>([]);
  const deadlineOptions = ref<any[]>([]);

  // 加载字典数据
  async function loadDictionaryData() {
    try {
      const [typeList] = await Promise.all([baseStore.getDictionaryData('NoticeType') as Promise<any[]>]);

      noticeTypeOptions.value = Array.isArray(typeList) ? typeList : [];

      console.log('[Form字典] 公告类型:', noticeTypeOptions.value);
    } catch (error) {
      console.error('[Form字典] 加载失败:', error);
    }
  }

  // 组件挂载时加载字典
  onMounted(() => {
    loadDictionaryData();
  });

  // 基本信息表单配置
  const basicSchemas: FormSchema[] = [
    {
      field: 'wordImportBtn',
      label: '快速发起',
      component: 'Input',
      slot: 'wordImport',
      colProps: { span: 24 },
    },
    {
      field: 'title',
      label: '标题',
      component: 'Input',
      componentProps: { placeholder: '请输入公告标题' },
      rules: [{ required: true, trigger: 'blur', message: '请输入公告标题' }],
      colProps: { span: 24 },
    },
    // 第一行：公告类型，发布处室，发布人
    {
      field: 'type',
      label: '公告类型',
      component: 'Select',
      componentProps: () => ({
        placeholder: '请选择公告类型',
        options: noticeTypeOptions.value,
        fieldNames: { label: 'fullName', value: 'enCode' },
      }),
      defaultValue: '2',
      colProps: { span: 8 },
    },
    {
      field: 'department',
      label: '发布处室',
      component: 'DepSelect',
      componentProps: {
        placeholder: '已自动选择当前用户所在处室',
        buttonType: 'input',
        modalTitle: '选择发布处室',
        multiple: false,
        showAddButton: true,
        addButtonText: '+',
        disabled: true,
      },
      colProps: { span: 8 },
    },
    {
      field: 'publisher',
      label: '发布人',
      component: 'UsersSelect',
      componentProps: {
        placeholder: '已自动选择当前用户',
        buttonType: 'input',
        modalTitle: '选择发布人',
        multiple: false,
        showAddButton: true,
        addButtonText: '+',
        disabled: true,
      },
      colProps: { span: 8 },
    },
    // 第二行：发布时间，截止期限
    {
      field: 'publishTime',
      label: '发布时间',
      component: 'DatePicker',
      componentProps: {
        placeholder: '请选择发布时间',
        format: 'YYYY/MM/DD H:mm:ss',
        showTime: true,
        disabled: true,
      },
      colProps: { span: 12 },
    },
    {
      field: 'deadline',
      label: '截止期限',
      component: 'Select',
      componentProps: {
        placeholder: '请选择截止期限',
        options: [
          { id: 'forever', fullName: '永久' },
          { id: '1day', fullName: '1天' },
          { id: '3days', fullName: '3天' },
          { id: '7days', fullName: '7天' },
          { id: '30days', fullName: '30天' },
          { id: 'custom', fullName: '自定义' },
        ],
      },
      defaultValue: 'forever',
      colProps: { span: 12 },
    },
    // 附件相关（使用自定义上传）
    {
      field: 'attachmentUpload',
      label: '附件',
      component: 'Input',
      slot: 'attachmentUpload',
      colProps: { span: 12 },
    },
    {
      field: 'attachmentDownload',
      label: '附件可下载',
      required: true,
      component: 'Switch',
      componentProps: {
        checkedChildren: '是',
        unCheckedChildren: '否',
        checkedValue: 1,
        unCheckedValue: 0,
      },
      rules: [{ required: true, trigger: 'change', message: '请选择附件是否可以下载' }],
      colProps: { span: 12 },
    },
    {
      field: 'content',
      label: '内容',
      component: 'Editor',
      componentProps: () => ({
        placeholder: '请输入公告详细内容',
        options: {
          // 全屏配置
          fullscreen_native: false,
          // 编辑器初始化设置
          setup: (editor: any) => {
            // 全屏事件处理
            editor.on('FullscreenStateChanged', (e: any) => {
              const container = editor.getContainer();
              if (e.state) {
                // 进入全屏
                container.style.zIndex = '10000';
                container.style.position = 'fixed';
                container.style.top = '0';
                container.style.left = '0';
                container.style.width = '100vw';
                container.style.height = '100vh';
                container.style.backgroundColor = '#fff';
              } else {
                // 退出全屏，恢复原始样式
                container.style.zIndex = '';
                container.style.position = '';
                container.style.top = '';
                container.style.left = '';
                container.style.width = '';
                container.style.height = '';
                container.style.backgroundColor = '';
              }
            });
          },
        },
        onInited: editors => {
          // TinyMCE的inited事件传递的是编辑器数组，取第一个
          editorInstance.value = Array.isArray(editors) ? editors[0] : editors;
          console.log('编辑器实例已初始化:', editorInstance.value);
        },
      }),
      colProps: { span: 24, style: { height: '900px' } },
    },
  ];

  // 高级配置表单配置
  const advancedSchemas: FormSchema[] = [
    // 公告范围配置
    {
      field: 'scope',
      label: '公告范围',
      required: true,
      component: 'Radio',
      componentProps: {
        options: [
          { id: 'all', fullName: '全院' },
          { id: 'department', fullName: '本科室' },
          { id: 'specific', fullName: '特定人群' },
        ],
        onChange: (e: any) => {
          const value = e.target ? e.target.value : e;
          handleScopeChange(value);
        },
      },
      defaultValue: 'all',
      rules: [{ required: true, trigger: 'change', message: '请选择公告范围' }],
      colProps: { span: 24 },
    },
    {
      field: 'specificUsers',
      label: '特定人员',
      required: true,
      component: 'UsersSelect',
      componentProps: ({ formModel }) => {
        const scope = formModel?.scope || 'all';

        // 根据公告范围设置选人组件的配置
        let selectType = 'all';
        let modalTitle = '选择特定人员';

        if (scope === 'department') {
          selectType = 'dept'; // 只能选择本科室人员
          modalTitle = '选择本科室人员';
        } else if (scope === 'specific') {
          selectType = 'all'; // 可以选择所有人员
          modalTitle = '选择特定人员';
        }

        return {
          placeholder: '请选择人员',
          multiple: true,
          buttonType: 'button',
          modalTitle,
          hasSys: true,
          selectType,
          onChange: (ids: string[], selectedObjects: any[]) => {
            // 过滤掉非用户类型的选择，只保留用户
            const userObjects = (selectedObjects || []).filter(obj => obj.type === 'user');
            const userIds = userObjects.map(obj => obj.id);

            // 如果有非用户类型被选择，给出提示并重新设置值
            if (userObjects.length !== (selectedObjects || []).length) {
              console.warn('只能选择用户类型，已自动过滤其他类型');
              // 这里可以添加消息提示
              // createMessage.warning('只能选择用户，其他类型已被过滤');

              // 重新设置表单值，只保留用户类型
              setTimeout(() => {
                setFieldsValue({ specificUsers: userIds });
              }, 50);
            }

            // 存储过滤后的用户完整对象信息
            specificUsersObjects.value = userObjects;
            console.log('选中的用户完整对象:', userObjects);

            // 手动更新表单值，确保验证能正确识别
            setTimeout(() => {
              const currentValues = getFieldsValue();
              if (currentValues.specificUsers && currentValues.specificUsers.length > 0) {
                // 清除可能存在的验证错误
                clearValidate(['specificUsers']);
              }
            }, 50);

            // 延迟执行，确保表单值已更新
            setTimeout(() => {
              handleSpecificUsersChange();
            }, 100);
          },
        };
      },
      ifShow: ({ values }) => values.scope === 'specific',
      rules: [{ required: true, trigger: 'change', message: '请选择特定人员' }],
      colProps: { span: 24 },
    },
    {
      field: 'messagePush',
      label: '是否消息推送',
      required: true,
      component: 'Switch',
      componentProps: {
        checkedChildren: '是',
        unCheckedChildren: '否',
        checkedValue: 1,
        unCheckedValue: 0,
      },
      rules: [{ required: true, trigger: 'change', message: '请选择是否消息推送' }],
      colProps: { span: 24 },
    },
    {
      field: 'pushScope',
      label: '消息推送范围',
      required: true,
      component: 'Radio',
      componentProps: ({ formModel }) => {
        // 根据公告范围限制消息推送范围的选项
        const scope = formModel?.scope || 'all';
        let options: Array<{ id: string; fullName: string }> = [];

        if (scope === 'all') {
          options = [
            { id: 'all', fullName: '全院' },
            { id: 'department', fullName: '本科室' },
            { id: 'specific', fullName: '特定人群' },
          ];
        } else if (scope === 'department') {
          options = [
            { id: 'department', fullName: '本科室' },
            { id: 'specific', fullName: '特定人群' },
          ];
        } else if (scope === 'specific') {
          options = [{ id: 'specific', fullName: '特定人群' }];
        }

        return { options };
      },
      defaultValue: 'all',
      ifShow: ({ values }) => values.messagePush === 1,
      rules: [{ required: true, trigger: 'change', message: '请选择消息推送范围' }],
      colProps: { span: 24 },
    },
    {
      field: 'pushUsers',
      label: '需推送人员',
      required: true,
      component: 'ScopedUsersSelect',
      componentProps: ({ formModel }) => {
        const pushScope = formModel?.pushScope || 'all';
        const scope = formModel?.scope || 'all';
        const specificUsers = formModel?.specificUsers || [];

        let modalTitle = '选择需推送人员';
        let scopeTitle = '可选人员';
        let availableUsers: any[] = [];
        let availableUserIds: any[] = [];

        if (pushScope === 'department' || (pushScope === 'specific' && scope === 'department')) {
          modalTitle = '选择本科室推送人员';
          scopeTitle = '本科室人员';
          // 从store中获取本科室人员ID列表（异步）
          availableUsers = [];
          availableUserIds = []; // 先设为空，让组件异步获取
        } else if (pushScope === 'specific' && scope === 'specific' && specificUsers.length > 0) {
          modalTitle = '从公告人员中选择推送人员';
          scopeTitle = '公告范围人员';
          // 直接传递用户对象信息，而不是让组件异步获取
          availableUsers = specificUsersObjects.value || [];
          availableUserIds = [];
        } else {
          // 全院范围时，如果有已选用户，传递给组件用于显示
          modalTitle = '选择需推送人员';
          scopeTitle = '全院人员';
          // 如果 pushUsersObjects 有数据，说明是编辑回显，需要传递这些对象
          availableUsers = pushUsersObjects.value.length > 0 ? pushUsersObjects.value : [];
          availableUserIds = []; // 让组件异步获取全院用户
        }

        const isDepartmentScope = pushScope === 'department' || (pushScope === 'specific' && scope === 'department');
        const isAllUsersScope = pushScope === 'all' || (pushScope === 'specific' && scope === 'all');

        console.log('pushUsers componentProps 配置:', {
          pushScope,
          modalTitle,
          scopeTitle,
          availableUsers: availableUsers.length,
          pushUsersObjects: pushUsersObjects.value.length,
        });

        return {
          modalTitle,
          scopeTitle,
          availableUsers,
          availableUserIds,
          placeholder: '请选择需推送人员',
          isDepartmentScope,
          isAllUsersScope,
          // 添加onChange回调，确保值被正确设置
          onChange: (ids: string[], selectedObjects: any[]) => {
            // 存储推送人员的完整对象信息
            pushUsersObjects.value = selectedObjects || [];
            console.log('pushUsers onChange - IDs:', ids);
            console.log('pushUsers onChange - Objects:', selectedObjects);
            console.log(
              'pushUsers onChange - Objects structure:',
              selectedObjects?.map(obj => ({
                id: obj.id,
                fullName: obj.fullName,
                userName: obj.userName,
                type: obj.type,
              })),
            );

            // 手动更新表单值，确保验证能正确识别
            setTimeout(() => {
              const currentValues = getFieldsValue();
              if (currentValues.pushUsers && currentValues.pushUsers.length > 0) {
                // 清除可能存在的验证错误
                clearValidate(['pushUsers']);
              }
            }, 50);
          },
        };
      },
      ifShow: ({ values }) => values.messagePush === 1 && values.pushScope === 'specific',
      rules: [
        {
          required: true,
          trigger: ['change', 'blur'],
          message: '请选择需推送人员',
          // 添加自定义验证器，更宽松地验证值
          validator: (_, value) => {
            if (!value || (Array.isArray(value) && value.length === 0)) {
              return Promise.reject('请选择需推送人员');
            }
            return Promise.resolve();
          },
        },
      ],
      colProps: { span: 24 },
    },
    {
      field: 'isTop',
      label: '是否置顶',
      required: true,
      component: 'Switch',
      componentProps: {
        checkedChildren: '是',
        unCheckedChildren: '否',
        checkedValue: 1,
        unCheckedValue: 0,
      },
      rules: [{ required: true, trigger: 'change', message: '请选择是否置顶' }],
      colProps: { span: 24 },
    },
    {
      field: 'topDeadline',
      label: '置顶期限',
      component: 'DatePicker',
      componentProps: {
        placeholder: '请选择置顶期限',
        format: 'YYYY/MM/DD H:mm:ss',
        showTime: true,
      },
      ifShow: ({ values }) => values.isTop === 1,
      colProps: { span: 24 },
    },
    {
      field: 'needFeedback',
      label: '是否需要反馈',
      required: true,
      component: 'Switch',
      componentProps: {
        checkedChildren: '是',
        unCheckedChildren: '否',
        checkedValue: 1,
        unCheckedValue: 0,
      },
      rules: [{ required: true, trigger: 'change', message: '请选择是否需要反馈' }],
      colProps: { span: 24 },
    },
    {
      field: 'feedbackScope',
      label: '需反馈人员',
      required: true,
      component: 'Radio',
      componentProps: ({ formModel }) => {
        // 根据公告范围限制反馈范围的选项
        const scope = formModel?.scope || 'all';
        let options: Array<{ id: string; fullName: string }> = [];

        if (scope === 'all') {
          options = [
            { id: 'all', fullName: '全院' },
            { id: 'department', fullName: '本科室' },
            { id: 'specific', fullName: '特定人群' },
          ];
        } else if (scope === 'department') {
          options = [
            { id: 'department', fullName: '本科室' },
            { id: 'specific', fullName: '特定人群' },
          ];
        } else if (scope === 'specific') {
          options = [{ id: 'specific', fullName: '特定人群' }];
        }

        return { options };
      },
      defaultValue: 'all',
      ifShow: ({ values }) => values.needFeedback === 1,
      rules: [{ required: true, trigger: 'change', message: '请选择需反馈人员范围' }],
      colProps: { span: 24 },
    },
    {
      field: 'feedbackUsers',
      label: '需反馈人员',
      required: true,
      component: 'ScopedUsersSelect',
      componentProps: ({ formModel }) => {
        const feedbackScope = formModel?.feedbackScope || 'all';
        const scope = formModel?.scope || 'all';
        const specificUsers = formModel?.specificUsers || [];

        let modalTitle = '选择需反馈人员';
        let scopeTitle = '可选人员';
        let availableUsers: any[] = [];
        let availableUserIds: any[] = [];

        if (feedbackScope === 'department' || (feedbackScope === 'specific' && scope === 'department')) {
          modalTitle = '选择本科室反馈人员';
          scopeTitle = '本科室人员';
          // 从store中获取本科室人员ID列表（异步）
          availableUsers = [];
          availableUserIds = []; // 先设为空，让组件异步获取
        } else if (feedbackScope === 'specific' && scope === 'specific' && specificUsers.length > 0) {
          modalTitle = '从公告人员中选择反馈人员';
          scopeTitle = '公告范围人员';
          console.log('Form.vue feedback specificUsers:', specificUsers);
          console.log('Form.vue feedback specificUsersObjects:', specificUsersObjects.value);
          // 直接传递用户对象信息，而不是让组件异步获取
          availableUsers = specificUsersObjects.value || [];
          availableUserIds = [];
        } else {
          // 全院范围时，如果有已选用户，传递给组件用于显示
          modalTitle = '选择需反馈人员';
          scopeTitle = '全院人员';
          // 如果 feedbackUsersObjects 有数据，说明是编辑回显，需要传递这些对象
          availableUsers = feedbackUsersObjects.value.length > 0 ? feedbackUsersObjects.value : [];
          availableUserIds = []; // 让组件异步获取全院用户
        }

        const isDepartmentScope = feedbackScope === 'department' || (feedbackScope === 'specific' && scope === 'department');
        const isAllUsersScope = feedbackScope === 'all' || (feedbackScope === 'specific' && scope === 'all');

        console.log('feedbackUsers componentProps 配置:', {
          feedbackScope,
          modalTitle,
          scopeTitle,
          availableUsers: availableUsers.length,
          feedbackUsersObjects: feedbackUsersObjects.value.length,
        });

        return {
          modalTitle,
          scopeTitle,
          availableUsers,
          availableUserIds,
          placeholder: '请选择需反馈人员',
          isDepartmentScope,
          isAllUsersScope,
          // 添加onChange回调，获取完整对象信息
          onChange: (ids: string[], selectedObjects: any[]) => {
            // 存储反馈人员的完整对象信息
            feedbackUsersObjects.value = selectedObjects || [];
            console.log('feedbackUsers onChange - IDs:', ids);
            console.log('feedbackUsers onChange - Objects:', selectedObjects);
            console.log(
              'feedbackUsers onChange - Objects structure:',
              selectedObjects?.map(obj => ({
                id: obj.id,
                fullName: obj.fullName,
                userName: obj.userName,
                type: obj.type,
              })),
            );

            // 手动更新表单值，确保验证能正确识别
            setTimeout(() => {
              const currentValues = getFieldsValue();
              if (currentValues.feedbackUsers && currentValues.feedbackUsers.length > 0) {
                // 清除可能存在的验证错误
                clearValidate(['feedbackUsers']);
              }
            }, 50);
          },
        };
      },
      ifShow: ({ values }) => values.needFeedback === 1 && values.feedbackScope === 'specific',
      rules: [
        {
          required: true,
          trigger: ['change', 'blur'],
          message: '请选择需反馈人员',
          // 添加自定义验证器，更宽松地验证值
          validator: (_, value) => {
            if (!value || (Array.isArray(value) && value.length === 0)) {
              return Promise.reject('请选择需反馈人员');
            }
            return Promise.resolve();
          },
        },
      ],
      colProps: { span: 24 },
    },
    {
      field: 'watermark',
      label: '是否安全水印',
      required: true,
      component: 'Switch',
      componentProps: {
        checkedChildren: '是',
        unCheckedChildren: '否',
        checkedValue: 1,
        unCheckedValue: 0,
      },
      rules: [{ required: true, trigger: 'change', message: '请选择是否安全水印' }],
      colProps: { span: 24 },
    },
  ];

  const getTitle = computed(() => (!unref(id) ? '新增公告' : '编辑公告'));
  const emit = defineEmits(['register', 'reload']);

  // 基本信息表单
  const [
    registerBasicForm,
    {
      setFieldsValue: setBasicFieldsValue,
      validate: validateBasic,
      resetFields: resetBasicFields,
      clearValidate: clearBasicValidate,
      getFieldsValue: getBasicFieldsValue,
    },
  ] = useForm({
    labelWidth: 120, // 增加labelWidth以适应较长的标签
    schemas: basicSchemas,
    baseColProps: { span: 24 },
  });

  // 高级配置表单
  const [
    registerAdvancedForm,
    {
      setFieldsValue: setAdvancedFieldsValue,
      validate: validateAdvanced,
      resetFields: resetAdvancedFields,
      clearValidate: clearAdvancedValidate,
      getFieldsValue: getAdvancedFieldsValue,
    },
  ] = useForm({
    labelWidth: 100,
    schemas: advancedSchemas,
    baseColProps: { span: 24 },
  });

  // 统一的表单操作方法
  const setFieldsValue = (values: any) => {
    const basicFields = [
      'title',
      'type',
      'department',
      'publisher',
      'publishTime',
      'deadline',
      'attachments',
      'attachmentDownload',
      'wordImportBtn',
      'content',
    ];
    const basicValues: any = {};
    const advancedValues: any = {};

    Object.keys(values).forEach(key => {
      if (basicFields.includes(key)) {
        basicValues[key] = values[key];
      } else {
        advancedValues[key] = values[key];
      }
    });

    if (Object.keys(basicValues).length > 0) {
      setBasicFieldsValue(basicValues);
    }
    if (Object.keys(advancedValues).length > 0) {
      setAdvancedFieldsValue(advancedValues);
    }
  };

  const validate = async () => {
    const [basicValues, advancedValues] = await Promise.all([validateBasic(), validateAdvanced()]);
    return { ...basicValues, ...advancedValues };
  };

  const resetFields = () => {
    resetBasicFields();
    resetAdvancedFields();
  };

  const clearValidate = (fields?: string[]) => {
    if (!fields) {
      clearBasicValidate();
      clearAdvancedValidate();
    } else {
      const basicFields = [
        'title',
        'type',
        'department',
        'publisher',
        'publishTime',
        'deadline',
        'attachments',
        'attachmentDownload',
        'wordImportBtn',
        'content',
      ];
      const basicFieldsToValidate = fields.filter(f => basicFields.includes(f));
      const advancedFieldsToValidate = fields.filter(f => !basicFields.includes(f));

      if (basicFieldsToValidate.length > 0) {
        clearBasicValidate(basicFieldsToValidate);
      }
      if (advancedFieldsToValidate.length > 0) {
        clearAdvancedValidate(advancedFieldsToValidate);
      }
    }
  };

  const getFieldsValue = () => {
    const basicValues = getBasicFieldsValue();
    const advancedValues = getAdvancedFieldsValue();
    return { ...basicValues, ...advancedValues };
  };

  // 监听公告范围变化，自动调整消息推送范围和反馈范围
  function handleScopeChange(scope: string) {
    const currentValues = getFieldsValue();
    const updateFields: any = {};

    // 清空特定人员选择（因为选择范围可能已经改变）
    if (scope !== currentValues.scope) {
      updateFields.specificUsers = [];

      // 如果公告范围改为特定人群，且推送/反馈范围也是特定人群，需要清空相关选择
      // 因为之前的选择可能不在新的特定人员范围内
      if (currentValues.messagePush === 1 && currentValues.pushScope === 'specific') {
        updateFields.pushUsers = [];
      }
      if (currentValues.needFeedback === 1 && currentValues.feedbackScope === 'specific') {
        updateFields.feedbackUsers = [];
      }
    }

    // 根据公告范围调整消息推送范围
    if (currentValues.messagePush === 1) {
      let newPushScope = currentValues.pushScope;

      // 如果当前推送范围超出了公告范围，则调整为公告范围
      if (scope === 'department' && currentValues.pushScope === 'all') {
        newPushScope = 'department';
      } else if (scope === 'specific' && ['all', 'department', 'group'].includes(currentValues.pushScope)) {
        newPushScope = 'specific';
      } else if (scope === 'group' && ['all', 'department', 'specific'].includes(currentValues.pushScope)) {
        newPushScope = 'group';
      }

      if (newPushScope !== currentValues.pushScope) {
        updateFields.pushScope = newPushScope;
        // 清空推送人员选择（因为推送范围改变了）
        updateFields.pushUsers = [];
      }
    }

    // 根据公告范围调整反馈范围
    if (currentValues.needFeedback === 1) {
      let newFeedbackScope = currentValues.feedbackScope;

      // 如果当前反馈范围超出了公告范围，则调整为公告范围
      if (scope === 'department' && currentValues.feedbackScope === 'all') {
        newFeedbackScope = 'department';
      } else if (scope === 'specific' && ['all', 'department', 'group'].includes(currentValues.feedbackScope)) {
        newFeedbackScope = 'specific';
      } else if (scope === 'group' && ['all', 'department', 'specific'].includes(currentValues.feedbackScope)) {
        newFeedbackScope = 'group';
      }

      if (newFeedbackScope !== currentValues.feedbackScope) {
        updateFields.feedbackScope = newFeedbackScope;
        // 清空反馈人员选择（因为反馈范围改变了）
        updateFields.feedbackUsers = [];
      }
    }

    // 批量更新字段
    if (Object.keys(updateFields).length > 0) {
      setFieldsValue(updateFields);
    }
  }

  // 转换选人组件对象为后端期望格式
  function transformUserObjectToScopeConfig(userObjects: any[], scopeType: number) {
    return userObjects.map(user => {
      // 解析用户ID，移除类型后缀
      const actualUserId = user.id.replace('--user', '').replace('--department', '').replace('--role', '').replace('--position', '').replace('--group', '');

      // 根据用户类型确定配置
      if (user.type === 'user') {
        return {
          scopeType: scopeType, // 0-全院, 1-部门, 2-特定人员
          userId: actualUserId,
          userName: user.fullName,
          orgType: 'user',
        };
      } else if (user.type === 'department') {
        return {
          scopeType: scopeType,
          groupId: actualUserId,
          groupName: user.fullName,
          orgType: 'dept',
        };
      } else if (user.type === 'role') {
        return {
          scopeType: scopeType,
          groupId: actualUserId,
          groupName: user.fullName,
          orgType: 'role',
        };
      } else if (user.type === 'position') {
        return {
          scopeType: scopeType,
          groupId: actualUserId,
          groupName: user.fullName,
          orgType: 'position',
        };
      } else if (user.type === 'group') {
        return {
          scopeType: scopeType,
          groupId: actualUserId,
          groupName: user.fullName,
          orgType: 'group',
        };
      }

      // 默认按用户处理
      return {
        scopeType: scopeType,
        userId: actualUserId,
        userName: user.fullName,
        orgType: 'user',
      };
    });
  }

  // 处理后端返回的范围数据，转换为表单需要的格式
  function processScopeDataForForm(data: any) {
    const result = {
      specificUsers: [] as string[],
      pushUsers: [] as string[],
      feedbackUsers: [] as string[],
    };

    // 处理可见范围（特定人员）
    if (data.visibleScopes && Array.isArray(data.visibleScopes) && data.visibleScopes.length > 0) {
      result.specificUsers = data.visibleScopes.map((item: any) => item.userId).filter(Boolean);
      // 同时存储完整对象信息供选人组件使用
      // 注意：id 不加 --user 后缀，要与 value 中的 ID 格式一致
      specificUsersObjects.value = data.visibleScopes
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
    } else {
      // 如果没有 visibleScopes 数据，根据 range 判断
      console.log('No visibleScopes data, range:', data.range);
      result.specificUsers = [];
      specificUsersObjects.value = [];
    }

    // 处理推送范围
    if (data.notifyScopes && Array.isArray(data.notifyScopes) && data.notifyScopes.length > 0) {
      result.pushUsers = data.notifyScopes.map((item: any) => item.userId).filter(Boolean);
      // 同时存储完整对象信息供选人组件使用
      // 注意：id 不加 --user 后缀，要与 value 中的 ID 格式一致
      pushUsersObjects.value = data.notifyScopes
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
    } else {
      result.pushUsers = [];
      pushUsersObjects.value = [];
    }

    // 处理反馈范围
    if (data.feedbackScopes && Array.isArray(data.feedbackScopes) && data.feedbackScopes.length > 0) {
      result.feedbackUsers = data.feedbackScopes.map((item: any) => item.userId).filter(Boolean);
      // 同时存储完整对象信息供选人组件使用
      // 注意：id 不加 --user 后缀，要与 value 中的 ID 格式一致
      feedbackUsersObjects.value = data.feedbackScopes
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
    } else {
      result.feedbackUsers = [];
      feedbackUsersObjects.value = [];
    }

    console.log('处理后的范围数据:', result);
    console.log('特定人员对象:', specificUsersObjects.value);
    console.log('推送人员对象:', pushUsersObjects.value);
    console.log('反馈人员对象:', feedbackUsersObjects.value);

    return result;
  }

  // 这个函数已经被 processScopeDataForForm 取代，不再需要

  // 获取可见范围配置（转换为后端格式）
  function getVisibleScopeConfig() {
    const currentValues = getFieldsValue();
    const scope = currentValues?.scope || 'all';

    if (scope === 'all') {
      return [
        {
          scopeType: 0,
          groupId: null,
          groupName: null,
          orgType: null,
        },
      ];
    } else if (scope === 'department') {
      const currentUser = userStore.getUserInfo;
      return [
        {
          scopeType: 1,
          groupId: currentUser?.departmentId || currentUser?.organizeId,
          groupName: currentUser?.departmentName || currentUser?.organizeName,
          orgType: 'dept',
        },
      ];
    } else if (scope === 'specific') {
      return transformUserObjectToScopeConfig(specificUsersObjects.value, 2);
    }

    return [];
  }

  // 获取推送范围配置（转换为后端格式）
  function getNotifyScopeConfig() {
    const currentValues = getFieldsValue();
    const pushScope = currentValues?.pushScope || 'all';

    if (pushScope === 'all') {
      return [
        {
          scopeType: 0,
          groupId: null,
          groupName: null,
          orgType: null,
        },
      ];
    } else if (pushScope === 'department') {
      const currentUser = userStore.getUserInfo;
      return [
        {
          scopeType: 1,
          groupId: currentUser?.departmentId || currentUser?.organizeId,
          groupName: currentUser?.departmentName || currentUser?.organizeName,
          orgType: 'dept',
        },
      ];
    } else if (pushScope === 'specific') {
      return transformUserObjectToScopeConfig(pushUsersObjects.value, 2);
    }

    return [];
  }

  // 获取反馈范围配置（转换为后端格式）
  function getFeedbackScopeConfig() {
    const currentValues = getFieldsValue();
    const feedbackScope = currentValues?.feedbackScope || 'all';

    if (feedbackScope === 'all') {
      return [
        {
          scopeType: 0,
          groupId: null,
          groupName: null,
          orgType: null,
        },
      ];
    } else if (feedbackScope === 'department') {
      const currentUser = userStore.getUserInfo;
      return [
        {
          scopeType: 1,
          groupId: currentUser?.departmentId || currentUser?.organizeId,
          groupName: currentUser?.departmentName || currentUser?.organizeName,
          orgType: 'dept',
        },
      ];
    } else if (feedbackScope === 'specific') {
      return transformUserObjectToScopeConfig(feedbackUsersObjects.value, 2);
    }

    return [];
  }

  // 获取特定人员的完整对象信息（原始格式）
  function getSpecificUsersObjects() {
    return specificUsersObjects.value;
  }

  // 根据ID获取特定人员的完整对象
  function getSpecificUserById(userId: string) {
    return specificUsersObjects.value.find(user => user.id === userId);
  }

  // 获取推送人员的完整对象信息（原始格式）
  function getPushUsersObjects() {
    return pushUsersObjects.value;
  }

  // 根据ID获取推送人员的完整对象
  function getPushUserById(userId: string) {
    return pushUsersObjects.value.find(user => user.id === userId);
  }

  // 获取反馈人员的完整对象信息（原始格式）
  function getFeedbackUsersObjects() {
    return feedbackUsersObjects.value;
  }

  // 根据ID获取反馈人员的完整对象
  function getFeedbackUserById(userId: string) {
    return feedbackUsersObjects.value.find(user => user.id === userId);
  }

  // 监听特定人员变化，清空相关的推送和反馈人员选择
  function handleSpecificUsersChange() {
    const currentValues = getFieldsValue();
    const updateFields: any = {};
    console.log('特定人员变化 - 表单值:', currentValues);
    console.log('特定人员变化 - 完整对象:', specificUsersObjects.value);

    // 示例：使用完整对象信息
    if (specificUsersObjects.value.length > 0) {
      const userNames = specificUsersObjects.value.map(user => user.fullName || user.userName).join(', ');
      console.log('选中的用户姓名:', userNames);
    }

    // 如果推送范围是特定人群，清空推送人员选择（因为可选范围改变了）
    if (currentValues.messagePush === 1 && currentValues.pushScope === 'specific') {
      updateFields.pushUsers = [];
    }

    // 如果反馈范围是特定人群，清空反馈人员选择（因为可选范围改变了）
    if (currentValues.needFeedback === 1 && currentValues.feedbackScope === 'specific') {
      updateFields.feedbackUsers = [];
    }

    // 批量更新字段
    if (Object.keys(updateFields).length > 0) {
      setFieldsValue(updateFields);
    }
  }

  const [registerPopup, { closePopup, changeLoading, changeOkLoading }] = usePopupInner(init);

  // 切换高级配置面板折叠状态
  const toggleAdvancedCollapse = () => {
    isAdvancedCollapsed.value = !isAdvancedCollapsed.value;
  };

  // 导入Word文档
  function handleWordImport() {
    wordFileInput.value?.click();
  }

  // 附件上传处理
  async function handleAttachmentUpload(file: File) {
    // 如果已有附件，先清空（允许替换）
    if (attachmentFileList.value.length >= 1) {
      attachmentFileList.value = [];
      uploadedFileId.value = '';
      console.log('替换附件 - 清空现有附件');
    }

    uploadingAttachment.value = true;
    try {
      const res = await upload(file);

      console.log('上传接口返回数据:', res.data);

      if (!res.data) {
        throw new Error('文件上传失败');
      }

      // 保存文件信息，包含 fileId 和其他完整信息
      const fileInfo = {
        uid: `${file.name}-${file.size}-${Date.now()}`,
        name: res.data.originalName || file.name, // 使用返回的原始文件名
        fileName: res.data.fileName || file.name,
        originalName: res.data.originalName,
        fileId: res.data.fileId, // 最重要的字段
        filePath: res.data.filePath || '',
        url: res.data.url || '',
        size: file.size,
        fileSize: file.size,
        fileType: res.data.fileType || '',
        contentType: res.data.contentType || file.type,
        uploadTime: res.data.uploadTime,
        status: 'done',
      };

      // 保存到列表用于 UI 显示
      attachmentFileList.value.push(fileInfo);
      // 直接保存 fileId 用于提交
      uploadedFileId.value = res.data.fileId;

      createMessage.success(`${file.name} 上传成功`);
      console.log('附件上传成功，完整信息:', fileInfo);
      console.log('已保存 fileId:', uploadedFileId.value);
    } catch (error) {
      console.error('附件上传失败:', error);
      createMessage.error(`${file.name} 上传失败，请重试`);
    } finally {
      uploadingAttachment.value = false;
    }

    return false; // 阻止 Upload 组件的默认上传行为
  }

  // 附件删除处理
  function handleAttachmentRemove(file: any) {
    const index = attachmentFileList.value.findIndex(item => item.uid === file.uid);
    if (index > -1) {
      attachmentFileList.value.splice(index, 1);
      uploadedFileId.value = ''; // 清空 fileId
      createMessage.success('附件已删除');
      console.log('附件已删除，fileId 已清空');
    }
    return true;
  }

  // 处理Word导入的HTML，修复表格样式
  function processWordHtml(html: string): string {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // 处理表格
    const tables = doc.querySelectorAll('table');
    tables.forEach(table => {
      // 设置表格基本样式
      table.style.width = '100%';
      table.style.borderCollapse = 'collapse';
      table.style.tableLayout = 'auto';
      table.setAttribute('border', '1');
      table.setAttribute('cellpadding', '5');
      table.setAttribute('cellspacing', '0');

      // 处理表格单元格
      const cells = table.querySelectorAll('td, th');
      cells.forEach(cell => {
        if (!cell.getAttribute('style')?.includes('border')) {
          const currentStyle = cell.getAttribute('style') || '';
          cell.setAttribute('style', currentStyle + '; border: 1px solid #ddd; padding: 8px;');
        }
      });

      // 处理表头
      const ths = table.querySelectorAll('th');
      ths.forEach(th => {
        const currentStyle = th.getAttribute('style') || '';
        if (!currentStyle.includes('background')) {
          th.setAttribute('style', currentStyle + '; background-color: #f5f5f5; font-weight: bold;');
        }
      });
    });

    // 处理图片 - 限制最大宽度
    const images = doc.querySelectorAll('img');
    images.forEach(img => {
      const currentStyle = img.getAttribute('style') || '';
      if (!currentStyle.includes('max-width')) {
        img.setAttribute('style', currentStyle + '; max-width: 100%; height: auto;');
      }
    });

    return doc.body.innerHTML;
  }

  // 处理Word文件选择
  function handleWordFileChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];

    if (!file) return;

    if (!file.name.endsWith('.docx') && !file.name.endsWith('.doc')) {
      createMessage.error('请选择.doc或.docx格式的Word文档');
      target.value = '';
      return;
    }

    // 检查TinyMCE编辑器实例是否存在
    if (!editorInstance.value) {
      createMessage.warning('编辑器未初始化，请稍后再试');
      target.value = '';
      return;
    }

    // 使用mammoth.js解析Word文档
    const reader = new FileReader();
    reader.onload = function (loadEvent) {
      const arrayBuffer = loadEvent.target?.result as ArrayBuffer;

      mammoth
        .convertToHtml({ arrayBuffer: arrayBuffer })
        .then(function (result: any) {
          let html = result.value; // 转换后的HTML

          // 处理HTML，修复表格和图片样式
          html = processWordHtml(html);

          // 使用TinyMCE API插入内容到光标位置
          if (editorInstance.value) {
            try {
              let insertSuccess = false;

              // TinyMCE标准API - 使用selection.setContent插入内容
              if (editorInstance.value.selection && typeof editorInstance.value.selection.setContent === 'function') {
                editorInstance.value.selection.setContent(html);
                insertSuccess = true;
              }
              // 备用方案 - 使用editorCommands
              else if (editorInstance.value.editorCommands && typeof editorInstance.value.editorCommands.execCommand === 'function') {
                editorInstance.value.editorCommands.execCommand('mceInsertContent', false, html);
                insertSuccess = true;
              }
              // 最后的备用方案 - 直接设置内容
              else if (typeof editorInstance.value.setContent === 'function') {
                const currentContent = editorInstance.value.getContent() || '';
                editorInstance.value.setContent(currentContent + html);
                insertSuccess = true;
              }

              if (insertSuccess) {
                // 手动触发表单字段更新
                setTimeout(() => {
                  try {
                    const updatedContent = editorInstance.value.getContent();
                    const updateFields: any = { content: updatedContent };

                    // 如果标题为空，则使用文件名作为标题
                    const currentValues = getFieldsValue();
                    if (!currentValues.title || currentValues.title.trim() === '') {
                      // 获取不含扩展名的文件名
                      const fileName = file.name.replace(/\.(docx?|DOCX?)$/, '');
                      updateFields.title = fileName;
                      console.log('自动填充标题:', fileName);
                    }

                    setFieldsValue(updateFields);
                    console.log('表单字段已更新:', updateFields);
                  } catch (error) {
                    console.error('更新表单字段失败:', error);
                  }
                }, 100); // 延迟100ms确保编辑器内容已更新

                createMessage.success('Word文档导入成功！');
              } else {
                console.error('无法找到插入内容的方法');
                createMessage.error('编辑器API不可用，请刷新页面重试');
              }
            } catch (error: any) {
              console.error('插入内容失败:', error);
              createMessage.error('插入内容失败: ' + error.message);
            }
          }

          // 显示警告信息（如果有的话）
          if (result.messages && result.messages.length > 0) {
            console.warn('Word导入警告:', result.messages);
            result.messages.forEach((msg: any) => {
              if (msg.type === 'warning') {
                console.warn(msg.message);
              }
            });
          }
        })
        .catch(function (error: any) {
          createMessage.error('Word文档解析失败: ' + error.message);
          console.error('Word导入错误:', error);
        });
    };

    reader.onerror = function () {
      createMessage.error('文件读取失败，请重试');
    };

    reader.readAsArrayBuffer(file);

    // 清空文件输入
    target.value = '';
  }

  async function init(data) {
    resetFields();
    clearValidate();
    id.value = data.id;
    attachmentFileList.value = []; // 清空附件列表
    uploadedFileId.value = ''; // 清空 fileId（编辑时会重新设置）

    // 获取当前用户信息
    const currentUser = userStore.getUserInfo;
console.log(currentUser,'currentUsercurrentUsercurrentUsercurrentUsercurrentUser');

    // 设置默认值，包括当前用户和部门信息
    const defaultValues = {
      publishTime: new Date(),
      scope: 'all',
      messagePush: 0, // 改为数字类型
      pushScope: 'all',
      isTop: 0, // 改为数字类型
      needFeedback: 0, // 改为数字类型
      feedbackScope: 'all',
      watermark: 0, // 改为数字类型
      attachmentDownload: 1, // 改为数字类型
      // 自动填充当前用户信息
      publisher: currentUser?.userId || '', // 发布人ID
      department: currentUser?.departmentId || currentUser?.organizeId || '', // 发布处室ID，优先使用departmentId，其次organizeId
    };

    setFieldsValue(defaultValues);

    if (id.value) {
      changeLoading(true);
      try {
        const res = await getAnnouncementInfoApi({ id: id.value });
        // 处理范围数据回显（同时会构建用户对象）
        const processedScopeData = processScopeDataForForm(res.data);

        // 将接口返回的字段映射到表单字段
        const formData = {
          // 基础信息字段映射
          title: res.data.subject, // 接口的subject映射到表单的title
          content: res.data.content, // 内容
          type: res.data.bulletinType?.toString(), // 公告类型，转为字符串
          department: res.data.deptId || currentUser?.departmentId || currentUser?.organizeId || '', // 发布处室ID，优先使用接口数据
          publisher: res.data.userId || currentUser?.userId || '', // 发布人ID，优先使用接口数据
          userId: res.data.userId, // 发布人ID
          deptId: res.data.deptId, // 发布部门ID
          publishTime: res.data.draftTime ? new Date(res.data.draftTime) : res.data.creatorTime ? new Date(res.data.creatorTime) : new Date(), // 发布时间，优先使用draftTime，其次creatorTime
          deadline: res.data.deadline, // 期限类型
          deadTime: res.data.deadTime ? new Date(res.data.deadTime) : null, // 截止时间

          // 状态相关字段
          isTop: Number(res.data.isTop), // 是否置顶，转为数字
          topSort: res.data.topSort, // 置顶排序号
          topDeadline: res.data.topDate ? new Date(res.data.topDate) : null, // 置顶日期
          isFloating: Number(res.data.isRoll), // 是否滚动（漂浮），转为数字
          messagePush: Number(res.data.isMessagePush), // 是否消息推送
          pushScope: res.data.messagePushScope === 0 ? 'all' : res.data.messagePushScope === 1 ? 'department' : 'specific', // 推送范围

          // 范围相关字段
          scope: res.data.range === 0 ? 'all' : res.data.range === 1 ? 'department' : 'specific', // 范围映射
          specificUsers: processedScopeData.specificUsers, // 特定人员ID数组
          pushUsers: processedScopeData.pushUsers, // 推送人员ID数组

          // 其他字段
          description: res.data.description, // 描述

          // 反馈相关字段
          needFeedback: Number(res.data.isRequireFeedback), // 是否需要反馈
          feedbackScope: res.data.feedbackScope === 0 ? 'all' : res.data.feedbackScope === 1 ? 'department' : 'specific', // 反馈范围
          feedbackUsers: processedScopeData.feedbackUsers, // 反馈人员ID数组

          // 水印和下载权限
          watermark: Number(res.data.isWatermark), // 是否水印
          attachmentDownload: Number(res.data.isAttachmentDownload), // 是否允许附件下载
          attachment: res.data.attachment, // 附件 fileId
        };
        setFieldsValue(formData);

        // 设置附件（单个文件）
        if (res.data.attachment) {
          // 单个附件对象
          const file = res.data.attachmentUrl;
          attachmentFileList.value = [
            {
              uid: file.fileId || `${file.name}-${Date.now()}`,
              name: file.name || file.fileName || '未命名文件',
              fileName: file.name || file.fileName,
              fileId: file.id,
              url: file.url || '',
              size: file.size || file.fileSize || 0,
              fileSize: file.size || file.fileSize || 0,
              status: 'done',
            },
          ];
          uploadedFileId.value = res.data.attachment; // 保存 fileId
          console.log('编辑回显 - 单个附件:', file);
          console.log('编辑回显 - uploadedFileId:', uploadedFileId.value);
        } else if (res.data.attachmentList && Array.isArray(res.data.attachmentList) && res.data.attachmentList.length > 0) {
          // 兼容旧版本的数组格式，只取第一个
          const file = res.data.attachmentList[0];
          attachmentFileList.value = [
            {
              uid: file.fileId || `${file.name}-${Date.now()}`,
              name: file.name || file.fileName || '未命名文件',
              fileName: file.name || file.fileName,
              fileId: file.fileId,
              url: file.url || '',
              size: file.size || file.fileSize || 0,
              fileSize: file.size || file.fileSize || 0,
              status: 'done',
            },
          ];
          uploadedFileId.value = file.fileId; // 保存 fileId
          console.log('编辑回显 - 数组附件:', file);
          console.log('编辑回显 - uploadedFileId:', uploadedFileId.value);
        } else {
          console.log('编辑回显 - 无附件数据');
        }

        // 调试日志：显示处理后的表单数据
        console.log('=== 公告详情回显调试信息 ===');
        console.log('原始后端数据:', res.data);
        console.log('处理后的表单数据:', formData);
        console.log('特定人员回显:', formData.specificUsers);
        console.log('推送人员回显:', formData.pushUsers);
        console.log('反馈人员回显:', formData.feedbackUsers);
        console.log('=== 调试信息结束 ===');
      } catch (error) {
        createMessage.error('获取公告信息失败');
      } finally {
        changeLoading(false);
      }
    }
  }

  // 预览功能
  async function handlePreview() {
    try {
      // 尝试获取表单数据，不强制验证
      let values: any = {};

      // 先尝试获取所有字段值
      try {
        values = getFieldsValue();
        console.log('获取到的表单数据:', values);

        // 如果获取的数据为空，说明表单可能还没有初始化
        if (!values || Object.keys(values).length === 0) {
          console.log('表单数据为空，可能表单未初始化');
          createMessage.info('表单数据为空，将显示默认预览');
          values = {};
        }
      } catch (error) {
        console.log('getFieldsValue失败，尝试验证获取:', error);
        try {
          values = await validate();
          console.log('通过验证获取到的数据:', values);
        } catch (validateError) {
          console.log('验证也失败，使用空数据进行预览:', validateError);
          createMessage.info('无法获取表单数据，将显示默认预览');
          values = {};
        }
      }

      // 获取当前用户信息
      const currentUser = userStore.getUserInfo;
console.log(currentUser,'currentUsercurrentUsercurrentUsercurrentUser');

      // 获取发布人名称
      let draftUserName = '系统管理员';
      const publisherId = (values as any).publisher || currentUser?.userId;
      if (publisherId === currentUser?.userId) {
        // 只显示用户名，不显示账号
        draftUserName = currentUser?.userName || '系统管理员';
      }

      // 获取部门名称
      let draftDeptName = '未知部门';
      const departmentId = (values as any).department || currentUser?.departmentId || currentUser?.organizeId;
      if (departmentId) {
        try {
          const organizeList = await organizeStore.getOrganizeList();
          const dept = organizeList.find(item => item.id === departmentId);
          draftDeptName = dept?.fullName || currentUser?.departmentName || currentUser?.organizeName || '未知部门';
        } catch (error) {
          console.error('获取部门名称失败:', error);
          draftDeptName = currentUser?.departmentName || currentUser?.organizeName || '未知部门';
        }
      }

      // 获取截止期限的显示文本
      const deadlineOptions = {
        forever: '永久',
        '1day': '1天',
        '3days': '3天',
        '7days': '7天',
        '30days': '30天',
        custom: '自定义',
      };
      const deadlineValue = (values as any).deadline || 'forever';
      const deadlineText = deadlineOptions[deadlineValue] || deadlineValue;

      // 构造预览数据，使用默认值填充空字段，字段名对应接口文档
      const previewData = {
        id: id.value || 'preview',
        subject: (values as any).title || '', // 接口文档中是subject
        draftUser: draftUserName, // 使用真实姓名
        draftDept: draftDeptName, // 使用真实部门名称
        draftTime: (values as any).publishTime || new Date().toISOString(), // 接口文档中是draftTime
        deadline: deadlineText, // 使用显示文本而不是value
        content: (values as any).content || '',
        needFeedback: (values as any).needFeedback !== undefined ? (values as any).needFeedback : false,
        isTop: (values as any).isTop !== undefined ? (values as any).isTop : 0, // 直接使用数字值
        bulletinType: parseInt((values as any).type) || 2, // 接口文档中是bulletinType，数字类型
        range: (values as any).scope === 'all' ? 0 : (values as any).scope === 'department' ? 1 : 2, // 接口文档中是range，数字类型
        attachment: uploadedFileId.value, // 附件 fileId
      };

      console.log('构造的预览数据:', previewData);

      // 打开预览，传递表单数据
      openPreviewModal(true, { previewData });
    } catch (error) {
      console.error('预览失败:', error);
      createMessage.error('预览失败');
    }
  }

  // 保存草稿功能
  async function handleSaveDraft() {
    try {
      changeOkLoading(true);

      // 获取表单当前值，不进行验证
      const values = getFieldsValue();

      // 获取部门和用户名称
      const currentUser = userStore.getUserInfo;
      let draftDeptName = '';
      let draftUserName = '';

      // 获取部门名称
      const departmentId = (values as any).department || currentUser?.departmentId || currentUser?.organizeId;
      if (departmentId) {
        try {
          const organizeList = await organizeStore.getOrganizeList();
          const dept = organizeList.find(item => item.id === departmentId);
          draftDeptName = dept?.fullName || currentUser?.departmentName || currentUser?.organizeName || '';
        } catch (error) {
          console.error('获取部门名称失败:', error);
          // 使用当前用户的部门名称作为备选
          draftDeptName = currentUser?.departmentName || currentUser?.organizeName || '';
        }
      }

      // 获取用户名称
      const publisherId = (values as any).publisher || currentUser?.userId;
      if (publisherId) {
        try {
          // 如果是当前用户，直接使用当前用户信息
          if (publisherId === currentUser?.userId) {
            draftUserName = currentUser?.userName || '';
          } else {
            // 其他用户暂时使用ID作为名称，后续可以优化为调用用户API
            draftUserName = publisherId;
          }
        } catch (error) {
          console.error('获取用户名称失败:', error);
          draftUserName = currentUser?.userName || currentUser?.userAccount || '';
        }
      }

      // 准备草稿数据，字段名对应接口文档
      const draftData: any = {
        subject: (values as any).title || '', // 标题
        content: (values as any).content || '', // 内容
        bulletinType: parseInt((values as any).type) || 2, // 公告类型，数字
        draftDept: draftDeptName, // 发布科室名称
        draftUser: draftUserName || '系统管理员', // 发布人姓名
        userId: (values as any).publisher || currentUser?.userId || '', // 发布人ID
        deptId: (values as any).department || currentUser?.departmentId || currentUser?.organizeId || '', // 发布部门ID
        draftTime: (values as any).publishTime || new Date().toISOString(), // 发布时间
        deadline: (values as any).deadline || 'eternal', // 期限类型，默认永久
        deadTime: (values as any).deadTime || '', // 截止时间
        isTop: (values as any).isTop, // 是否置顶
        topSort: (values as any).topSort || 0, // 置顶排序号
        isRoll: (values as any).isFloating, // 是否滚动（漂浮）
        isSms: (values as any).messagePush, // 是否发送短信
        range: (values as any).scope === 'all' ? 0 : (values as any).scope === 'department' ? 1 : 2, // 可见范围
        flowStatus: 0, // 流程状态：0-草稿
        enabledMark: 1, // 启用标记
        description: (values as any).description || '', // 描述
        attachment: uploadedFileId.value, // 附件 fileId
        feedbackUsers: (values as any).needFeedback ? (values as any).feedbackUsers || [] : [], // 需要反馈的人员列表
      };

      // 根据是否有ID决定是新增还是编辑草稿
      let res;
      if (id.value) {
        draftData.id = id.value;
        res = await updateAnnouncementApi(draftData);
      } else {
        res = await createAnnouncementApi(draftData);
      }

      createMessage.success('草稿保存成功');
      // 保存草稿后更新ID，以便后续操作
      if (res.data && res.data.id) {
        id.value = res.data.id;
      }
    } catch (error) {
      createMessage.error('保存草稿失败');
      console.error('保存草稿错误:', error);
    } finally {
      changeOkLoading(false);
    }
  }

  // 工作流提交
  const handleSubmitByFlow = async () => {
    try {
      const values = await validate();
      if (!values) return;

      changeOkLoading(true);
      // 获取部门和用户名称
      const currentUser = userStore.getUserInfo;
      let draftDeptName = '';
      let draftUserName = '';

      // 获取部门名称
      const departmentId = values.department || currentUser?.departmentId || currentUser?.organizeId;
      if (departmentId) {
        try {
          const organizeList = await organizeStore.getOrganizeList();
          const dept = organizeList.find(item => item.id === departmentId);
          draftDeptName = dept?.fullName || currentUser?.departmentName || currentUser?.organizeName || '';
        } catch (error) {
          console.error('获取部门名称失败:', error);
          // 使用当前用户的部门名称作为备选
          draftDeptName = currentUser?.departmentName || currentUser?.organizeName || '';
        }
      }

      // 获取公告申请的工作流模板ID
      // 这里假设公告申请的工作流模板编码为"gggl"，需要根据实际情况调整
      const { getFlowIdByCode, getFlowList } = await import('/@/api/workFlow/flowEngine');
      const flowTemplateRes = await getFlowIdByCode('gggl');
      if (!flowTemplateRes || !flowTemplateRes.data) {
        createMessage.error('获取公告申请工作流模板失败');
        return;
      }

      // 获取流程版本列表，获取表单ID
      const flowJsonListRes = await getFlowList(flowTemplateRes.data);
      if (!flowJsonListRes || !flowJsonListRes.data || flowJsonListRes.data.length === 0) {
        createMessage.error('获取流程版本列表失败');
        return;
      }

      // 获取主版本的表单ID
      const mainVersion = flowJsonListRes.data[0];
      const formId = mainVersion.id || '0';

      // 导入工作流相关函数
      const { create } = await import('/@/api/workFlow/workFlowForm');
      const { getCandidates, getFlowBeforeInfo } = await import('/@/api/workFlow/flowBefore');

      // 先调用getFlowBeforeInfo接口获取流程详情（使用从getFlowJsonList获取的表单ID）
      const query = { flowId: formId };
      const flowBeforeInfo = await getFlowBeforeInfo(0, query);

      // 准备工作流表单数据，按照API要求的格式
      const flowFormData = {
        flowId: formId,
        id: '', // 新建时为空
        billNo: '',
        flowTitle: `${userStore.getUserInfo.userName}的公告申请`,
        flowUrgent: 1, // 默认普通紧急程度
        status: 0, // 0表示提交，1表示保存草稿
        applyUser: userStore.getUserInfo.userName + '/' + userStore.getUserInfo.userAccount,
        applyDate: +new Date(),
        applyDept: userStore.getUserInfo.organizeName,
        // 添加从getFlowBeforeInfo获取的数据
        flowTemplateJson: flowBeforeInfo.data.flowTemplateJson || {},
        flowFormInfo: flowBeforeInfo.data.flowFormInfo || {},
        // 构建formData对象，包含流程字段和嵌套的公告数据
        formData: {
          flowId: formId,
          id: '',
          billNo: '',
          flowTitle: `${userStore.getUserInfo.userName}的公告申请`,
          flowUrgent: 1,
          applyUser: userStore.getUserInfo.userName + '/' + userStore.getUserInfo.userAccount,
          applyDate: +new Date(),
          applyDept: userStore.getUserInfo.organizeName,
          // 公告相关字段
          title: values.title,
          type: values.type,
          publishTime: values.publishTime,
          deadline: values.deadline || 'forever',
          scope: values.scope === 'all' ? 0 : values.scope === 'department' ? 1 : 2,
          specificUsers: values.specificUsers || [],
          content: values.content, // 内容
          isTop: values.isTop ? 1 : 0, // 是否置顶
          description: values.description || '', // 描述
          fileJson: '', // 如果有附件，可能需要转换为JSON字符串
          // 嵌套的公告数据对象
          announcementData: {
            subject: values.title, // 标题
            content: values.content, // 内容
            bulletinType: parseInt(values.type) || 2, // 公告类型，数字
            draftDept: draftDeptName, // 发布科室名称
            draftUser: draftUserName || '系统管理员', // 发布人姓名
            userId: values.publisher || currentUser?.userId || '', // 发布人ID
            deptId: values.department || currentUser?.departmentId || currentUser?.organizeId || '', // 发布部门ID
            draftTime: values.publishTime, // 发布时间
            deadline: values.deadline, // 期限类型
            deadTime: values.deadTime, // 截止时间
            topDate: values.topDeadline, // 置顶期限
            isTop: values.isTop ? 1 : 0, // 是否置顶
            topSort: values.topSort || 0, // 置顶排序号
            isRoll: values.isFloating ? 1 : 0, // 是否滚动（漂浮）
            isSms: values.messagePush ? 1 : 0, // 是否发送短信
            range: values.scope === 'all' ? 0 : values.scope === 'department' ? 1 : 2, // 可见范围
            flowStatus: 3, // 流程状态：4-审核通过（已发布）
            enabledMark: 1, // 启用标记
            attachment: uploadedFileId.value, // 附件 fileId
            feedbackUsers: values.needFeedback ? values.feedbackUsers || [] : [], // 需要反馈的人员列表
          },
        },
      };

      // 调用Candidates接口获取候选人信息（使用从getFlowJsonList获取的表单ID，新建时使用'0'）
      const candidatesRes = await getCandidates(0, flowFormData);

      // 根据候选人类型决定如何处理
      const candidatesData = candidatesRes.data;
      if (candidatesData.type === 3 && !candidatesData.isCustomCopy) {
        // 类型3且没有自定义抄送，直接提交
        const res = await create(flowFormData);

        if (res.success) {
          createMessage.success('公告已通过工作流提交');
          closePopup();
          emit('reload');
        } else {
          createMessage.error(res.msg || '公告申请提交失败');
        }
      } else {
        // 其他类型需要选择候选人
        let candidateList: any[] = [];
        if (candidatesData.type === 1) {
          candidateList = candidatesData.list.filter((o: any) => !o.isBranchFlow && o.isCandidates);
        }
        if (candidatesData.type === 2) {
          candidateList = candidatesData.list.filter((o: any) => o.isCandidates);
        }

        // 这里需要打开候选人选择弹窗，但由于我们是在Form组件中，
        // 我们简化处理，直接使用第一个候选人或默认处理
        const candidateData: any = {
          candidateType: candidatesData.type,
          countersignOver: !!candidatesData.countersignOver,
        };

        // 如果有候选人，选择第一个
        if (candidateList.length > 0) {
          candidateData.candidateList = [candidateList[0].id];
        }

        // 提交工作流表单
        const finalFormData = { ...flowFormData, ...candidateData };
        const res = await create(finalFormData);

        if (res.success) {
          createMessage.success('公告已通过工作流提交');
          closePopup();
          emit('reload');
        } else {
          createMessage.error(res.msg || '公告申请提交失败');
        }
      }
    } catch (error) {
      console.error('工作流提交失败:', error);
      createMessage.error('工作流提交失败');
    } finally {
      changeOkLoading(false);
    }
  };

  async function handleSubmit() {
    try {
      // 先验证表单，但使用getFieldsValue获取完整数据
      try {
        const valiValue = await validate();
        const validateBasicValue = await validateBasic();
        if (!valiValue || !validateBasicValue) return;
      } catch (error) {
        console.error('表单验证失败:', error);
        return;
      }

      // 使用getFieldsValue获取完整的表单数据
      const values = getFieldsValue();

      // 调试日志：显示获取到的表单值
      console.log('=== handleSubmit 调试信息 ===');
      console.log('getFieldsValue() 返回的值:', values);
      console.log('基础表单值:', getBasicFieldsValue());
      console.log('高级表单值:', getAdvancedFieldsValue());
      console.log('当前 uploadedFileId:', uploadedFileId.value);
      console.log('当前 attachmentFileList:', attachmentFileList.value);
      console.log('=== 调试信息结束 ===');

      if (!values) return;

      changeOkLoading(true);

      console.log(values, 'valuesvalues');

      // 获取部门和用户名称
      const currentUser = userStore.getUserInfo;
      let draftDeptName = '';
      let draftUserName = '';

      // 获取部门名称
      const departmentId = values.department || currentUser?.departmentId || currentUser?.organizeId;
      if (departmentId) {
        try {
          const organizeList = await organizeStore.getOrganizeList();
          const dept = organizeList.find(item => item.id === departmentId);
          draftDeptName = dept?.fullName || currentUser?.departmentName || currentUser?.organizeName || '';
        } catch (error) {
          console.error('获取部门名称失败:', error);
          // 使用当前用户的部门名称作为备选
          draftDeptName = currentUser?.departmentName || currentUser?.organizeName || '';
        }
      }

      // 获取用户名称
      const publisherId = values.publisher || currentUser?.userId;
      if (publisherId) {
        try {
          // 如果是当前用户，直接使用当前用户信息
          if (publisherId === currentUser?.userId) {
            draftUserName = currentUser?.userName || '';
          } else {
            // 其他用户暂时使用ID作为名称，后续可以优化为调用用户API
            draftUserName = publisherId;
          }
        } catch (error) {
          console.error('获取用户名称失败:', error);
          draftUserName = currentUser?.userName || currentUser?.userAccount || '';
        }
      }

      // 准备提交数据，字段名对应接口文档
      const submitData = {
        subject: values.title, // 标题
        content: values.content, // 内容
        bulletinType: parseInt(values.type) || 1, // 公告类型，数字
        range: values.scope === 'all' ? 0 : values.scope === 'department' ? 1 : 2, // 可见范围
        messagePushScope: values.messagePush ? (values.pushScope === 'all' ? 0 : values.pushScope === 'department' ? 1 : 2) : 0, // 消息推送范围
        feedbackScope: values.needFeedback ? (values.feedbackScope === 'all' ? 0 : values.feedbackScope === 'department' ? 1 : 2) : 0, // 反馈范围
        flowStatus: 3, // 流程状态：0-草稿，1-待审核，2-审核中，3-已发布
        visibleScopeConfig: getVisibleScopeConfig(),
        notifyScopeConfig: getNotifyScopeConfig(),
        feedbackScopeConfig: getFeedbackScopeConfig(),
        // 保留原有字段以兼容
        draftDept: draftDeptName, // 发布科室名称
        draftUser: draftUserName || '系统管理员', // 发布人姓名
        userId: values.publisher || currentUser?.userId || '', // 发布人ID
        deptId: values.department || currentUser?.departmentId || currentUser?.organizeId || '', // 发布部门ID
        draftTime: values.publishTime, // 发布时间
        deadline: values.deadline, // 期限类型
        deadTime: values.deadTime, // 截止时间
        topDate: values.topDeadline, // 置顶期限
        isTop: values.isTop ? 1 : 0, // 是否置顶
        topSort: values.topSort || 0, // 置顶排序号
        isRoll: values.isFloating ? 1 : 0, // 是否滚动（漂浮）
        isMessagePush: values.messagePush ? 1 : 0, // 是否发送短信
        enabledMark: 1, // 启用标记
        description: values.description || '', // 描述
        attachment: uploadedFileId.value ? uploadedFileId.value : values.attachment, // 附件 fileId
        isRequireFeedback: values.needFeedback ? 1 : 0, // 是否需要反馈
        isWatermark: values.watermark ? 1 : 0, // 是否水印
        isAttachmentDownload: values.attachmentDownload ? 1 : 0, // 是否允许附件下载
        feedbackUsers: values.needFeedback ? values.feedbackUsers || [] : [], // 需要反馈的人员列表
      };

      console.log('提交数据 - 完整格式:', submitData);
      console.log('提交数据 - attachment字段:', submitData.attachment);
      console.log('提交数据 - uploadedFileId:', uploadedFileId.value);
      console.log('可见范围配置:', submitData.visibleScopeConfig);
      console.log('推送范围配置:', submitData.notifyScopeConfig);
      console.log('反馈范围配置:', submitData.feedbackScopeConfig);

      // 根据是否有ID决定是新增还是编辑
      let res;
      if (id.value) {
        const updateData = { ...submitData, id: id.value };
        res = await updateAnnouncementApi(updateData);
      } else {
        res = await createAnnouncementApi(submitData);
      }

      createMessage.success(res.msg);
      closePopup();
      emit('reload');
    } catch (error) {
      createMessage.error('操作失败');
    } finally {
      changeOkLoading(false);
    }
  }
</script>

<style lang="less" scoped>
  ::v-deep .scrollbar__view {
    padding: 0 !important;
  }
  // 弹窗样式调整
  ::v-deep .announcement-popup {
    .zhpt-popup-content {
      height: 100% !important;
      padding: 0 !important;
    }

    .zhpt-popup-body {
      height: 100% !important;
      padding: 0 !important;
    }
  }

  .attachment-upload-wrapper {
    .upload-tip {
      color: #999;
      font-size: 12px;
      margin-top: 8px;
    }
  }

  .form-container {
    display: flex;
    gap: 10px;
    background: #ebeef5;
    height: calc(100vh - 200px);
    width: 100%;
    min-height: 600px;
    position: relative;

    .left-section {
      width: 100%;
      background: #ffffff;
      border: 1px solid #e8e8e8;
      padding: 24px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
      height: 100%;
      overflow-y: auto;
      display: flex;
      flex-direction: column;

      .basic-form {
        background: #ffffff;
        width: 100%;
        display: flex;
        flex-direction: column;
      }
    }

    .right-section {
      width: 380px;
      flex-shrink: 0;
      height: 100%;
      display: flex;
      flex-direction: column;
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

        &:active {
          transform: translateY(-50%) scale(0.95);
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
          z-index: 1000;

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
        border: 1px solid #e8e8e8;
        padding: 24px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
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

        .advanced-form {
          background: #ffffff;
          flex: 1;
          display: flex;
          flex-direction: column;
        }
      }
    }
  }

  // 覆盖默认的滚动条背景
  ::v-deep .scrollbar__view {
    background: #ffffff !important;
  }

  // 确保弹窗内容区域背景为白色
  ::v-deep .zhpt-popup-content {
    background: #ffffff !important;
  }

  // 表单项样式优化
  ::v-deep .ant-form-item {
    margin-bottom: 16px;
  }

  ::v-deep .ant-form-item-label {
    font-weight: 500;
  }

  // 确保BasicForm组件占满空间
  ::v-deep .basic-form {
    .ant-form {
      height: 100% !important;
      display: flex !important;
      flex-direction: column !important;
    }
  }

  ::v-deep .advanced-form {
    .ant-form {
      height: 100% !important;
      display: flex !important;
      flex-direction: column !important;
    }
  }

  // 编辑器容器样式
  ::v-deep .ant-form-item-control-input {
    &:has(.tox-tinymce) {
      flex: 1;
      display: flex;
      height: 100%;

      .ant-form-item-control-input-content {
        flex: 1;
        display: flex;
        height: 100%;
        width: 100% !important;

        .tox-tinymce {
          flex: 1;
          width: 100% !important;
          height: 100% !important;
          min-height: 900px;
          display: flex !important;

          // 编辑器工具栏
          .tox-toolbar-overlord {
            flex-shrink: 0;
          }

          // 编辑器内容区域
          .tox-edit-area {
            flex: 1 !important;
            display: flex !important;
            height: auto !important;

            .tox-edit-area__iframe {
              flex: 1 !important;
              height: 100% !important;
              min-height: 250px !important;
            }
          }

          // 状态栏样式
          .tox-statusbar {
            flex-shrink: 0;
            display: flex !important;
            justify-content: flex-end;
            background: #f8f9fa;
            border-top: 1px solid #e9ecef;

            // 调整大小手柄
            .tox-statusbar__resize-handle {
              display: block !important;
              width: 16px !important;
              height: 16px !important;
              cursor: nw-resize !important;
              background: url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHZpZXdCb3g9IjAgMCAxNiAxNiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEzIDEzTDMgM00xMyA5TDkgMTNNMTMgNUw1IDEzIiBzdHJva2U9IiM5OTk5OTkiIHN0cm9rZS13aWR0aD0iMSIvPgo8L3N2Zz4K')
                no-repeat center !important;
              opacity: 0.7;

              &:hover {
                opacity: 1;
              }
            }
          }
        }
      }
    }
  }

  // 确保表单项占满高度
  ::v-deep .ant-form-item {
    &:has(.tox-tinymce) {
      height: 100%;
      display: flex;

      .ant-form-item-control {
        flex: 1;
        display: flex;
        flex-direction: column;
        height: 100%;
      }
    }
  }
</style>
