<template>
  <div class="knowledge-layout">
    <div class="knowledge-sidebar">
      <KnowledgeOrgTree title="组织机构" @select="handleOrgSelect" />
    </div>
    <div class="knowledge-content">
      <div class="knowledge-toolbar">
        <Icon icon="ant-design:plus-square-outlined" class="kb-icon" />
        <Icon icon="ant-design:upload-outlined" class="kb-icon" />
        <Icon icon="ant-design:download-outlined" class="kb-icon" />
        <Icon icon="ant-design:delete-outlined" class="kb-icon" />
        <a-input class="kb-search" placeholder="请输入文件夹名称或文件名称" allow-clear />
      </div>
      <div class="knowledge-body">
        <div class="kb-grid">
          <div class="kb-item" v-for="i in 16" :key="i">
            <Icon :icon="i <= 2 ? 'ant-design:folder-filled' : 'ant-design:file-text-filled'" class="kb-item-icon" />
            <div class="kb-item-title">{{ i <= 2 ? '示例文件夹' : '示例文件' }}{{ i }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { Icon } from '/@/components/Icon';
  import KnowledgeOrgTree from '/@/components/Zhpt/Organize/src/KnowledgeOrgTree.vue';

  function handleOrgSelect() {}

  defineOptions({ name: 'system-knowledge' });
</script>

<style lang="less" scoped>
  .knowledge-layout {
    display: flex;
    height: 100%;
    background: #f5f7fb;

    .knowledge-sidebar {
      width: 260px;
      padding: 12px;
    }

    .knowledge-content {
      flex: 1;
      padding: 12px 12px 0 0;
      display: flex;
      flex-direction: column;

      .knowledge-toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        background: #fff;
        padding: 12px 16px;
        border-radius: 6px;
        box-shadow: 0 1px 2px rgb(0 0 0 / 3%);

        .kb-icon {
          font-size: 18px;
          color: #5a6a85;
          cursor: pointer;
        }

        .kb-search {
          margin-left: auto;
          width: 320px;
        }
      }

      .knowledge-body {
        margin-top: 12px;
        background: #fff;
        border-radius: 6px;
        padding: 16px;
        flex: 1;

        .kb-grid {
          display: grid;
          grid-template-columns: repeat(6, 1fr);
          gap: 24px;
          text-align: center;
        }

        .kb-item {
          background: #fff;
          border-radius: 6px;
          box-shadow: 0 1px 2px rgb(0 0 0 / 3%);
          padding: 12px;
          display: flex;
          flex-direction: column;
          max-width: 100px;
          align-items: center;
          justify-content: center;
          border: 1px solid #f0f0f0;
        }

        .kb-item-icon {
          font-size: 36px;
          color: #1890ff;
          margin-bottom: 8px;
        }

        .kb-item-title {
          font-size: 12px;
          color: #333;
          text-align: center;
        }
      }
    }
  }
</style>
