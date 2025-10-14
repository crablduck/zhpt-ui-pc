<template>
  <BasicPopup 
    v-bind="$attrs" 
    @register="registerPopup" 
    :title="getTitle" 
    :width="900"
    showOkBtn 
    @ok="handleSubmit"
  >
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
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { ref, unref, computed } from 'vue';
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { 
    getAnnouncementInfoApi
  } from '/@/api/system/announcement';
  import { useMessage } from '/@/hooks/web/useMessage';

  const id = ref('');
  const wordFileInput = ref<HTMLInputElement>();
  const { createMessage } = useMessage();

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
          { id: '1', fullName: '重要公告' },
          { id: '2', fullName: '一般公告' },
          { id: '3', fullName: '通知' },
        ]
      },
      defaultValue: '2',
      colProps: { span: 8 },
    },
    {
      field: 'department',
      label: '发布处室',
      component: 'Select',
      componentProps: { 
        placeholder: '请选择发布处室',
        options: [
          { id: '1', fullName: '信息部' },
          { id: '2', fullName: '人事部' },
          { id: '3', fullName: '财务部' },
          { id: '4', fullName: '技术部' },
        ]
      },
      colProps: { span: 8 },
    },
    {
      field: 'publisher',
      label: '发布人',
      component: 'Input',
      componentProps: { placeholder: '请输入发布人' },
      defaultValue: '系统管理员',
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
        ]
      },
      defaultValue: 'all',
      rules: [{ required: true, trigger: 'change', message: '请选择公告范围' }],
      colProps: { span: 24 },
    },
    {
      field: 'specificUsers',
      label: '特定人员',
      required: true,
      component: 'Textarea',
      componentProps: { 
        placeholder: '请输入特定人员',
        rows: 2
      },
      ifShow: ({ values }) => values.scope === 'specific',
      rules: [{ required: true, trigger: 'blur', message: '请输入特定人员' }],
      colProps: { span: 24 },
    },
    {
      field: 'messagePush',
      label: '是否消息推送',
      required: true,
      component: 'Radio',
      componentProps: {
        options: [
          { id: true, fullName: '是' },
          { id: false, fullName: '否' },
        ]
      },
      defaultValue: true,
      rules: [{ required: true, trigger: 'change', message: '请选择是否消息推送' }],
      colProps: { span: 8 },
    },
    {
      field: 'pushScope',
      label: '消息推送范围',
      required: true,
      component: 'Radio',
      componentProps: {
        options: [
          { id: 'all', fullName: '全院' },
          { id: 'department', fullName: '本科室' },
          { id: 'specific', fullName: '特定人群' },
          { id: 'group', fullName: '群组' },
        ]
      },
      defaultValue: 'all',
      ifShow: ({ values }) => values.messagePush === true,
      rules: [{ required: true, trigger: 'change', message: '请选择消息推送范围' }],
      colProps: { span: 16 },
    },
    {
      field: 'pushUsers',
      label: '需推送人员',
      required: true,
      component: 'Textarea',
      componentProps: { 
        placeholder: '请输入需推送人员',
        rows: 2
      },
      ifShow: ({ values }) => values.messagePush === true && values.pushScope === 'specific',
      rules: [{ required: true, trigger: 'blur', message: '请输入需推送人员' }],
      colProps: { span: 24 },
    },
    {
      field: 'isTop',
      label: '是否置顶',
      required: true,
      component: 'Radio',
      componentProps: {
        options: [
          { id: true, fullName: '是' },
          { id: false, fullName: '否' },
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
      ifShow: ({ values }) => values.isTop === true,
      colProps: { span: 16 },
    },
    {
      field: 'needFeedback',
      label: '是否需要反馈',
      required: true,
      component: 'Radio',
      componentProps: {
        options: [
          { id: true, fullName: '是' },
          { id: false, fullName: '否' },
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
      componentProps: {
        options: [
          { id: 'all', fullName: '全院' },
          { id: 'department', fullName: '本科室' },
          { id: 'specific', fullName: '特定人群' },
          { id: 'group', fullName: '群组' },
        ]
      },
      defaultValue: 'all',
      ifShow: ({ values }) => values.needFeedback === true,
      rules: [{ required: true, trigger: 'change', message: '请选择需反馈人员范围' }],
      colProps: { span: 16 },
    },
    {
      field: 'feedbackUsers',
      label: '需反馈人员',
      required: true,
      component: 'Textarea',
      componentProps: { 
        placeholder: '请输入需反馈人员',
        rows: 2
      },
      ifShow: ({ values }) => values.needFeedback === true && values.feedbackScope === 'specific',
      rules: [{ required: true, trigger: 'blur', message: '请输入需反馈人员' }],
      colProps: { span: 24 },
    },
    {
      field: 'watermark',
      label: '是否安全水印',
      required: true,
      component: 'Radio',
      componentProps: {
        options: [
          { id: true, fullName: '是' },
          { id: false, fullName: '否' },
        ]
      },
      defaultValue: false,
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
          { id: true, fullName: '是' },
          { id: false, fullName: '否' },
        ]
      },
      defaultValue: true,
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
      componentProps: {
        height: 500,
        placeholder: '请输入公告详细内容'
      },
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
  
  const [registerPopup, { closePopup, changeLoading, changeOkLoading }] = usePopupInner(init);

  // 导入Word文档
  function handleWordImport() {
    wordFileInput.value?.click();
  }

  // 处理Word文件选择
  function handleWordFileChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    
    if (file) {
      if (file.name.endsWith('.docx') || file.name.endsWith('.doc')) {
        // 真实实现需要安装 mammoth 库：npm install mammoth
        // import mammoth from 'mammoth';
        
        // 真实的Word导入实现（需要安装mammoth库）：
        /*
        const reader = new FileReader();
        reader.onload = function(loadEvent) {
          const arrayBuffer = loadEvent.target?.result as ArrayBuffer;
          mammoth.convertToHtml({ arrayBuffer: arrayBuffer })
            .then(function(result) {
              const html = result.html; // 转换后的HTML
              setFieldsValue({ content: html });
              createMessage.success('Word文档导入成功！');
              
              // 显示警告信息（如果有的话）
              if (result.messages.length > 0) {
                console.warn('Word导入警告:', result.messages);
              }
            })
            .catch(function(error) {
              createMessage.error('Word文档解析失败: ' + error.message);
            });
        };
        reader.readAsArrayBuffer(file);
        */
        
        // 当前为演示模式 - 模拟导入内容
        createMessage.info('Word导入功能演示模式（需要集成mammoth.js库实现真实功能）');
        
        // 获取当前内容
        const currentValues = getFieldsValue();
        const currentContent = currentValues.content || '';
        
        const mockContent = `
          <h2>从Word文档导入的内容示例</h2>
          <p>文件名：${file.name}</p>
          <p>文件大小：${(file.size / 1024).toFixed(2)} KB</p>
          <p>这是从Word文档中导入的示例内容，保持了原有格式：</p>
          <p><strong>粗体文本</strong> 和 <em>斜体文本</em> 格式已保持。</p>
          <h3>列表内容：</h3>
          <ul>
            <li>重要事项一</li>
            <li>重要事项二</li>
            <li>重要事项三</li>
          </ul>
          <p>您可以继续编辑这些内容，或者直接发布。</p>
          <p><span style="color: #1890ff;">提示：真实环境中会解析Word文档的实际内容</span></p>
        `;
        
        // 追加或替换内容
        const finalContent = currentContent ? currentContent + '<br/>' + mockContent : mockContent;
        setFieldsValue({ content: finalContent });
        createMessage.success('Word内容已导入到编辑器！');
      } else {
        createMessage.error('请选择.doc或.docx格式的Word文档');
      }
      
      // 清空文件输入
      target.value = '';
    }
  }

  async function init(data) {
    resetFields();
    clearValidate();
    id.value = data.id;
    
    // 设置默认值
    setFieldsValue({
      attachments: [],
      publishTime: new Date(),
      scope: 'all',
      messagePush: true,
      pushScope: 'all',
      isTop: false,
      needFeedback: false,
      feedbackScope: 'all',
      watermark: false,
      attachmentDownload: true,
    });

    if (id.value) {
      changeLoading(true);
      try {
        const res = await getAnnouncementInfoApi(id.value);
        const formData = {
          ...res.data,
          attachments: res.data.attachments ? (typeof res.data.attachments === 'string' ? JSON.parse(res.data.attachments) : res.data.attachments) : [],
        };
        setFieldsValue(formData);
      } catch (error) {
        createMessage.error('获取公告信息失败');
      } finally {
        changeLoading(false);
      }
    }
  }

  async function handleSubmit() {
    try {
      const values = await validate();
      if (!values) return;
      
      changeOkLoading(true);
      
      // Mock 成功响应
      const mockResponse = {
        code: 200,
        msg: id.value ? '编辑成功' : '新增成功'
      };
      
      createMessage.success(mockResponse.msg);
      closePopup();
      emit('reload');
    } catch (error) {
      createMessage.error('操作失败');
    } finally {
      changeOkLoading(false);
    }
  }
</script>
