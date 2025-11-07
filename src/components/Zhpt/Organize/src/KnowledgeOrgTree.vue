<template>
  <div class="knowledge-org-tree">
    <div class="tree-header">
      <span class="tree-title">{{ title }}</span>
      <a-button size="small" type="text" @click="handleToggleExpand" v-if="showToggle">
        <template #icon>
          <Icon :icon="isAllExpanded ? 'ant-design:menu-fold-outlined' : 'ant-design:menu-unfold-outlined'" />
        </template>
      </a-button>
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
        :default-expand-all="defaultExpandAll"
        :default-expand-level="defaultExpandLevel"
        :selected-keys="selectedKeys"
        :expanded-keys="expandedKeys"
        @select="handleSelect"
        @update:expandedKeys="handleExpandChange"
        :loading="loading" />
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted, watch, computed } from 'vue';
  import { BasicTree } from '/@/components/Tree';
  import { getAllDepartmentTree } from '/@/api/permission/organize';
  import { Icon } from '/@/components/Icon';

  interface Props {
    title?: string;
    showToggle?: boolean;
    defaultExpandAll?: boolean;
    defaultExpandLevel?: number;
    useOrgTree?: boolean;
    autoSelectFirst?: boolean; // 是否自动选择第一项
  }

  const props = withDefaults(defineProps<Props>(), {
    title: '组织结构',
    showToggle: true,
    defaultExpandAll: false,
    defaultExpandLevel: 2,
    useOrgTree: false,
    autoSelectFirst: false,
  });

  const emit = defineEmits<{
    select: [selectedKeys: string[], node: any];
  }>();

  const treeData = ref<any[]>([]);
  const loading = ref(false);
  const selectedKeys = ref<string[]>([]);
  const expandedKeys = ref<string[]>([]);
  const searchValue = ref<string>('');
  const isAllExpanded = ref<boolean>(false);

  const fieldNames = {
    title: 'fullName',
    key: 'id',
    children: 'children',
  };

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

  const getAllNodeKeys = (nodes: any[]): string[] => {
    const keys: string[] = [];
    const traverse = (nodeList: any[]) => {
      nodeList.forEach(node => {
        keys.push(node.id);
        if (node.children && node.children.length > 0) {
          traverse(node.children);
        }
      });
    };
    traverse(nodes);
    return keys;
  };

  const handleToggleExpand = () => {
    if (isAllExpanded.value) {
      expandedKeys.value = [];
      isAllExpanded.value = false;
    } else {
      const allKeys = getAllNodeKeys(treeData.value);
      expandedKeys.value = allKeys;
      isAllExpanded.value = true;
    }
  };

  const handleSelect = (keys: string[], info: any) => {
    selectedKeys.value = keys;
    emit('select', keys, info.node);
  };

  const handleExpandChange = (keys: string[]) => {
    expandedKeys.value = keys;
    const allKeys = getAllNodeKeys(treeData.value);
    isAllExpanded.value = keys.length === allKeys.length;
  };

  const handleSearch = () => {
    if (searchValue.value.trim()) {
      const matchedKeys = getMatchedKeys(treeData.value, searchValue.value.trim());
      expandedKeys.value = matchedKeys;
    }
  };

  const getMatchedKeys = (data: any[], keyword: string): string[] => {
    const keys: string[] = [];
    const traverse = (nodes: any[], parentKeys: string[] = []) => {
      nodes.forEach(node => {
        const currentKeys = [...parentKeys, node.id];
        if (node.fullName && node.fullName.includes(keyword)) {
          keys.push(...currentKeys);
        }
        if (node.children && node.children.length > 0) {
          traverse(node.children, currentKeys);
        }
      });
    };
    traverse(data);
    return [...new Set(keys)];
  };

  const filteredTreeData = computed(() => {
    if (!searchValue.value.trim()) {
      return treeData.value;
    }
    const filterTree = (nodes: any[]): any[] => {
      return nodes.reduce((acc: any[], node: any) => {
        const isMatch = node.fullName && node.fullName.includes(searchValue.value.trim());
        const filteredChildren = node.children ? filterTree(node.children) : [];
        if (isMatch || filteredChildren.length > 0) {
          acc.push({
            ...node,
            children: filteredChildren,
          });
        }
        return acc;
      }, []);
    };
    return filterTree(treeData.value);
  });

  // 获取第一个节点（直接返回第一项，不递归查找叶子节点）
  const getFirstNode = (nodes: any[]): any => {
    if (!nodes || nodes.length === 0) return null;
    return nodes[0];
  };

  // 自动选择第一项
  const autoSelectFirstItem = () => {
    if (!props.autoSelectFirst || treeData.value.length === 0) return;

    const firstNode = getFirstNode(treeData.value);
    if (firstNode) {
      selectedKeys.value = [firstNode.id];
      // 触发 select 事件，传递选中的节点信息
      emit('select', [firstNode.id], firstNode);

      // 如果第一个节点有子节点，展开它
      if (firstNode.children && firstNode.children.length > 0) {
        expandedKeys.value = [...new Set([...expandedKeys.value, firstNode.id])];
      }
    }
  };

  onMounted(() => {
    loadOrganizeData();
  });

  watch(treeData, newData => {
    if (newData.length > 0) {
      if (props.defaultExpandAll) {
        const allKeys = getAllNodeKeys(newData);
        expandedKeys.value = allKeys;
        isAllExpanded.value = true;
      }

      // 数据加载完成后，如果需要自动选择第一项，则执行
      if (props.autoSelectFirst && selectedKeys.value.length === 0) {
        autoSelectFirstItem();
      }
    }
  });
</script>

<style lang="less" scoped>
  .knowledge-org-tree {
    height: 100%;
    display: flex;
    flex-direction: column;
    background: #fff;
    border-radius: 6px;
    overflow: hidden;

    .tree-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      background: #fff;
      border-bottom: 1px solid #f0f0f0;

      .tree-title {
        font-size: 16px;
        font-weight: 500;
        color: #262626;
      }
    }

    .search-box {
      padding: 12px 16px;
      border-bottom: 1px solid #f0f0f0;
      background: #fff;

      .ant-input {
        border-radius: 6px;
        border: 1px solid #d9d9d9;
        padding: 8px 12px;
        font-size: 14px;
      }

      .search-icon {
        color: #bfbfbf;
        font-size: 16px;
      }
    }

    .tree-content {
      flex: 1;
      overflow: auto;
      padding: 8px 0;
      background: #fff;
    }
  }
</style>
