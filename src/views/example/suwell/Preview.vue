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
          <a-button v-if="state.optType === 'taohong'" @click="handleTaohong">套红</a-button>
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
  import { downloadByFileUnid, draft, edit, preview } from '/@/api/example/suwell';
  import { SuwellOffice } from '/@/utils/example/suwell/SuwellOffice.js';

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

  let suwellWebOffice: SuwellOffice;

  let iframeId = ref('');

  let token = '';
  let docId = '';
  let fileUnid = '';
  let businessParams = {};
  let filePath = '';

  const emit = defineEmits(['saveToParent', 'taohongToParent']);

  defineExpose({ init, getEditor });

  function getEditor() {
    return suwellWebOffice;
  }

  function init(data, callback) {
    state.title = '文档预览 - ' + data.name;
    state.url = '';
    state.visible = true;
    state.loading = true;
    state.optType = data.optType;
    if (data.optType === 'view') {
      handlePreview(data, callback);
    } else if (data.optType === 'edit' || data.optType === 'taohong') {
      handleEdit(data, callback);
    } else if (data.optType === 'editByTemplate') {
      handleEditByTemplate(data, callback);
    }
  }

  function handleEditByTemplate(data, callback) {
    draft({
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

  function handleEdit(data, callback) {
    edit({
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
      ({ fileUnid, filePath, docId, token, businessParams } = res.data);
      iframeId.value = 'suwell-' + docId;
      state.url = filePath + '&token=' + token;
      nextTick(() => {
        suwellWebOffice = new SuwellOffice();
        suwellWebOffice.preview(res.data, function () {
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

  function handleSave() {
    suwellWebOffice.save(
      { isRemindResult: '0' },
      function (result) {
        state.loading = true;
        downloadByFileUnid({
          fileUnid: result.fileUnid,
          token: token,
          businessParams: businessParams,
        })
          .then(res => {
            console.log('下载成功:', res);
            if (res.data) {
              emit('saveToParent', res.data);
            }
          })
          .catch(e => {
            state.loading = false;
            console.log(e);
          });

        createMessage.success('保存成功');
        state.visible = false;
      },
      function (result) {
        createMessage.warning('保存失败');
      },
    );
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
