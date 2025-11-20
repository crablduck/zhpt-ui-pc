<template>
  <BasicModal @register="registerModal" title="选择科室（可多选）" :width="500" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <div class="tree-header">
        <span class="tree-title">组织结构</span>
      </div>
      <div class="search-box">
        <a-input v-model:value="searchValue" placeholder="请输入关键词" allow-clear @change="handleSearch" @pressEnter="handleSearch">
          <template #suffix>
            <Icon icon="ant-design:search-outlined" class="search-icon" />
          </template>
        </a-input>
      </div>
      <div class="tree-content">
        <BasicTree
          :treeData="filteredTreeData"
          :field-names="fieldNames"
          :default-expand-all="false"
          :default-expand-level="2"
          :checked-keys="checkedKeys"
          :checkable="true"
          @check="handleCheck"
          :loading="loading" />
      </div>
    </div>

    <template #footer>
      <div class="modal-footer">
        <div class="selected-info">
          <span>已选择：{{ selectedOrganizes.length }} 个科室</span>
        </div>
        <div class="footer-buttons">
          <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
          <a-button type="primary" @click="handleConfirm" class="confirm-btn" :disabled="selectedOrganizes.length === 0">确定</a-button>
        </div>
      </div>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { BasicTree } from '/@/components/Tree';
  import { getAllDepartmentTree } from '/@/api/permission/organize';
  import { Icon } from '/@/components/Icon';

  const emit = defineEmits<{
    select: [organizes: any[]];
  }>();

  const [registerModal, { openModal, closeModal }] = useModal();

  const treeData = ref<any[]>([]);
  const loading = ref(false);
  const checkedKeys = ref<string[]>([]);
  const searchValue = ref<string>('');

  const fieldNames = {
    title: 'fullName',
    key: 'id',
    children: 'children',
  };

  // 选中的组织列表（根据 checkedKeys 从 treeData 中查找）
  const selectedOrganizes = computed(() => {
    const findNodes = (nodes: any[], keys: string[]): any[] => {
      const result: any[] = [];
      nodes.forEach(node => {
        if (keys.includes(node.id)) {
          result.push(node);
        }
        if (node.children && node.children.length > 0) {
          result.push(...findNodes(node.children, keys));
        }
      });
      return result;
    };
    return findNodes(treeData.value, checkedKeys.value);
  });

  // 过滤后的树数据
  const filteredTreeData = computed(() => {
    if (!searchValue.value.trim()) {
      return treeData.value;
    }
    const keyword = searchValue.value.trim().toLowerCase();
    const filterTree = (nodes: any[]): any[] => {
      return nodes
        .map(node => {
          const match = node.fullName?.toLowerCase().includes(keyword);
          const children = node.children ? filterTree(node.children) : [];
          if (match || children.length > 0) {
            return { ...node, children };
          }
          return null;
        })
        .filter(Boolean);
    };
    return filterTree(treeData.value);
  });

  // 加载组织数据
  const loadOrganizeData = async () => {
    try {
      loading.value = true;
      const res = await getAllDepartmentTree();
      if (res.data) {
        const dataList = Array.isArray(res.data) ? res.data : res.data.list || [];
        treeData.value = dataList.map((item: any) => ({
          ...item,
          title: item.fullName,
          key: item.id,
          children: item.children || [],
        }));
      }
    } catch (error) {
      console.error('加载组织数据失败:', error);
    } finally {
      loading.value = false;
    }
  };

  // 处理复选框选择
  function handleCheck(checked: string[], info: any) {
    checkedKeys.value = checked;
  }

  // 搜索
  function handleSearch() {
    // 搜索时自动展开匹配的节点
  }

  // 打开弹窗
  function open(initialOrganizes: any[] = []) {
    checkedKeys.value = initialOrganizes ? initialOrganizes.map(org => org.id) : [];
    if (treeData.value.length === 0) {
      loadOrganizeData();
    }
    openModal(true);
  }

  // 确认选择
  function handleConfirm() {
    if (selectedOrganizes.value.length > 0) {
      emit('select', selectedOrganizes.value);
      closeModal();
    }
  }

  // 取消
  function handleCancel() {
    closeModal();
  }

  onMounted(() => {
    loadOrganizeData();
  });

  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .modal-content {
    padding: 20px;
    height: 400px;
    overflow: auto;

    .tree-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;

      .tree-title {
        font-weight: 500;
        font-size: 14px;
      }
    }

    .search-box {
      margin-bottom: 12px;

      .search-icon {
        color: #999;
      }
    }

    .tree-content {
      height: calc(100% - 80px);
      overflow: auto;
    }
  }

  .modal-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 24px;
    border-top: 1px solid #f0f0f0;

    .selected-info {
      color: #666;
      font-size: 14px;
    }

    .footer-buttons {
      display: flex;
      gap: 12px;

      .cancel-btn {
        background: #fff;
        border-color: #d9d9d9;
        color: #666;
      }

      .confirm-btn {
        background: #1890ff;
        border-color: #1890ff;
        color: #fff;
      }
    }
  }
</style>
