<template>
  <div class="photo-info-container" :class="$attrs.class">
    <!-- 照片展示区域 -->
    <div class="photo-area" :style="{ width: imageWidth + 'px', height: imageHeight + 'px' }">
      <img
        v-if="imageUrl"
        :src="imageUrl"
        class="photo-image"
        style="width: 100%; height: 100%"
        alt="照片"
      />
      <div v-else class="photo-placeholder" style="width: 100%; height: 100%">
        <PictureOutlined :style="{ fontSize: '48px', color: '#d9d9d9' }" />
      </div>
    </div>

    <!-- 信息展示区域 -->
    <div class="info-title-container" v-if="infoLabel">
      {{ infoLabel }}
    </div>
    <div class="info-area" v-if="infoFields && infoFields.length > 0">
      <div class="info-row" v-for="(field, index) in infoFields" :key="index">
        <span class="info-label">{{ field.label }}:</span>
        <span class="info-value">{{ getFieldValue(field.field) }}</span>
      </div>
    </div>

    <!-- 操作按钮区域 -->
    <div class="button-area" v-if="!detailed">
      <a-upload
        :show-upload-list="false"
        :accept="accept"
        :disabled="disabled"
        :before-upload="beforeUpload"
        :custom-request="customUpload"
        :data="getUploadData">
        <a-button :disabled="disabled">
          <UploadOutlined />
          {{ uploadButtonText }}
        </a-button>
      </a-upload>
      <a-button :disabled="disabled || !imageUrl" @click="handleDelete" danger>
        <DeleteOutlined />
        {{ deleteButtonText }}
      </a-button>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { Form, Upload as AUpload, Button as AButton } from 'ant-design-vue';
  import type { UploadProps } from 'ant-design-vue';
  import { PictureOutlined, UploadOutlined, DeleteOutlined } from '@ant-design/icons-vue';
  import { computed, ref, watch } from 'vue';
  import { photoInfoProps } from './props';
  import { useGlobSetting } from '/@/hooks/setting';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { upload as uploadApi, getUploadInfo } from '/@/api/common';

  defineOptions({ name: 'ZhptPhotoInfo', inheritAttrs: false });
  const props = defineProps(photoInfoProps);
  const emit = defineEmits(['update:value', 'change']);
  const { createMessage } = useMessage();
  const globSetting = useGlobSetting();
  const apiUrl = ref(globSetting.apiUrl);
  const formItemContext = Form.useInjectFormItemContext();

  console.log('[PhotoInfo setup] props.value:', props.value, 'detailed:', props.detailed);

  type UploadRequestOptionType = Parameters<NonNullable<UploadProps['customRequest']>>[0];

  const imageUrl = ref<string>('');
  const loading = ref<boolean>(false);
  const lastUploadPreview = ref<string>('');
  const lastUploadValue = ref<string>('');

  const getUploadData = computed(() => ({
    pathType: 'defaultPath',
    sortRule: '',
    timeFormat: 'YYYY',
    folder: '',
  }));

  const units = {
    KB: 1024,
    MB: 1024 * 1024,
    GB: 1024 * 1024 * 1024,
  };

  watch(
    () => props.value,
    async val => {
      console.log('[PhotoInfo] watch triggered, value:', val);
      if (val) {
        const valStr = String(val);
        // 如果是刚上传的，直接使用缓存的预览地址
        if (lastUploadValue.value && valStr === lastUploadValue.value && lastUploadPreview.value) {
          console.log('[PhotoInfo] 使用缓存预览地址');
          imageUrl.value = lastUploadPreview.value;
          return;
        }
        // 如果是完整URL，直接使用
        if (valStr.startsWith('http')) {
          console.log('[PhotoInfo] 检测到完整URL');
          imageUrl.value = valStr;
          return;
        }
        // 如果是文件ID，先尝试获取文件信息
        console.log('[PhotoInfo] 尝试获取文件信息, fileId:', valStr);
        try {
          const res: any = await getUploadInfo(valStr);
          console.log('[PhotoInfo] getUploadInfo 响应:', res);
          if (res?.code === 200 && res.data) {
            setPreviewPath(res.data);
            return;
          } else {
            console.warn('[PhotoInfo] 获取文件信息接口返回异常:', res);
          }
        } catch (error) {
          console.warn('[PhotoInfo] 获取文件信息失败，使用默认路径:', error);
        }
        // 降级：拼接默认URL
        console.log('[PhotoInfo] 使用降级路径');
        imageUrl.value = apiUrl.value + '/api/common/upload/' + valStr;
      } else {
        console.log('[PhotoInfo] 清空图片');
        imageUrl.value = '';
        lastUploadValue.value = '';
        lastUploadPreview.value = '';
      }
    },
    { immediate: true },
  );

  // 获取字段值
  function getFieldValue(field: string) {
    if (!field || !props.formData) return '';
    return props.formData[field] || '';
  }

  // 上传前验证
  function beforeUpload(file) {
    const isAccept = new RegExp('image/*').test(file.type);
    if (!isAccept) {
      createMessage.error('请上传图片');
      return AUpload.LIST_IGNORE;
    }
    if (!props.fileSize) return true;
    const unitNum = units[props.sizeUnit];
    const isRightSize = file.size / unitNum < props.fileSize;
    if (!isRightSize) {
      createMessage.error(`图片大小超过${props.fileSize}${props.sizeUnit}`);
      return AUpload.LIST_IGNORE;
    }
    return true;
  }

  function updateValueById(fileId: string) {
    if (!fileId) return;
    lastUploadValue.value = fileId;
    emit('update:value', fileId);
    emit('change', fileId);
    formItemContext.onFieldChange();
    createMessage.success('上传成功');
  }

  function setPreviewPath(data: Recordable) {
    const { filePath, path, fileName, url } = data || {};
    if (url) {
      imageUrl.value = url.startsWith('http') ? url : `${apiUrl.value}${url}`;
      lastUploadPreview.value = imageUrl.value;
      return;
    }
    // 支持 filePath 或 path 字段
    const pathValue = filePath || path;
    if (!pathValue || !fileName) return;
    const normalizedPath = pathValue.startsWith('/') ? pathValue.slice(1) : pathValue;
    imageUrl.value = `/fileupload/${normalizedPath}${fileName}`;
    lastUploadPreview.value = imageUrl.value;
    console.log('[PhotoInfo] 设置预览路径:', imageUrl.value);
  }

  async function customUpload(options: UploadRequestOptionType) {
    const { file, onError, onSuccess } = options;
    loading.value = true;
    try {
      const res: any = await uploadApi(file as File);
      loading.value = false;
      if (res?.code === 200 && res.data) {
        const fileId = res.data.fileId || res.data.name || res.data.id;
        setPreviewPath(res.data);
        updateValueById(fileId);
        onSuccess && onSuccess(res.data, file as any);
      } else {
        const message = res?.msg || '上传失败';
        createMessage.error(message);
        onError && onError(new Error(message));
      }
    } catch (error: any) {
      loading.value = false;
      const errMsg = error?.message || '上传失败';
      createMessage.error(errMsg);
      onError && onError(error);
    }
  }

  // 删除图片
  function handleDelete() {
    emit('update:value', '');
    emit('change', '');
    formItemContext.onFieldChange();
    createMessage.success('删除成功');
  }
</script>

<style lang="less" scoped>
  .photo-info-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 24px 16px;
    border: 1px solid #e8e8e8;
    border-radius: 8px;
    background: #fff;
    transition: all 0.3s;
    width: 100%;

    &:hover {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      border-color: #d9d9d9;
    }

    .photo-area {
      margin-bottom: 16px;
      border-radius: 4px;
      overflow: hidden;
      background: #fafafa;
      transition: all 0.3s;
      position: relative;
      max-width: 100%;

      .photo-image {
        display: block;
        object-fit: cover;
        transition: transform 0.3s;
        
        &:hover {
          transform: scale(1.05);
        }
      }

      .photo-placeholder {
        display: flex;
        align-items: center;
        justify-content: center;
        background: #fafafa;
        border: 1px dashed #d9d9d9;
        width: 100%;
        height: 100%;
        border-radius: 4px;
        transition: all 0.3s;

        &:hover {
          border-color: @primary-color;
          background: #f0f7ff;
          
          :deep(.anticon) {
            color: @primary-color !important;
          }
        }
      }
    }

    .info-title-container {
      width: 100%;
      font-size: 16px;
      font-weight: 600;
      color: #333;
      margin-bottom: 16px;
      text-align: center;
      padding-bottom: 12px;
      border-bottom: 1px solid #f0f0f0;
    }

    .info-area {
      width: 100%;
      margin-bottom: 16px;
      padding: 12px;
      background: #f9f9f9;
      border-radius: 4px;
      border: 1px solid #f0f0f0;

      .info-row {
        display: flex;
        padding: 6px 0;
        font-size: 14px;
        line-height: 1.5;

        .info-label {
          color: #666;
          margin-right: 8px;
          white-space: nowrap;
          font-weight: 500;
        }

        .info-value {
          color: #333;
          flex: 1;
          word-break: break-all;
        }
      }
    }

    .button-area {
      display: flex;
      gap: 12px;
      width: 100%;
      justify-content: center;
      flex-wrap: wrap;

      :deep(.ant-upload) {
        display: inline-block;
      }
      
      .ant-btn {
        min-width: 80px;
        border-radius: 4px;
        
        &.ant-btn-dangerous {
          &:hover {
            background: #fff1f0;
            border-color: #ffa39e;
          }
        }
      }
    }
  }
</style>
