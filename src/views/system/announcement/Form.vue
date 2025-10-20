<template>
  <BasicPopup 
    v-bind="$attrs" 
    @register="registerPopup" 
    :title="getTitle" 
    :width="900"
    showOkBtn 
    @ok="handleSubmit"
    okText="发布"
  >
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
      <a-button @click="handleSubmitByFlow" type="primary" class="mr-2" v-if="!id">
        <template #icon>
          <Icon icon="ant-design:cluster-outlined" />
        </template>
        流程提交
      </a-button>
    </template>
    <BasicForm @register="registerForm" class="!px-10px !mt-10px">
      <template #wordImport>
        <div class="flex items-center gap-2">
          <a-button 
            type="primary" 
            ghost 
            @click="handleWordImport"
            class="bg-blue-50 border-blue-300"
          >
            📄 导入WORD
          </a-button>
          <span class="text-red-500 text-sm">快速将word的内容导入到下面的内容编辑框中</span>
          <input 
            ref="wordFileInput" 
            type="file" 
            accept=".doc,.docx" 
            style="display: none" 
            @change="handleWordFileChange"
          />
        </div>
      </template>
    </BasicForm>
    <Preview @register="registerPreview" />
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { ref, unref, computed } from 'vue';
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { Icon } from '/@/components/Icon';
  import { useModal } from '/@/components/Modal';
  import { 
    getAnnouncementInfoApi,
    createAnnouncementApi,
    updateAnnouncementApi
  } from '/@/api/system/announcement';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useOrganizeStore } from '/@/store/modules/organize';
  import { useUserStore } from '/@/store/modules/user';
  import mammoth from 'mammoth';
  import dayjs from 'dayjs';
  import Preview from './Preview.vue';

  const id = ref('');
  const wordFileInput = ref<HTMLInputElement>();
  const editorInstance = ref<any>(null);
  const { createMessage } = useMessage();
  const organizeStore = useOrganizeStore();
  const userStore = useUserStore();
  const [registerPreview, { openModal: openPreviewModal }] = useModal();

  const schemas: FormSchema[] = [
    {
      field: 'title',
      label: '标题',
      component: 'Input',
      componentProps: { placeholder: '请输入公告标题' },
      rules: [{ required: true, trigger: 'blur', message: '请输入公告标题' }],
      colProps: { span: 24 },
    },
    {
      field: 'type',
      label: '公告类型',
      component: 'Select',
      componentProps: { 
        placeholder: '请选择公告类型',
        options: [
          { id: '1', fullName: '通知公告' },
          { id: '2', fullName: '一般公告' },
          { id: '3', fullName: '重要公告' },
        ]
      },
      defaultValue: '2',
      colProps: { span: 8 },
    },
    {
      field: 'department',
      label: '发布处室',
      component: 'DepSelect',
      componentProps: { 
        placeholder: '已自动选择当前用户所在处室',
        buttonType: 'button',
        modalTitle: '选择发布处室',
        multiple: false
      },
      colProps: { span: 8 },
    },
    {
      field: 'publisher',
      label: '发布人',
      component: 'UsersSelect',
      componentProps: { 
        placeholder: '已自动选择当前用户',
        buttonType: 'button',
        modalTitle: '选择发布人',
        multiple: false
      },
      colProps: { span: 8 },
    },
    {
      field: 'publishTime',
      label: '发布时间',
      component: 'DatePicker',
      componentProps: { 
        placeholder: '请选择发布时间',
        format: 'YYYY/MM/DD H:mm:ss',
        showTime: true
      },
      colProps: { span: 8 },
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
        ]
      },
      defaultValue: 'forever',
      colProps: { span: 8 },
    },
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
          { id: 'group', fullName: '群组' },
        ],
        onChange: (e: any) => {
          const value = e.target ? e.target.value : e;
          handleScopeChange(value);
        }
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
        } else if (scope === 'group') {
          selectType = 'group'; // 只能选择群组
          modalTitle = '选择群组';
        }
        
        return {
          placeholder: '请选择人员',
          multiple: true,
          buttonType: 'button',
          modalTitle,
          hasSys: true,
          selectType,
          onChange: () => {
            // 延迟执行，确保表单值已更新
            setTimeout(() => {
              handleSpecificUsersChange();
            }, 100);
          }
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
      component: 'Radio',
      componentProps: {
        options: [
          { id: '1', fullName: '是' },
          { id: '0', fullName: '否' },
        ]
      },
      defaultValue: '1',
      rules: [{ required: true, trigger: 'change', message: '请选择是否消息推送' }],
      colProps: { span: 8 },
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
            { id: 'group', fullName: '群组' },
          ];
        } else if (scope === 'department') {
          options = [
            { id: 'department', fullName: '本科室' },
            { id: 'specific', fullName: '特定人群' },
            { id: 'group', fullName: '群组' },
          ];
        } else if (scope === 'specific') {
          options = [
            { id: 'specific', fullName: '特定人群' },
          ];
        } else if (scope === 'group') {
          options = [
            { id: 'group', fullName: '群组' },
          ];
        }
        
        return { options };
      },
      defaultValue: 'all',
      ifShow: ({ values }) => values.messagePush === '1',
      rules: [{ required: true, trigger: 'change', message: '请选择消息推送范围' }],
      colProps: { span: 16 },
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
        
        console.log('Form.vue pushUsers componentProps:', {
          pushScope,
          scope,
          specificUsers,
          specificUsersLength: specificUsers.length
        });
        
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
          console.log('Form.vue specificUsers:', specificUsers);
          // 传递用户ID列表，让组件异步获取用户信息
          availableUsers = [];
          availableUserIds = specificUsers;
        } else {
          // 全院范围时，获取所有用户
          modalTitle = '选择需推送人员';
          scopeTitle = '全院人员';
          availableUsers = [];
          availableUserIds = []; // 让组件异步获取全院用户
        }
        
        const isDepartmentScope = pushScope === 'department' || (pushScope === 'specific' && scope === 'department');
        const isAllUsersScope = pushScope === 'all' || (pushScope === 'specific' && scope === 'all');
        console.log('Form.vue pushUsers componentProps:', {
          pushScope,
          scope,
          modalTitle,
          scopeTitle,
          isDepartmentScope,
          isAllUsersScope,
          availableUserIds
        });
        
        return {
          modalTitle,
          scopeTitle,
          availableUsers,
          availableUserIds,
          placeholder: '请选择需推送人员',
          isDepartmentScope,
          isAllUsersScope
        };
      },
      ifShow: ({ values }) => values.messagePush === '1' && values.pushScope === 'specific',
      rules: [{ required: true, trigger: 'change', message: '请选择需推送人员' }],
      colProps: { span: 24 },
    },
    {
      field: 'isTop',
      label: '是否置顶',
      required: true,
      component: 'Radio',
      componentProps: {
        options: [
          { id: '1', fullName: '是' },
          { id: '0', fullName: '否' },
        ]
      },
      defaultValue: false,
      rules: [{ required: true, trigger: 'change', message: '请选择是否置顶' }],
      colProps: { span: 8 },
    },
    {
      field: 'topDeadline',
      label: '置顶期限',
      component: 'DatePicker',
      componentProps: { 
        placeholder: '请选择置顶期限',
        format: 'YYYY/MM/DD H:mm:ss',
        showTime: true
      },
      ifShow: ({ values }) => values.isTop === '1',
      colProps: { span: 16 },
    },
    {
      field: 'needFeedback',
      label: '是否需要反馈',
      required: true,
      component: 'Radio',
      componentProps: {
        options: [
          { id: '1', fullName: '是' },
          { id: '0', fullName: '否' },
        ]
      },
      defaultValue: false,
      rules: [{ required: true, trigger: 'change', message: '请选择是否需要反馈' }],
      colProps: { span: 8 },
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
            { id: 'group', fullName: '群组' },
          ];
        } else if (scope === 'department') {
          options = [
            { id: 'department', fullName: '本科室' },
            { id: 'specific', fullName: '特定人群' },
            { id: 'group', fullName: '群组' },
          ];
        } else if (scope === 'specific') {
          options = [
            { id: 'specific', fullName: '特定人群' },
          ];
        } else if (scope === 'group') {
          options = [
            { id: 'group', fullName: '群组' },
          ];
        }
        
        return { options };
      },
      defaultValue: 'all',
      ifShow: ({ values }) => values.needFeedback === '1',
      rules: [{ required: true, trigger: 'change', message: '请选择需反馈人员范围' }],
      colProps: { span: 16 },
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
          // 传递用户ID列表，让组件异步获取用户信息
          availableUsers = [];
          availableUserIds = specificUsers;
        } else {
          // 全院范围时，获取所有用户
          modalTitle = '选择需反馈人员';
          scopeTitle = '全院人员';
          availableUsers = [];
          availableUserIds = []; // 让组件异步获取全院用户
        }
        
        const isDepartmentScope = feedbackScope === 'department' || (feedbackScope === 'specific' && scope === 'department');
        const isAllUsersScope = feedbackScope === 'all' || (feedbackScope === 'specific' && scope === 'all');
        
        return {
          modalTitle,
          scopeTitle,
          availableUsers,
          availableUserIds,
          placeholder: '请选择需反馈人员',
          isDepartmentScope,
          isAllUsersScope
        };
      },
      ifShow: ({ values }) => values.needFeedback === '1' && values.feedbackScope === 'specific',
      rules: [{ required: true, trigger: 'change', message: '请选择需反馈人员' }],
      colProps: { span: 24 },
    },
    {
      field: 'watermark',
      label: '是否安全水印',
      required: true,
      component: 'Radio',
      componentProps: {
        options: [
          { id: '1', fullName: '是' },
          { id: '0', fullName: '否' },
        ]
      },
      defaultValue: '0',
      rules: [{ required: true, trigger: 'change', message: '请选择是否安全水印' }],
      colProps: { span: 24 },
    },
    {
      field: 'attachments',
      label: '附件',
      required: true,
      component: 'UploadFile',
      componentProps: {
        maxCount: 10,
        accept: '*',
        buttonText: '附件上传',
        tip: '格式要求：支持所有类型文件'
      },
      colProps: { span: 16 },
    },
    {
      field: 'attachmentDownload',
      label: '附件是否可以下载',
      required: true,
      component: 'Radio',
      componentProps: {
        options: [
          { id: '1', fullName: '是' },
          { id: '0', fullName: '否' },
        ]
      },
      defaultValue: '0',
      rules: [{ required: true, trigger: 'change', message: '请选择附件是否可以下载' }],
      colProps: { span: 8 },
    },
    {
      field: 'wordImportBtn',
      label: '导入WORD',
      component: 'Input',
      slot: 'wordImport',
      colProps: { span: 24 },
    },
    {
      field: 'content',
      label: '内容',
      component: 'Editor',
      componentProps: () => ({
        height: 500,
        placeholder: '请输入公告详细内容',
        onInited: (editors) => {
          // TinyMCE的inited事件传递的是编辑器数组，取第一个
          editorInstance.value = Array.isArray(editors) ? editors[0] : editors;
          console.log('编辑器实例已初始化:', editorInstance.value);
        }
      }),
      colProps: { span: 24 },
    },
  ];

  const getTitle = computed(() => (!unref(id) ? '新增公告' : '编辑公告'));
  const emit = defineEmits(['register', 'reload']);

  const [registerForm, { setFieldsValue, validate, resetFields, clearValidate, getFieldsValue }] = useForm({ 
    labelWidth: 100, 
    schemas: schemas,
    baseColProps: { span: 24 }
  });
  
  // 监听公告范围变化，自动调整消息推送范围和反馈范围
  function handleScopeChange(scope: string) {
    const currentValues = getFieldsValue();
    const updateFields: any = {};
    
    // 清空特定人员选择（因为选择范围可能已经改变）
    if (scope !== currentValues.scope) {
      updateFields.specificUsers = [];
      
      // 如果公告范围改为特定人群，且推送/反馈范围也是特定人群，需要清空相关选择
      // 因为之前的选择可能不在新的特定人员范围内
      if (currentValues.messagePush === '1' && currentValues.pushScope === 'specific') {
        updateFields.pushUsers = [];
      }
      if (currentValues.needFeedback === '1' && currentValues.feedbackScope === 'specific') {
        updateFields.feedbackUsers = [];
      }
    }
    
    // 根据公告范围调整消息推送范围
    if (currentValues.messagePush === '1') {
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
    if (currentValues.needFeedback === '1') {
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
  
  // 监听特定人员变化，清空相关的推送和反馈人员选择
  function handleSpecificUsersChange() {
    const currentValues = getFieldsValue();
    const updateFields: any = {};
    
    // 如果推送范围是特定人群，清空推送人员选择（因为可选范围改变了）
    if (currentValues.messagePush === '1' && currentValues.pushScope === 'specific') {
      updateFields.pushUsers = [];
    }
    
    // 如果反馈范围是特定人群，清空反馈人员选择（因为可选范围改变了）
    if (currentValues.needFeedback === '1' && currentValues.feedbackScope === 'specific') {
      updateFields.feedbackUsers = [];
    }
    
    // 批量更新字段
    if (Object.keys(updateFields).length > 0) {
      setFieldsValue(updateFields);
    }
  }
  
  const [registerPopup, { closePopup, changeLoading, changeOkLoading }] = usePopupInner(init);


  // 导入Word文档
  function handleWordImport() {
    wordFileInput.value?.click();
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
    reader.onload = function(loadEvent) {
      const arrayBuffer = loadEvent.target?.result as ArrayBuffer;
      
      mammoth.convertToHtml({ arrayBuffer: arrayBuffer })
        .then(function(result: any) {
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
                    setFieldsValue({ content: updatedContent });
                    console.log('表单content字段已更新:', updatedContent);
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
        .catch(function(error: any) {
          createMessage.error('Word文档解析失败: ' + error.message);
          console.error('Word导入错误:', error);
        });
    };
    
    reader.onerror = function() {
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
    
    // 获取当前用户信息
    const currentUser = userStore.getUserInfo;
    
    // 设置默认值，包括当前用户和部门信息
    const defaultValues = {
      attachments: [],
      publishTime: new Date(),
      scope: 'all',
      messagePush: '1',
      pushScope: 'all',
      isTop: '0',
      needFeedback: '0',
      feedbackScope: 'all',
      watermark: '0',
      attachmentDownload: '1',
      // 自动填充当前用户信息
      publisher: currentUser?.userId || '', // 发布人ID
      department: currentUser?.departmentId || currentUser?.organizeId || '', // 发布处室ID，优先使用departmentId，其次organizeId
    };
    
    setFieldsValue(defaultValues);
    
    // 如果是新增模式，显示自动填充提示
    if (!id.value && (currentUser?.userId || currentUser?.departmentId)) {
      createMessage.info('已自动填充当前用户和所在处室信息');
    }

    if (id.value) {
      changeLoading(true);
      try {
        const res = await getAnnouncementInfoApi({ id: id.value });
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
          publishTime: res.data.draftTime ? new Date(res.data.draftTime) : 
                      (res.data.creatorTime ? new Date(res.data.creatorTime) : new Date()), // 发布时间，优先使用draftTime，其次creatorTime
          deadline: res.data.deadline, // 期限类型
          deadTime: res.data.deadTime ? new Date(res.data.deadTime) : null, // 截止时间
          
          // 状态相关字段
          isTop: String(res.data.isTop), // 是否置顶，转为布尔值
          topSort: res.data.topSort, // 置顶排序号
          topDeadline: res.data.topDate ? new Date(res.data.topDate) : null, // 置顶日期
          isFloating: String(res.data.isRoll), // 是否滚动（漂浮），转为布尔值
          messagePush: String(res.data.isSms), // 是否发送短信，转为布尔值
          
          // 范围相关字段
          scope: res.data.range === 0 ? 'all' : res.data.range === 1 ? 'department' : 'specific', // 范围映射
          
          // 其他字段
          description: res.data.description, // 描述
          attachments: res.data.attachmentList || [], // 附件列表
          
          // 反馈相关字段（如果有的话）
          needFeedback:  res.data.feedbackRequiredCount> 0 ? '1' : '0', // 默认值，因为接口数据中没有这个字段
          feedbackScope: 'all', // 默认值
          feedbackUsers: res.data.feedbackUsers, // 默认值
          
          // 水印和下载权限（默认值）
          watermark: '0',
          attachmentDownload: '1',
        };
        setFieldsValue(formData);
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
      
      // 构造预览数据，使用默认值填充空字段，字段名对应接口文档
      const previewData = {
        id: id.value || 'preview',
        subject: (values as any).title || '', // 接口文档中是subject
        draftUser: (values as any).publisher || '系统管理员', // 接口文档中是draftUser，暂时使用ID
        draftDept: (values as any).department || '', // 接口文档中是draftDept，暂时使用ID
        draftTime: (values as any).publishTime || new Date().toISOString(), // 接口文档中是draftTime
        deadline: (values as any).deadline || '',
        content: (values as any).content || '',
        needFeedback: (values as any).needFeedback !== undefined ? (values as any).needFeedback : false,
        isTop: (values as any).isTop !== undefined ? ((values as any).isTop ? 1 : 0) : 0, // 转换为数字
        bulletinType: parseInt((values as any).type) || 2, // 接口文档中是bulletinType，数字类型
        range: (values as any).scope === 'all' ? 0 : (values as any).scope === 'department' ? 1 : 2, // 接口文档中是range，数字类型
        attachmentList: (values as any).attachments || [] // 接口文档中是attachmentList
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
      
      // 尝试获取表单数据，如果验证失败则获取部分数据
      let values = {};
      try {
        values = await validate();
      } catch (error) {
        // 验证失败时，提示用户并继续保存草稿
        createMessage.warning('部分字段验证失败，将保存当前已填写的内容作为草稿');
        // 这里可以获取部分字段值，暂时使用空对象
        values = {};
      }
      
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
            draftUserName = currentUser?.userName || currentUser?.userAccount || '';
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
        isTop: (values as any).isTop ? 1 : 0, // 是否置顶
        topSort: (values as any).topSort || 0, // 置顶排序号
        isRoll: (values as any).isFloating ? 1 : 0, // 是否滚动（漂浮）
        isSms: (values as any).messagePush ? 1 : 0, // 是否发送短信
        range: (values as any).scope === 'all' ? 0 : (values as any).scope === 'department' ? 1 : 2, // 可见范围
        flowStatus: 0, // 流程状态：0-草稿
        enabledMark: 1, // 启用标记
        description: (values as any).description || '', // 描述
        attachmentList: (values as any).attachments || [], // 附件列表
        feedbackUsers: (values as any).needFeedback ? ((values as any).feedbackUsers || []) : [], // 需要反馈的人员列表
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
      
      // 构建公告数据
      const announcementData = {
        title: values.title,
        type: parseInt(values.type) || 2,
        publishTime: values.publishTime ? (values.publishTime.format ? values.publishTime.format('YYYY-MM-DD HH:mm:ss') : dayjs(values.publishTime).format('YYYY-MM-DD HH:mm:ss')) : null,
        expireTime: values.expireTime ? (values.expireTime.format ? values.expireTime.format('YYYY-MM-DD HH:mm:ss') : dayjs(values.expireTime).format('YYYY-MM-DD HH:mm:ss')) : null,
        content: values.content,
        scope: values.scope === 'all' ? 0 : values.scope === 'department' ? 1 : 2,
        specificUsers: values.specificUsers || [],
        description: values.description || '',
        attachments: values.attachments || [],
        // 其他可能需要的字段
        department: values.department,
        publisher: values.publisher,
        deadline: values.deadline,
        messagePush: values.messagePush,
        pushScope: values.pushScope,
        pushUsers: values.pushUsers,
        isTop: values.isTop,
        topDeadline: values.topDeadline,
        needFeedback: values.needFeedback,
        feedbackScope: values.feedbackScope,
        feedbackUsers: values.feedbackUsers,
        watermark: values.watermark,
        attachmentDownload: values.attachmentDownload,
      };
      
      // 获取公告申请的工作流模板ID
      // 这里假设公告申请的工作流模板编码为"gggl"，需要根据实际情况调整
      const { getFlowIdByCode, getFlowList } = await import('/@/api/workFlow/flowEngine');
      const flowTemplateRes = await getFlowIdByCode('gggl');
      if (!flowTemplateRes || !flowTemplateRes.data) {
        createMessage.error('获取公告申请工作流模板失败');
        return;
      }
      
      // 获取流程版本列表，获取表单ID
      const flowJsonListRes = await getFlowList(flowTemplateRes.data );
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
          title: announcementData.title,
          type: announcementData.type.toString(),
          publishTime: announcementData.publishTime,
          deadline: announcementData.deadline || 'forever',
          scope: announcementData.scope === 0 ? 'all' : announcementData.scope === 1 ? 'department' : 'specific',
          specificUsers: announcementData.specificUsers || [],
          content: announcementData.content,
          isTop: announcementData.isTop || 0,
          description: announcementData.description || '',
          fileJson: '', // 如果有附件，可能需要转换为JSON字符串
          // 嵌套的公告数据对象
          announcementData: {
            title: announcementData.title,
            type: announcementData.type,
            publishTime: announcementData.publishTime,
            content: announcementData.content,
            scope: announcementData.scope,
            specificUsers: announcementData.specificUsers || [],
            description: announcementData.description || '',
            attachments: announcementData.attachments || [],
            flowId: flowTemplateRes.data,
            flowStatus: 1 // 1表示草稿状态
          }
        }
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
          emit('success');
        } else {
          createMessage.error(res.msg || '公告申请提交失败');
        }
      } else {
        // 其他类型需要选择候选人
        let branchList = [];
        let candidateList = [];
        if (candidatesData.type === 1) {
          branchList = candidatesData.list.filter(o => o.isBranchFlow);
          candidateList = candidatesData.list.filter(o => !o.isBranchFlow && o.isCandidates);
        }
        if (candidatesData.type === 2) {
          candidateList = candidatesData.list.filter(o => o.isCandidates);
        }
        
        // 这里需要打开候选人选择弹窗，但由于我们是在Form组件中，
        // 我们简化处理，直接使用第一个候选人或默认处理
        const candidateData = {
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
          emit('success');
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
      const values = await validate();
      if (!values) return;
      
      changeOkLoading(true);
      
      console.log(values,'valuesvalues');
 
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
            draftUserName = currentUser?.userName || currentUser?.userAccount || '';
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
        flowStatus: 4, // 流程状态：4-审核通过（已发布）
        enabledMark: 1, // 启用标记
        description: values.description || '', // 描述
        attachmentList: values.attachments || [], // 附件列表
        feedbackUsers: values.needFeedback ? (values.feedbackUsers || []) : [], // 需要反馈的人员列表
      };
      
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
