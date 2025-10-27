<template>
  <BasicModal
    @register="registerModal"
    title="编辑文档"
    :width="900"
    :showOkBtn="true"
    :showCancelBtn="true"
    okText="确认"
    cancelText="取消"
    @ok="handleUpdateDocument"
    @cancel="handleCancel">
    <div class="modal-content">
      <a-form :model="formData" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" class="centered-form">
        <div class="form-section">
          <a-form-item label="标题" required>
            <a-input v-model:value="formData.title" placeholder="请输入文档标题" />
          </a-form-item>
          <a-form-item label="发布科室">
            <a-input v-model:value="formData.publishDept" disabled />
          </a-form-item>
          <a-form-item label="发布人">
            <a-input v-model:value="formData.publishUser" disabled />
          </a-form-item>
          <a-form-item label="是否置顶">
            <a-radio-group v-model:value="formData.isTop">
              <a-radio value="1">是</a-radio>
              <a-radio value="0">否</a-radio>
            </a-radio-group>
          </a-form-item>
          <a-form-item label="附件" required>
            <!-- 显示已上传的附件 -->
            <div v-if="!isUploadingNewFile && formData.attachFileName" class="uploaded-file">
              <Icon icon="ant-design:file-outlined" class="file-icon" />
              <span class="file-name">{{ formData.attachFileName }}</span>
              <a-button type="link" size="small" @click="handleChangeFile">更换附件</a-button>
            </div>
            <!-- 上传新附件 -->
            <a-upload v-else v-model:file-list="newAttachments" :before-upload="() => false" :max-count="1" @change="handleAttachmentChange">
              <a-button type="primary" ghost>
                <template #icon>
                  <Icon icon="ant-design:cloud-upload-outlined" />
                </template>
                {{ formData.attachFileName ? '更换附件' : '附件上传' }}
              </a-button>
            </a-upload>
            <div class="upload-tip">格式要求:支持所有类型文件</div>
          </a-form-item>
          <a-form-item label="附件是否可以下载" required>
            <a-radio-group v-model:value="formData.attachDownload">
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
  import { ref, computed } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import mammoth from 'mammoth';
  import Editor from '/@/components/Tinymce/src/Editor.vue';
  import { uploadFile, getDocumentDetail, updateDocument, type UpdateDocumentParams } from '/@/api/extend/knowledge';

  const emit = defineEmits(['success']);

  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // Word导入相关
  const wordFileInput = ref<HTMLInputElement>();
  const documentEditorInstance = ref<any>(null);

  // 当前文档ID
  const documentId = ref('');

  // 是否正在上传新文件
  const isUploadingNewFile = ref(false);
  const newAttachments = ref<any[]>([]);
  const uploadedFileInfo = ref<any>(null);

  // 表单数据
  const formData = ref({
    title: '',
    publishDept: '',
    publishDeptId: '',
    publishUser: '',
    publishUserId: '',
    isTop: '0',
    attachFileId: '',
    attachFileName: '',
    attachDownload: '0',
    content: '',
  });

  // 打开弹窗
  async function open(docId: string) {
    documentId.value = docId;
    isUploadingNewFile.value = false;
    newAttachments.value = [];
    uploadedFileInfo.value = null;

    openModal(true);

    // 获取文档详情
    await loadDocumentDetail(docId);
  }

  // 加载文档详情
  async function loadDocumentDetail(id: string) {
    try {
      const res = await getDocumentDetail(id);
      if (res.data) {
        const detail = res.data;

        // 填充表单数据
        formData.value = {
          title: detail.title || '',
          publishDept: detail.publishDept || '',
          publishDeptId: detail.publishDeptId || '',
          publishUser: detail.publishUser || '',
          publishUserId: detail.publishUserId || '',
          isTop: String(detail.isTop || '0'),
          attachFileId: detail.attachFileId || '',
          attachFileName: detail.attachFileName || '',
          attachDownload: String(detail.attachDownload || '0'),
          content: detail.content || '',
        };

        // 设置编辑器内容
        if (documentEditorInstance.value && detail.content) {
          try {
            documentEditorInstance.value.setContent(detail.content);
          } catch (error) {
            console.error('设置编辑器内容失败:', error);
          }
        }
      }
    } catch (error) {
      console.error('获取文档详情失败:', error);
      createMessage.error('获取文档详情失败');
    }
  }

  // 处理编辑器初始化
  function handleEditorInited(editors: any) {
    documentEditorInstance.value = Array.isArray(editors) ? editors[0] : editors;
    console.log('文档编辑器已初始化:', documentEditorInstance.value);
  }

  // 更换附件
  function handleChangeFile() {
    isUploadingNewFile.value = true;
    newAttachments.value = [];
  }

  // 附件变化处理
  function handleAttachmentChange() {
    // 附件列表已更新
  }

  // 更新文档
  async function handleUpdateDocument() {
    // 验证必填字段
    if (!formData.value.title.trim()) {
      createMessage.error('文档标题不能为空');
      return;
    }

    const hide = createMessage.loading('文档更新中...', 0);

    try {
      // 1. 如果上传了新附件，先上传获取信息
      if (newAttachments.value.length > 0) {
        const file = newAttachments.value[0].originFileObj;
        const uploadRes = await uploadFile(file);

        if (!uploadRes.data || !uploadRes.data) {
          hide();
          createMessage.error('附件上传失败');
          return;
        }

        uploadedFileInfo.value = uploadRes.data;
        console.log('新附件上传成功，完整信息:', uploadedFileInfo.value);
      }

      // 2. 获取富文本编辑器内容
      let content = formData.value.content;
      if (documentEditorInstance.value) {
        try {
          content = documentEditorInstance.value.getContent();
          console.log('从编辑器获取的内容:', content);
        } catch (error) {
          console.error('获取编辑器内容失败:', error);
        }
      }

      // 3. 准备API参数
      const params: UpdateDocumentParams = {
        title: formData.value.title.trim(),
        isTop: formData.value.isTop,
        attachDownload: formData.value.attachDownload,
        content: content || '',
        publishUser: formData.value.publishUser,
        publishUserId: formData.value.publishUserId,
        publishDept: formData.value.publishDept,
        publishDeptId: formData.value.publishDeptId,
        // 如果有新上传的附件，使用新的；否则使用原来的
        attachFileId: uploadedFileInfo.value?.fileId || formData.value.attachFileId,
        attachFileName: uploadedFileInfo.value?.originalName || formData.value.attachFileName,
        fileName: formData.value.title.trim(),
      };

      // 如果有新上传的附件，添加完整信息
      if (uploadedFileInfo.value) {
        params.originalName = uploadedFileInfo.value.originalName;
        params.fileName = formData.value.title.trim();
        params.fileSize = uploadedFileInfo.value.fileSize;
        params.filePath = uploadedFileInfo.value.filePath;
        params.filetype = uploadedFileInfo.value.filetype;
        params.fileTitle = uploadedFileInfo.value.fileName;
      }

      // 4. 调用API更新文档（relationId 作为第一个参数）
      await updateDocument(documentId.value, params);

      hide();
      // createMessage.success('文档更新成功！');

      // 关闭弹窗
      closeModal();

      // 触发成功事件
      emit('success');
    } catch (error) {
      hide();
      console.error('更新文档失败:', error);
      createMessage.error('更新文档失败，请重试');
    }
  }

  // 取消
  function handleCancel() {
    closeModal();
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
          let html = result.value;
          html = processWordHtml(html);

          if (documentEditorInstance.value) {
            try {
              let insertSuccess = false;

              if (documentEditorInstance.value.selection && typeof documentEditorInstance.value.selection.setContent === 'function') {
                documentEditorInstance.value.selection.setContent(html);
                insertSuccess = true;
              } else if (documentEditorInstance.value.editorCommands && typeof documentEditorInstance.value.editorCommands.execCommand === 'function') {
                documentEditorInstance.value.editorCommands.execCommand('mceInsertContent', false, html);
                insertSuccess = true;
              } else if (typeof documentEditorInstance.value.setContent === 'function') {
                const currentContent = documentEditorInstance.value.getContent() || '';
                documentEditorInstance.value.setContent(currentContent + html);
                insertSuccess = true;
              }

              if (insertSuccess) {
                setTimeout(() => {
                  try {
                    const updatedContent = documentEditorInstance.value.getContent();
                    formData.value.content = updatedContent;
                  } catch (error) {
                    console.error('更新表单字段失败:', error);
                  }
                }, 100);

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

          if (result.messages && result.messages.length > 0) {
            console.warn('Word导入警告:', result.messages);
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
    target.value = '';
  }

  // 处理Word导入的HTML
  function processWordHtml(html: string): string {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    const tables = doc.querySelectorAll('table');
    tables.forEach(table => {
      table.style.width = '100%';
      table.style.borderCollapse = 'collapse';
      table.style.tableLayout = 'auto';
      table.setAttribute('border', '1');
      table.setAttribute('cellpadding', '5');
      table.setAttribute('cellspacing', '0');

      const cells = table.querySelectorAll('td, th');
      cells.forEach(cell => {
        if (!cell.getAttribute('style')?.includes('border')) {
          const currentStyle = cell.getAttribute('style') || '';
          cell.setAttribute('style', currentStyle + '; border: 1px solid #ddd; padding: 8px;');
        }
      });

      const ths = table.querySelectorAll('th');
      ths.forEach(th => {
        const currentStyle = th.getAttribute('style') || '';
        if (!currentStyle.includes('background')) {
          th.setAttribute('style', currentStyle + '; background-color: #f5f5f5; font-weight: bold;');
        }
      });
    });

    const images = doc.querySelectorAll('img');
    images.forEach(img => {
      const currentStyle = img.getAttribute('style') || '';
      if (!currentStyle.includes('max-width')) {
        img.setAttribute('style', currentStyle + '; max-width: 100%; height: auto;');
      }
    });

    return doc.body.innerHTML;
  }

  // 暴露方法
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

  .uploaded-file {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: #f5f5f5;
    border-radius: 4px;

    .file-icon {
      font-size: 16px;
      color: #1890ff;
    }

    .file-name {
      flex: 1;
      color: #333;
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
