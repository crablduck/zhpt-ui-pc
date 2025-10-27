<template>
  <div class="p-4">
    <a-card title="Foxit 文档编辑器示例" class="mb-4">
      <a-space direction="vertical" :size="16" style="width: 100%">
        <!-- 基础操作 -->
        <a-card type="inner" title="基础操作" size="small">
          <a-space wrap>
            <a-button type="primary" size="large" @click="handleDraft">
              起草正文
            </a-button>
            <a-button type="primary" size="large" @click="handleEdit">
              编辑文档
            </a-button>
            <a-button type="primary" size="large" @click="handleView">
              查看文档
            </a-button>
          </a-space>
        </a-card>

        <!-- 套红操作 -->
        <a-card type="inner" title="套红操作" size="small">
          <a-space wrap>
            <a-button type="primary" size="large" @click="handleTaohongByClient">
              套红（前端）
            </a-button>
            <a-button type="primary" size="large" @click="handleTaohongByServer">
              套红（服务端）
            </a-button>
          </a-space>
        </a-card>

        <!-- 高级操作 -->
        <a-card type="inner" title="高级操作" size="small">
          <a-space wrap>
            <a-button size="large" @click="handleBatchOperations">
              批量操作示例
            </a-button>
          </a-space>
        </a-card>
      </a-space>
    </a-card>

    <!-- Foxit 文档编辑器组件 -->
    <FoxitDocEditor
      ref="editorRef"
      :taohong-config="taohongConfig"
      @save="handleSave"
      @close="handleClose"
      @ready="handleReady"
      @error="handleError"
      @taohong="handleTaohongComplete">
      <!-- 自定义工具栏插槽示例（已注释，如需自定义可取消注释） -->
      <!-- <template #toolbar="{ save, download, cancel }">
        <a-button type="primary" @click="save">保存</a-button>
        <a-button @click="download">下载</a-button>
        <a-button @click="cancel">关闭</a-button>
      </template> -->
    </FoxitDocEditor>
  </div>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { Card as ACard, Button as AButton, Space as ASpace } from 'ant-design-vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import type {
    FoxitEditorConfig,
    SaveResult,
    TaohongConfig,
  } from '/@/components/FoxitDocEditor';

  const { createMessage } = useMessage();

  // 编辑器引用
  const editorRef = ref<InstanceType<typeof FoxitDocEditor>>();

  // 当前文件路径（保存后更新）
  let currentFilePath = '';

  // 套红配置
  const taohongConfig: TaohongConfig = {
    templatePath: 'WebAnnexFile/header-by-server.docx',
    position: 'beginning',
    templateBookmarkName: 'Content',
  };

  /**
   * 起草正文
   */
  const handleDraft = () => {
    const config: FoxitEditorConfig = {
      mode: 'draft',
      filePath: 'TemplateFile/doc/template_suwell.docx',
      createNewFile: true,
      name: '新建文档.docx',
      title: '起草正文',
      enableTrackChange: false,
    };

    editorRef.value?.open(config, () => {
      // 文档加载完成后，初始化书签
      initDefaultBookmarks();
    });
  };

  /**
   * 编辑文档
   */
  const handleEdit = () => {
    if (!currentFilePath) {
      createMessage.warning('请先起草或保存文档');
      return;
    }

    const config: FoxitEditorConfig = {
      mode: 'edit',
      filePath: currentFilePath,
      createNewFile: false,
      name: '编辑文档.docx',
      enableTrackChange: true, // 开启修订模式
    };

    editorRef.value?.open(config);
  };

  /**
   * 查看文档
   */
  const handleView = () => {
    if (!currentFilePath) {
      createMessage.warning('请先起草或保存文档');
      return;
    }

    const config: FoxitEditorConfig = {
      mode: 'view',
      filePath: currentFilePath,
      name: '查看文档.docx',
    };

    editorRef.value?.open(config);
  };

  /**
   * 前端套红
   */
  const handleTaohongByClient = () => {
    if (!currentFilePath) {
      createMessage.warning('请先起草或保存文档');
      return;
    }

    const config: FoxitEditorConfig = {
      mode: 'taohong',
      filePath: currentFilePath,
      createNewFile: true,
      name: '套红文档.docx',
      enableTrackChange: false,
      originalFilePath: currentFilePath, // 传入原始文件路径
    };

    editorRef.value?.open(config);
  };

  /**
   * 服务端套红
   */
  const handleTaohongByServer = () => {
    if (!currentFilePath) {
      createMessage.warning('请先起草或保存文档');
      return;
    }

    const config: FoxitEditorConfig = {
      mode: 'taohongByServer',
      filePath: currentFilePath,
      createNewFile: true,
      name: '套红文档（服务端）.docx',
      enableTrackChange: false,
      originalFilePath: currentFilePath, // 传入原始文件路径用于套红
    };

    editorRef.value?.open(config);
  };


  /**
   * 批量操作示例
   */
  const handleBatchOperations = async () => {
    // 1. 打开文档
    const config: FoxitEditorConfig = {
      mode: 'edit',
      filePath: 'TemplateFile/doc/template_suwell.docx',
      createNewFile: true,
      name: '批量操作示例.docx',
    };

    await editorRef.value?.open(config, async () => {
      // 2. 设置书签
      await editorRef.value?.setBookmarkValues({
        标题: '批量操作测试',
        内容: '这是批量操作的示例内容',
      });

      // 3. 显示成功消息
      createMessage.success('批量操作执行完成');
    });
  };

  /**
   * 初始化默认书签
   */
  const initDefaultBookmarks = async () => {
    await editorRef.value?.setBookmarkValues({
      标题: '测试标题',
      日期: new Date().toLocaleDateString(),
      作者: '测试用户',
    });
  };

  /**
   * 保存回调
   */
  const handleSave = (result: SaveResult) => {
    currentFilePath = result.filePath;
    createMessage.success('文档保存成功');
    console.log('保存结果：', result);
  };

  /**
   * 关闭回调
   */
  const handleClose = () => {
    console.log('编辑器已关闭');
  };

  /**
   * 就绪回调
   */
  const handleReady = (editor) => {
    console.log('编辑器已就绪', editor);
  };

  /**
   * 错误回调
   */
  const handleError = (error) => {
    console.error('编辑器错误：', error);
    createMessage.error('操作失败：' + error.message);
  };

  /**
   * 套红完成回调
   */
  const handleTaohongComplete = (type: 'client' | 'server', config: TaohongConfig) => {
    console.log('套红完成：', type, config);
    createMessage.success(`${type === 'client' ? '前端' : '服务端'}套红完成`);
  };
</script>

<style lang="less" scoped>
  .p-4 {
    padding: 16px;
  }

  .mb-4 {
    margin-bottom: 16px;
  }
</style>

