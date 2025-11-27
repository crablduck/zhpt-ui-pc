<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="选择登记方式"
    :width="800"
    :footer="null"
  >
    <div class="registration-method-container">
      <div class="method-cards">
        <!-- 智能登记 -->
        <div class="method-card intelligent" @click="handleSelect('intelligent')">
          <div class="card-icon">
            <Icon icon="ant-design:robot-outlined" :size="48" />
          </div>
          <div class="card-title">智能登记</div>
          <div class="card-description">
            通过上传文件智能识别收文信息，快速收文登记（仅支持上传word/pdf/ofd文件）
          </div>
        </div>

        <!-- 手工登记 -->
        <div class="method-card manual" @click="handleSelect('manual')">
          <div class="card-icon">
            <Icon icon="ant-design:edit-outlined" :size="48" />
          </div>
          <div class="card-title">手工登记</div>
          <div class="card-description">
            手工填写收文信息
          </div>
        </div>

        <!-- 扫描登记 -->
        <div class="method-card scan" @click="handleSelect('scan')">
          <div class="card-icon">
            <Icon icon="ant-design:scan-outlined" :size="48" />
          </div>
          <div class="card-title">扫描登记</div>
          <div class="card-description">
            需连接拍仪，将公文扫描成pdf文件，快速收文登记
          </div>
        </div>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';

  defineOptions({ name: 'RegistrationMethodModal' });

  const emit = defineEmits(['register', 'select']);

  const [registerModal, { closeModal }] = useModalInner(() => {
    // Modal打开时的初始化逻辑
  });

  function handleSelect(method: string) {
    emit('select', method);
    closeModal();
  }
</script>

<style lang="less" scoped>
  .registration-method-container {
    padding: 24px;
    min-height: 260px;

    .method-cards {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;

      .method-card {
        position: relative;
        padding: 32px 20px;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.3s ease;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 220px;

        &:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
        }

        &.intelligent {
          background: linear-gradient(135deg, #e6f4ff 0%, #bae0ff 100%);
          border: 2px solid #91caff;

          &:hover {
            background: linear-gradient(135deg, #bae0ff 0%, #91caff 100%);
            border-color: #69b1ff;
          }

          .card-icon {
            color: #1677ff;
          }
        }

        &.manual {
          background: linear-gradient(135deg, #e6fffb 0%, #b5f5ec 100%);
          border: 2px solid #87e8de;

          &:hover {
            background: linear-gradient(135deg, #b5f5ec 0%, #87e8de 100%);
            border-color: #5cdbd3;
          }

          .card-icon {
            color: #13c2c2;
          }
        }

        &.scan {
          background: linear-gradient(135deg, #fff7e6 0%, #ffe7ba 100%);
          border: 2px solid #ffd591;

          &:hover {
            background: linear-gradient(135deg, #ffe7ba 0%, #ffd591 100%);
            border-color: #ffc069;
          }

          .card-icon {
            color: #fa8c16;
          }
        }

        .card-icon {
          margin-bottom: 16px;
          font-size: 48px;
          line-height: 1;
        }

        .card-title {
          font-size: 18px;
          font-weight: 600;
          margin-bottom: 12px;
          color: #262626;
        }

        .card-description {
          font-size: 13px;
          color: #595959;
          line-height: 1.6;
          text-align: center;
        }
      }
    }
  }

  // 响应式设计
  @media (max-width: 768px) {
    .registration-method-container {
      .method-cards {
        grid-template-columns: 1fr;
      }
    }
  }
</style>

