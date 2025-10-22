<template>
  <BasicModal
    @register="registerModal"
    title="新建文档"
    :width="900"
    :showOkBtn="true"
    :showCancelBtn="true"
    okText="确认"
    cancelText="取消"
    @ok="handleCreateDocument"
    @cancel="handleCancelCreateDocument">
    <div class="modal-content">
      <a-form :model="formData" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" class="centered-form">
        <div class="form-section">
          <a-form-item label="所属目录" required>
            <a-input v-model:value="currentDirectoryPath" disabled />
          </a-form-item>
          <a-form-item label="标题" required>
            <a-input v-model:value="formData.title" placeholder="请输入文档标题" />
          </a-form-item>
          <a-form-item label="发布科室">
            <a-select v-model:value="formData.department" disabled>
              <a-select-option value="info">信息部</a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item label="发布人">
            <a-input v-model:value="formData.publisher" disabled />
          </a-form-item>
          <a-form-item label="是否置顶">
            <a-radio-group v-model:value="formData.isTop">
              <a-radio value="1">是</a-radio>
              <a-radio value="0">否</a-radio>
            </a-radio-group>
          </a-form-item>
          <a-form-item label="文档排序">
            <a-input v-model:value="formData.documentOrder" placeholder="请输入排序号" />
          </a-form-item>
          <a-form-item label="附件" required>
            <a-upload v-model:file-list="formData.attachments" :before-upload="() => false" multiple :max-count="10">
              <a-button type="primary" ghost>
                <template #icon>
                  <Icon icon="ant-design:cloud-upload-outlined" />
                </template>
                附件上传
              </a-button>
            </a-upload>
            <div class="upload-tip">格式要求:支持所有类型文件</div>
          </a-form-item>
          <a-form-item label="附件是否可以下载" required>
            <a-radio-group v-model:value="formData.attachmentDownload">
              <a-radio value="1">是</a-radio>
              <a-radio value="0">否</a-radio>
            </a-radio-group>
          </a-form-item>
          <a-form-item label="导入WORD">
            <div class="flex items-center gap-2">
              <a-button type="primary" ghost @click="handleWordImport" class="bg-blue-50 border-blue-300">
                <template #icon>
                  <Icon icon="ant-design:file-text-outlined" />
                </template>
                导入WORD
              </a-button>
              <span class="text-red-500 text-sm">快速将word的内容导入到下面的内容编辑框中</span>
              <input ref="wordFileInput" type="file" accept=".doc,.docx" style="display: none" @change="handleWordFileChange" />
            </div>
          </a-form-item>
          <a-form-item label="内容">
            <Editor v-model:value="formData.content" :height="400" placeholder="请输入文档详细内容" @inited="handleEditorInited" />
          </a-form-item>
        </div>
      </a-form>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import mammoth from 'mammoth';
  import Editor from '/@/components/Tinymce/src/Editor.vue';

  const emit = defineEmits(['success']);

  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 当前目录路径
  const currentDirectoryPath = ref('医务部知识库 > 课题批文 > 10月份批文');

  // Word导入相关
  const wordFileInput = ref<HTMLInputElement>();
  const documentEditorInstance = ref<any>(null);

  // 表单数据
  const formData = ref({
    title: '',
    department: 'info',
    publisher: '系统管理员',
    isTop: '0',
    documentOrder: '',
    attachments: [],
    attachmentDownload: '0',
    content: '',
  });

  // 打开弹窗
  function open() {
    resetForm();
    openModal(true);
  }

  // 处理编辑器初始化
  function handleEditorInited(editors: any) {
    // TinyMCE的inited事件传递的是编辑器数组，取第一个
    documentEditorInstance.value = Array.isArray(editors) ? editors[0] : editors;
    console.log('文档编辑器已初始化:', documentEditorInstance.value);
  }

  // 创建文档
  async function handleCreateDocument() {
    // 验证必填字段
    if (!formData.value.title.trim()) {
      createMessage.error('文档标题不能为空');
      return;
    }
    if (!formData.value.attachments.length) {
      createMessage.error('请上传附件');
      return;
    }

    // 获取富文本编辑器内容
    let content = formData.value.content;
    if (documentEditorInstance.value) {
      try {
        content = documentEditorInstance.value.getContent();
        console.log('从编辑器获取的内容:', content);
      } catch (error) {
        console.error('获取编辑器内容失败:', error);
        createMessage.warning('获取编辑器内容失败，使用表单中的内容');
      }
    }

    // 创建新的文档数据
    const newDocument = {
      id: `doc-${Date.now()}`,
      title: formData.value.title,
      department: formData.value.department,
      publisher: formData.value.publisher,
      isTop: formData.value.isTop,
      documentOrder: formData.value.documentOrder,
      attachments: formData.value.attachments,
      attachmentDownload: formData.value.attachmentDownload,
      content: content,
      createTime: new Date().toISOString(),
    };

    console.log('创建新文档:', newDocument);
    createMessage.success('文档创建成功！');

    // 关闭弹窗并重置表单
    closeModal();
    resetForm();

    // 触发成功事件
    emit('success', newDocument);
  }

  // 取消创建文档
  function handleCancelCreateDocument() {
    closeModal();
    resetForm();
  }

  // 重置表单
  function resetForm() {
    formData.value = {
      title: '',
      department: 'info',
      publisher: '系统管理员',
      isTop: '0',
      documentOrder: '',
      attachments: [],
      attachmentDownload: '0',
      content: '',
    };

    // 清空编辑器内容
    if (documentEditorInstance.value) {
      try {
        documentEditorInstance.value.setContent('');
      } catch (error) {
        console.error('清空编辑器内容失败:', error);
      }
    }
  }

  // Word导入功能
  function handleWordImport() {
    wordFileInput.value?.click();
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

    // 检查编辑器实例是否存在
    if (!documentEditorInstance.value) {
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

          // 使用编辑器API插入内容
          if (documentEditorInstance.value) {
            try {
              let insertSuccess = false;

              // TinyMCE标准API - 使用selection.setContent插入内容
              if (documentEditorInstance.value.selection && typeof documentEditorInstance.value.selection.setContent === 'function') {
                documentEditorInstance.value.selection.setContent(html);
                insertSuccess = true;
              }
              // 备用方案 - 使用editorCommands
              else if (documentEditorInstance.value.editorCommands && typeof documentEditorInstance.value.editorCommands.execCommand === 'function') {
                documentEditorInstance.value.editorCommands.execCommand('mceInsertContent', false, html);
                insertSuccess = true;
              }
              // 最后的备用方案 - 直接设置内容
              else if (typeof documentEditorInstance.value.setContent === 'function') {
                const currentContent = documentEditorInstance.value.getContent() || '';
                documentEditorInstance.value.setContent(currentContent + html);
                insertSuccess = true;
              }

              if (insertSuccess) {
                // 手动触发表单字段更新
                setTimeout(() => {
                  try {
                    const updatedContent = documentEditorInstance.value.getContent();
                    formData.value.content = updatedContent;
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

  // 暴露方法给父组件
  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .modal-content {
    padding: 20px;
    max-width: 100%;
    margin: 0 auto;
  }

  .centered-form {
    max-width: 800px;
    margin: 0 auto;
  }

  .form-section {
    margin-bottom: 24px;

    h4 {
      margin-bottom: 16px;
      color: #333;
      font-size: 14px;
      font-weight: 500;
      border-bottom: 1px solid #f0f0f0;
      padding-bottom: 8px;
    }
  }

  .upload-tip {
    color: #999;
    font-size: 12px;
    margin-top: 4px;
  }

  .flex {
    display: flex;
  }

  .items-center {
    align-items: center;
  }

  .gap-2 {
    gap: 8px;
  }

  .text-red-500 {
    color: #ef4444;
  }

  .text-sm {
    font-size: 12px;
  }

  .bg-blue-50 {
    background-color: #eff6ff;
  }

  .border-blue-300 {
    border-color: #93c5fd;
  }
</style>
