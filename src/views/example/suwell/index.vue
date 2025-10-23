<template>
  <div>
    <Button type="primary" size="large" block @click="handleDraft"> 起草正文</Button>

    <Button type="primary" size="large" block @click="handleEdit"> 编辑</Button>

    <Button type="primary" size="large" block @click="handleTaohong"> 套红</Button>

    <Button type="primary" size="large" block @click="handleView"> 查看</Button>

    <Preview ref="docPreviewRef" @saveToParent="handleSave" @taohongToParent="handleSwitchTemplate" />
  </div>
</template>

<script lang="ts" setup>
  import { reactive, toRefs, watch, onMounted, ref, nextTick } from 'vue';
  import { Button } from 'ant-design-vue';
  import Preview from './Preview.vue';
  import { getTemplate } from '/@/api/example/suwell';

  // const docs = reactive([
  //   { id: 1, name: '1.docx', url: '/TemplateFile/doc/template_suwell.docx'},
  // ]);

  interface BookmarkItem {
    name: string;
    text: string;
  }

  let filePath = '';

  const docPreviewRef = ref<any>(null);

  function handleDraft() {
    const data = {
      filePath: 'TemplateFile/doc/template_suwell.docx',
      bizType: '',
      optType: 'editByTemplate',
    };
    docPreviewRef.value?.init(data, function (data) {
      initBookmarkValue(false);
    });
  }

  function handleEdit() {
    const data = {
      filePath: filePath,
      bizType: '',
      optType: 'edit',
    };
    docPreviewRef.value?.init(data, function (data) {
      const editor = docPreviewRef.value.getEditor();
      editor.docApi.track.setTrackMode(true);
    });
  }

  function handleTaohong() {
    const data = {
      filePath: filePath,
      bizType: '',
      optType: 'taohong',
    };
    docPreviewRef.value?.init(data, function (data) {
      const editor = docPreviewRef.value.getEditor();
      editor.docApi.track.setTrackMode(false);
    });
  }

  function handleView() {
    const data = {
      filePath: filePath,
      bizType: '',
      optType: 'view',
    };
    docPreviewRef.value?.init(data, function (data) {
      console.log('文档预览成功');
    });
  }

  function handleSave(fileNewPath) {
    filePath = fileNewPath;
    console.log('获取到保存后的文件路径：', filePath);
  }

  function handleSwitchTemplate() {
    // 调用接口获取红头模板下载地址
    getTemplate()
      .then(res => {
        // 切换模板
        docPreviewRef.value.getEditor().docApi.textToTemplate({templateUrl: res.data, bookmark:'正文', templateExt:'doc'}, function (success) {
          if (success) {
            console.log('套红成功');
            docPreviewRef.value.getEditor().doDocumentMonitor(function () {
              console.log('套红后续动作处理')
            });
          }
        });
      })
      .catch(e => {
        console.log(e);
      });
  }

  function initBookmarkValue(isGenerateRedHead) {
    const bookmarkArrays: BookmarkItem[] = [];
    bookmarkArrays.push({ name: '标题', text: '测试标题' });
    if (isGenerateRedHead) {
      bookmarkArrays.push({ name: '校对人', text: '测试校队人' });
    }
    docPreviewRef.value.getEditor().replaceBookmark(bookmarkArrays);
  }

  onMounted(() => {});
</script>

<style lang="less" scoped></style>
