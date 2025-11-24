<template>
  <BasicModal
    @register="registerModal"
    title="文档详情"
    :width="1000"
    :minHeight="500"
    :maxHeight="'80vh'"
    :showOkBtn="false"
    :showCancelBtn="false"
    :canFullscreen="true">
    <div class="document-preview">
      <!-- 文档标题 -->
      <h1 class="document-title">{{ state.title }}</h1>

      <!-- 元数据信息 -->
      <div class="meta-info">
        <div class="meta-item">
          <span class="meta-label">发布人：</span>
          <span class="meta-value">{{ state.publishUser }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">发布科室：</span>
          <span class="meta-value">{{ state.publishDept }}</span>
        </div>
        <!-- <div class="meta-item">
          <span class="meta-label">是否置顶：</span>
          <span class="meta-value">{{ state.isTop === '1' ? '是' : '否' }}</span>
        </div> -->
        <div class="meta-item" v-if="state.attachFileName">
          <span class="meta-label">附件：</span>
          <span class="meta-value">
            <span class="attachment-name">{{ state.attachFileName }}</span>
            <span class="attachment-actions">
              <Icon icon="ant-design:eye-outlined" class="action-icon preview-icon" title="预览附件" @click="handlePreviewAttachment" />
              <Icon
                v-if="state.attachDownload !== '0'"
                icon="ant-design:download-outlined"
                class="action-icon download-icon"
                title="下载附件"
                @click="handleDownloadAttachment" />
            </span>
          </span>
        </div>
        <!-- <div class="meta-item">
          <span class="meta-label">附件可下载：</span>
          <span class="meta-value">{{ state.attachDownload === '1' ? '是' : '否' }}</span>
        </div> -->
      </div>

      <!-- 文档内容 -->
      <div class="document-content" v-html="state.content"></div>
    </div>

    <!-- Foxit 文档编辑器 -->
    <FoxitDocEditor ref="foxitEditorRef" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { getDocumentDetail } from '/@/api/extend/knowledge';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { defHttp } from '/@/utils/http/axios';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';

  defineOptions({ name: 'DocumentPreviewModal' });

  const { createMessage } = useMessage();

  // FoxitDocEditor 引用
  const foxitEditorRef = ref();

  interface State {
    id: string;
    title: string;
    publishUser: string;
    publishDept: string;
    isTop: string;
    attachFileId: string;
    attachFileName: string;
    attachDownload: string;
    content: string;
    filePath: string;
    fileTitle: string;
  }

  const state = reactive<State>({
    id: '',
    title: '',
    publishUser: '',
    publishDept: '',
    isTop: '0',
    attachFileId: '',
    attachFileName: '',
    attachDownload: '0',
    content: '',
    filePath: '',
    fileTitle: '',
  });

  const [registerModal, { setModalProps }] = useModalInner(async data => {
    console.log('预览弹窗接收到的数据:', data);

    // 重置状态
    Object.assign(state, {
      id: '',
      title: '',
      publishUser: '',
      publishDept: '',
      isTop: '0',
      attachFileId: '',
      attachFileName: '',
      attachDownload: '0',
      content: '',
      filePath: '',
      fileTitle: '',
    });

    if (data && data.relationId) {
      setModalProps({ loading: true });
      await loadDocumentDetail(data.relationId);
      setModalProps({ loading: false });
    }
  });

  // 加载文档详情
  async function loadDocumentDetail(relationId: string) {
    try {
      console.log('开始加载文档详情，relationId:', relationId);
      const res = await getDocumentDetail(relationId);
      console.log('获取文档详情响应:', res);

      if (res.data) {
        const detail = res.data;
        console.log('文档详情数据:', detail);

        // 更新状态
        Object.assign(state, {
          id: detail.id || '',
          title: detail.title || '',
          publishUser: detail.publishUser || '',
          publishDept: detail.publishDept || '',
          isTop: String(detail.isTop || '0'),
          attachFileId: detail.attachFileId || '',
          attachFileName: detail.attachFileName || '',
          attachDownload: String(detail.attachDownload || '0'),
          content: detail.content || '',
          filePath: detail.filePath || '',
          fileTitle: detail.fileTitle || '',
        });

        console.log('状态更新后:', state);
      }
    } catch (error) {
      console.error('获取文档详情失败:', error);
      createMessage.error('获取文档详情失败');
    }
  }

  // 预览附件
  function handlePreviewAttachment() {
    if (!state.filePath || !state.fileTitle) {
      createMessage.warning('附件路径信息缺失，无法预览');
      return;
    }

    // 拼接完整的文件路径
    const fullPath = `${state.filePath}${state.fileTitle}`;
    const displayName = state.attachFileName || state.fileTitle;

    console.log('预览附件:', {
      filePath: state.filePath,
      fileTitle: state.fileTitle,
      fullPath,
      displayName,
    });

    // 使用 Foxit 编辑器打开预览（只读模式）
    foxitEditorRef.value?.open({
      mode: 'view',
      filePath: fullPath,
      name: displayName,
    });
  }

  // 下载附件
  async function handleDownloadAttachment() {
    // 检查是否允许下载
    if (state.attachDownload === '0') {
      createMessage.warning('该附件不允许下载');
      return;
    }

    if (!state.attachFileId) {
      createMessage.warning('附件信息缺失');
      return;
    }

    try {
      // 调用下载接口
      const response = await defHttp.get(
        {
          url: `/api/common/upload/${state.attachFileId}`,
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

      // 设置下载文件名
      const fileName = state.attachFileName || `attachment_${state.attachFileId}`;
      link.download = fileName;

      // 触发下载
      document.body.appendChild(link);
      link.click();

      // 清理
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      createMessage.success('附件下载成功！');
    } catch (error) {
      console.error('下载附件失败:', error);
      createMessage.error('附件下载失败，请重试');
    }
  }

  // 暴露方法
  defineExpose({
    loadDocumentDetail,
  });
</script>

<style lang="less" scoped>
  .document-preview {
    padding: 20px;
    overflow-y: hidden;

    .document-title {
      text-align: center;
      font-size: 24px;
      font-weight: bold;
      color: #d32f2f;
      margin-bottom: 20px;
      line-height: 1.5;
    }

    .meta-info {
      border-top: 2px solid #333;
      border-bottom: 2px solid #333;
      padding: 15px 0;
      margin-bottom: 30px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;

      .meta-item {
        display: flex;
        font-size: 14px;

        .meta-label {
          font-weight: 500;
          color: #666;
          min-width: 80px;
        }

        .meta-value {
          color: #333;
          flex: 1;
          display: flex;
          align-items: center;
          gap: 12px;

          a {
            color: #1890ff;
            text-decoration: none;

            &:hover {
              text-decoration: underline;
            }
          }

          .attachment-actions {
            display: flex;
            gap: 8px;

            .action-icon {
              font-size: 16px;
              cursor: pointer;
              padding: 4px;
              border-radius: 4px;
              transition: all 0.3s;

              &.preview-icon {
                color: #1890ff;

                &:hover {
                  background: #e6f7ff;
                  color: #40a9ff;
                }
              }

              &.download-icon {
                color: #52c41a;

                &:hover {
                  background: #f6ffed;
                  color: #73d13d;
                }
              }
            }
          }
        }
      }
    }

    .document-content {
      font-size: 16px;
      line-height: 1.8;
      color: #333;
      min-height: 300px;

      :deep(img) {
        max-width: 100%;
        height: auto;
      }

      :deep(table) {
        width: 100%;
        border-collapse: collapse;
        margin: 15px 0;

        td,
        th {
          border: 1px solid #ddd;
          padding: 8px;
        }

        th {
          background-color: #f5f5f5;
          font-weight: bold;
        }
      }

      :deep(p) {
        margin-bottom: 10px;
      }

      :deep(ul),
      :deep(ol) {
        margin-left: 20px;
        margin-bottom: 10px;
      }
    }
  }
</style>
