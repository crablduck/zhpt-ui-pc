<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="公文传阅反馈"
    :width="900"
    :height="600"
    :showOkBtn="false"
    :showCancelBtn="false"
  >
    <div class="feedback-container">
      <!-- 反馈信息行 -->
      <div class="feedback-header">
        <div class="header-row">
          <div class="header-item">
            <span class="label">反馈时间：</span>
            <span class="value">{{ getCurrentTime() }}</span>
          </div>
          <div class="header-item">
            <span class="label">反馈科室：</span>
            <span class="value">{{ getCurrentDept() }}</span>
          </div>
          <div class="header-item">
            <span class="label">反馈人：</span>
            <span class="value">{{ getCurrentUser() }}</span>
          </div>
        </div>
      </div>

      <!-- 公文信息行 -->
      <div class="document-info">
        <div class="doc-row">
          <div class="doc-item">
            <span class="label">公文标题</span>
            <span class="value">{{ record?.title || '测试发文' }}</span>
          </div>
          <div class="doc-item">
            <span class="label">文号：</span>
            <span class="value">{{ record?.docNo || '厦康医党（2025）2号' }}</span>
          </div>
        </div>
      </div>

      <!-- 表单区域 -->
      <div class="form-section">
        <div class="form-row">
          <span class="form-label required">是否完成：</span>
          <a-select 
            v-model:value="feedbackForm.isCompleted" 
            placeholder="请选择"
            style="width: 200px"
            class="form-select"
          >
            <a-select-option value="已完成">已完成</a-select-option>
            <a-select-option value="进行中">进行中</a-select-option>
            <a-select-option value="未开始">未开始</a-select-option>
            <a-select-option value="无法完成">无法完成</a-select-option>
          </a-select>
        </div>

        <div class="form-row">
          <span class="form-label required">完成情况：</span>
          <a-textarea 
            v-model:value="feedbackForm.completionDetails" 
            :rows="8" 
            placeholder="请详细描述完成情况"
            :maxlength="1000"
            show-count
            class="form-textarea"
          />
        </div>

        <div class="form-row">
          <span class="form-label">附件：</span>
          <div class="attachment-area">
            <Upload
              v-model:file-list="fileList"
              :before-upload="beforeUpload"
              :remove="handleRemove"
              multiple
              class="upload-component"
            >
              <a-button type="primary" ghost class="upload-btn">
                <template #icon>
                  <Icon icon="ant-design:paper-clip-outlined" />
                </template>
                附件上传
              </a-button>
            </Upload>
            <span class="format-tip">
              <Icon icon="ant-design:folder-outlined" />
              格式要求：支持所有类型文件
            </span>
          </div>
        </div>
      </div>

      <!-- 底部按钮 -->
      <div class="footer-buttons">
        <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
        <a-button type="primary" @click="handleOk" class="submit-btn">提交</a-button>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { Upload } from 'ant-design-vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { Icon } from '/@/components/Icon';
  import { submitFeedbackApi } from '/@/api/pub/document/circulation';
  import type { UploadProps } from 'ant-design-vue';

  defineOptions({ name: 'FeedbackForm' });

  const emit = defineEmits(['refresh']);

  const { createMessage } = useMessage();

  const [registerModal, { closeModal }] = useModalInner((data) => {
    console.log('反馈表单接收数据:', data);
    if (data?.record) {
      record.value = data.record;
    }
    // 重置表单
    feedbackForm.value = {
      isCompleted: '',
      completionDetails: ''
    };
    fileList.value = [];
  });

  const record = ref<any>(null);
  const feedbackForm = ref({
    isCompleted: '',
    completionDetails: ''
  });
  const fileList = ref<any[]>([]);

  // 获取当前时间
  function getCurrentTime() {
    return new Date().toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).replace(/\//g, '年').replace(/年(\d+)年/, '年$1月') + '日';
  }

  // 获取当前科室（模拟数据）
  function getCurrentDept() {
    return '信息部';
  }

  // 获取当前用户（模拟数据）
  function getCurrentUser() {
    return '系统管理员';
  }

  // 文件上传前的处理
  const beforeUpload: UploadProps['beforeUpload'] = (file) => {
    const isLt10M = file.size! / 1024 / 1024 < 10;
    if (!isLt10M) {
      createMessage.error('文件大小不能超过10MB!');
      return false;
    }
    
    // 添加到文件列表
    fileList.value.push({
      uid: file.uid,
      name: file.name,
      status: 'done',
      originFileObj: file
    });
    
    return false; // 阻止自动上传
  };

  // 移除文件
  const handleRemove = (file: any) => {
    const index = fileList.value.findIndex(item => item.uid === file.uid);
    if (index > -1) {
      fileList.value.splice(index, 1);
    }
  };

  async function handleOk() {
    // 表单验证
    if (!feedbackForm.value.isCompleted) {
      createMessage.warning('请选择是否完成');
      return;
    }
    if (!feedbackForm.value.completionDetails.trim()) {
      createMessage.warning('请填写完成情况');
      return;
    }
    
    try {
      const feedbackContent = `完成状态：${feedbackForm.value.isCompleted}\n完成情况：${feedbackForm.value.completionDetails}`;
      
      // 如果有附件，可以在这里处理附件上传逻辑
      if (fileList.value.length > 0) {
        console.log('附件列表:', fileList.value);
        // TODO: 实现附件上传逻辑
      }
      
      await submitFeedbackApi(record.value?.id || 'default', feedbackContent);
      createMessage.success('反馈提交成功');
      closeModal();
      // 触发父组件刷新数据
      emit('refresh');
    } catch (error) {
      console.error('反馈提交失败:', error);
      createMessage.error('反馈提交失败');
    }
  }

  function handleCancel() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  .feedback-container {
    padding: 24px;
    font-size: 14px;
    line-height: 1.6;
    height: 100%;
    display: flex;
    flex-direction: column;

    .feedback-header {
      margin-bottom: 24px;
      
      .header-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-bottom: 16px;
        border-bottom: 1px solid #e8e8e8;

        .header-item {
          display: flex;
          align-items: center;

          .label {
            color: #333;
            margin-right: 8px;
            font-weight: 500;
          }

          .value {
            color: #333;
            font-weight: 400;
          }
        }
      }
    }

    .document-info {
      margin-bottom: 30px;
      
      .doc-row {
        display: flex;
        justify-content: space-between;
        align-items: center;

        .doc-item {
          display: flex;
          align-items: center;

          .label {
            color: #333;
            margin-right: 8px;
            font-weight: 500;
          }

          .value {
            color: #333;
            font-weight: 400;
          }
        }
      }
    }

    .form-section {
      flex: 1;
      
      .form-row {
        display: flex;
        align-items: flex-start;
        margin-bottom: 24px;

        .form-label {
          width: 100px;
          color: #333;
          font-weight: 500;
          margin-right: 16px;
          margin-top: 8px;
          flex-shrink: 0;

          &.required::after {
            content: '*';
            color: #ff4d4f;
            margin-left: 4px;
          }
        }

        .form-select {
          flex: 1;
          max-width: 200px;
        }

        .form-textarea {
          flex: 1;
          resize: vertical;
        }

        .attachment-area {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 16px;

          .upload-component {
            display: inline-block;
          }

          .upload-btn {
            border: 1px dashed #d9d9d9;
            background: #fafafa;
            color: #1890ff;
            
            &:hover {
              border-color: #1890ff;
              background: #f0f8ff;
            }
          }

          .format-tip {
            display: flex;
            align-items: center;
            color: #999;
            font-size: 12px;
            gap: 4px;
          }
        }
      }
    }

    .footer-buttons {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      margin-top: 24px;
      padding-top: 20px;
      border-top: 1px solid #e8e8e8;

      .cancel-btn {
        min-width: 80px;
      }

      .submit-btn {
        min-width: 80px;
      }
    }
  }

  // 调整弹窗内部样式
  :deep(.ant-modal-body) {
    padding: 0 !important;
  }

  :deep(.ant-select) {
    .ant-select-selector {
      border-radius: 4px;
    }
  }

  :deep(.ant-input) {
    border-radius: 4px;
  }

  :deep(.ant-btn) {
    border-radius: 4px;
  }

  :deep(.ant-upload-list) {
    margin-top: 8px;
  }
</style>
