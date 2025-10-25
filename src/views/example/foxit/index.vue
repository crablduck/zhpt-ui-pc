<template>
  <div>
    <Button type="primary" size="large" block @click="handleDraft"> 起草正文</Button>

    <Button type="primary" size="large" block @click="handleEdit"> 编辑</Button>

    <Button type="primary" size="large" block @click="handleTaohong"> 套红(前端套红)</Button>

    <Button type="primary" size="large" block @click="handleTaohongByServer"> 套红（后端套红） </Button>

    <Button type="primary" size="large" block @click="handleView"> 查看</Button>

    <Preview ref="docPreviewRef" @saveToParent="handleSave" @taohongToParent="handleSwitchTemplate" @taohongByServerToParent="handleSwitchTemplateByServer" />
  </div>
</template>

<script lang="ts" setup>
  import { reactive, toRefs, watch, onMounted, ref, nextTick } from 'vue';
  import { Button } from 'ant-design-vue';
  import Preview from './Preview.vue';
  import {doTaohong, getTemplateDownloadInfo} from '/@/api/example/foxit';

  // const docs = reactive([
  //   { id: 1, name: '1.docx', url: '/TemplateFile/doc/template_suwell.docx'},
  // ]);

  interface BookmarkActionContent {
    name: string;
    content: string;
  }

  interface BookmarkAction {
    type: string;
    data: Array<BookmarkActionContent>;
  }

  let filePath = '';

  const docPreviewRef = ref<any>(null);

  function handleDraft() {
    const data = {
      filePath: 'TemplateFile/doc/template_suwell.docx',
      createNewFile: true,
      optType: 'edit',
      bizType: '',
    };
    docPreviewRef.value?.init(data, function (data) {
      initBookmarkValue(false);
    });
  }

  function handleEdit() {
    const data = {
      filePath: filePath,
      bizType: '',
      createNewFile: false,
      optType: 'edit',
    };
    docPreviewRef.value?.init(data, function (data) {
      //开启修订模式，status 当为 true 时表示开启修订。 为 false 时关闭修订。
      docPreviewRef.value.getEditor().fxapi.CallFrameAPI('trackChange', { status: true });
    });
  }

  function handleTaohong() {
    const data = {
      filePath: filePath,
      bizType: '',
      createNewFile: true,
      optType: 'taohong',
    };
    docPreviewRef.value?.init(data, function (data) {
      //开启修订模式，status 当为 true 时表示开启修订。 为 false 时关闭修订。
      docPreviewRef.value.getEditor().fxapi.CallFrameAPI('trackChange', { status: false });
    });
  }

  function handleTaohongByServer() {
    const data = {
      filePath: filePath,
      bizType: '',
      createNewFile: true,
      optType: 'taohongByServer',
    };
    docPreviewRef.value?.init(data, function (data) {
      //开启修订模式，status 当为 true 时表示开启修订。 为 false 时关闭修订。
      docPreviewRef.value.getEditor().fxapi.CallFrameAPI('trackChange', { status: false });
    });
  }

  function handleView() {
    const data = {
      filePath: filePath,
      bizType: '',
      optType: 'view',
    };
    docPreviewRef.value?.init(data, function (data) {
      //预览模式，mode： 指明预览需要进入的模式,all 表明为所有修订标记， final 表明无标记编辑， original 表明修订前状态（只读）。
      docPreviewRef.value.getEditor().fxapi.CallFrameAPI('viewMode', { mode: 'all' });
      console.log('文档预览成功');
    });
  }

  function handleSave(fileNewPath) {
    filePath = fileNewPath;
    console.log('获取到保存后的文件路径：', filePath);
  }

  function handleSwitchTemplate() {
    // 调用接口获取红头模板下载地址
    getTemplateDownloadInfo({ templatePath: 'WebAnnexFile/header.docx' })
      .then(res => {
        if (res.data) {
          docPreviewRef.value.getEditor().fxapi.CallFrameAPI('insertDoc', {
            sourceUrl: res.data.sourceUrl,
            title: res.data.title,
            position: 'beginning',
            name: '',
          });
        }
      })
      .catch(e => {
        console.log(e);
      });
  }

  function handleSwitchTemplateByServer() {
    console.log('开始套红:', docPreviewRef.value.getFilePath())
    doTaohong({
      currentDocId: docPreviewRef.value.getDocId(),
      templatePath: 'WebAnnexFile/header-by-server.docx',
      zwDocPath: docPreviewRef.value.getFilePath(),
      templateBookmarkName: 'Content'
    }).then(res => {
      console.log('套红成功：', res);
    }).catch(e => {
      console.log(e);
    });
  }

  function initBookmarkValue(isGenerateRedHead) {
    const bookmarkAction: BookmarkAction = {
      type: 'bookmark',
      data: [],
    };
    bookmarkAction.data.push({ name: '标题', content: '测试标题' });
    if (isGenerateRedHead) {
      bookmarkAction.data.push({ name: '校对人', content: '测试校队人' });
    }

    docPreviewRef.value.getEditor().fxapi.CallFrameAPI('replaceContent', { actions: [bookmarkAction] }, function (data) {
      console.log('书签替换成功：', data);
    });
  }

  onMounted(() => {});
</script>

<style lang="less" scoped></style>
