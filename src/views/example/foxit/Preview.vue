<template>
  <a-modal
    v-model:visible="visible"
    :footer="null"
    :closable="false"
    :keyboard="false"
    :maskClosable="false"
    class="common-container-modal zhpt-full-modal full-modal file-preview-modal"
    wrap-class-name="fullscreen-modal">
    <template #closeIcon>
      <ModalClose :canFullscreen="false" @cancel="handleCancel" />
    </template>
    <template #title>
      <div class="zhpt-full-modal-header">
        <div class="header-title">
          <p class="header-txt">{{ title }}</p>
        </div>
        <a-space class="options" :size="10">
          <a-button v-if="state.optType != 'view'" @click="handleSave">保存</a-button>
          <a-button v-if="state.optType === 'taohong'" @click="handleTaohong">套红（前端）</a-button>
          <a-button v-if="state.optType === 'taohongByServer'" @click="handleTaohongByServer"> 套红（服务端） </a-button>
          <a-button @click="handleShowAllComments">查看痕迹</a-button>
          <a-button @click="handleHideAllComments">隐藏痕迹</a-button>

          <a-button @click="handleDownload">下载</a-button>

          <a-button @click="handleCancel">{{ t('common.cancelText') }}</a-button>
        </a-space>
      </div>
    </template>
    <div class="basic-content bg-white" v-loading="loading">
      <iframe width="100%" height="100%" :src="url" frameborder="0" :id="iframeId"></iframe>
    </div>
  </a-modal>
</template>
<script lang="ts" setup>
  import { nextTick, reactive, ref, toRefs } from 'vue';
  import { Modal as AModal } from 'ant-design-vue';
  import ModalClose from '/@/components/Modal/src/components/ModalClose.vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useGlobSetting } from '/@/hooks/setting';
  import { downloadFileWithWatermark, edit, preview } from '/@/api/example/foxit';
  import { FoxitOffice } from '/@/utils/example/foxit/FoxitOffice.js';
  import { defHttp } from '/@/utils/http/axios';
  import {downloadByUrl} from "/@/utils/file/download";

  interface State {
    visible: boolean;
    loading: boolean;
    title: string;
    url: string;
    optType: string;
  }

  const { createMessage } = useMessage();
  const { t } = useI18n();
  const globSetting = useGlobSetting();
  const state = reactive<State>({
    visible: false,
    loading: false,
    title: '',
    url: '',
    optType: 'view',
  });
  const { visible, loading, title, url } = toRefs(state);

  let foxitOffice: FoxitOffice;

  let iframeId = ref('');

  let docId = '';
  let filePath = '';

  const emit = defineEmits(['saveToParent', 'taohongToParent', 'taohongByServerToParent']);

  defineExpose({ init, getEditor, getDocId, getFilePath });

  function getEditor() {
    return foxitOffice;
  }

  function getDocId() {
    return docId;
  }

  function getFilePath() {
    return filePath;
  }

  function init(data, callback) {
    state.title = '文档预览 - ' + data.name;
    state.url = '';
    state.visible = true;
    state.loading = true;
    state.optType = data.optType;
    if (data.optType === 'view') {
      handlePreview(data, callback);
    } else if (data.optType === 'edit' || data.optType === 'taohong' || data.optType === 'taohongByServer') {
      handleEdit(data, callback);
    }
  }

  function handleEdit(data, callback) {
    edit({
      filePath: data.filePath,
      bizType: data.bizType,
      createNewFile: data.createNewFile,
    })
      .then(res => {
        handleCall(res, callback);
      })
      .catch(e => {
        state.loading = false;
        console.log(e);
      });
  }

  function handlePreview(data, callback) {
    preview({
      filePath: data.filePath,
      bizType: data.bizType,
    })
      .then(res => {
        handleCall(res, callback);
      })
      .catch(e => {
        state.loading = false;
        console.log(e);
      });
  }

  function handleCall(res, callback) {
    state.loading = false;
    if (res.data) {
      docId = res.data.docId;
      filePath = res.data.filePath;
      iframeId.value = docId;
      state.url = res.data.editorUrl;
      nextTick(() => {
        foxitOffice = new FoxitOffice();
        foxitOffice.preview(res.data, function () {
          if (callback) {
            callback(res.data);
          }
        });
      });
    } else {
      createMessage.warning('文件不存在');
    }
  }

  function handleTaohong() {
    emit('taohongToParent');
  }

  function handleTaohongByServer() {
    emit('taohongByServerToParent');
  }

  function handleSave() {
    var _this = this;
    foxitOffice.fxapi.CallFrameAPI('ensureSave', function (res) {
      if (res && res.content.status) {
        foxitOffice.fxapi.CallFrameAPI('saveVersion', function (data) {
          console.info('saveVersion=' + JSON.stringify(data));
          /* data返回的JSON字符串如下
        {"content":{"body":{"status":true,"info":  {"status":true}}},"command":"callback","key":"calbackId_3","docId":"1683420245503"}
        */
          //上面返回的参数中info为OA返回的参数
          if (data.content.body.info.status) {
            filePath = data.content.body.info.downUrl;
            console.log('保存成功', filePath);
            emit('saveToParent', data.content.body.info.downUrl);
          } else {
            console.log('保存失败');
            createMessage.warning('保存失败');
          }
        });
      }
    });
  }

  function handleShowAllComments() {
    foxitOffice.showAllComments();
  }

  function handleHideAllComments() {
    foxitOffice.hideAllComments();
  }

  async function handleDownload() {
    downloadFileWithWatermark({
      currentDocId: docId,
    })
      .then(res => {
        debugger
        downloadByUrl({url: 'http://172.16.2.190' + res.data});
      })
      .catch(e => {
        console.log(e);
      });
    // try {
    //
    //   // 调用下载接口
    //   const response = await defHttp.post(
    //     {
    //       url: `/api/foxit/office/downloadFileWithWatermark`,
    //       responseType: 'blob',
    //       data: {
    //         currentDocId: docId,
    //         filePath: filePath,
    //       }
    //     },
    //     {
    //       isTransformResponse: false, // 不转换响应数据，直接返回blob
    //     },
    //   );
    //
    //   // 创建下载链接
    //   const blob = new Blob([response], { type: 'application/octet-stream' });
    //   const url = window.URL.createObjectURL(blob);
    //   const link = document.createElement('a');
    //   link.href = url;
    //   // 设置下载文件名
    //   const fileName = filePath.substring(filePath.lastIndexOf('/') + 1);
    //   link.download = fileName;
    //   // 触发下载
    //   document.body.appendChild(link);
    //   link.click();
    //   // 清理
    //   document.body.removeChild(link);
    //   window.URL.revokeObjectURL(url);
    // } catch (error) {
    //   console.error(`下载文件失败:`, error);
    //   throw error;
    // }
  }

  function handleCancel() {
    state.visible = false;
  }
</script>
<style lang="less">
  .file-preview-modal {
    .ant-modal-body {
      padding: 10px !important;
    }

    .header-txt {
      max-width: 80vw !important;
    }
  }
</style>
