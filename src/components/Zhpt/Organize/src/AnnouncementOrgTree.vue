<template>
  <div class="announcement-org-tree">
    <div class="tree-header">
      <span class="tree-title">{{ title }}</span>
      <a-button size="small" type="text" @click="handleToggleExpand" v-if="showToggle">
        <template #icon>
          <Icon :icon="isAllExpanded ? 'ant-design:menu-fold-outlined' : 'ant-design:menu-unfold-outlined'" />
        </template>
      </a-button>
    </div>
    <div class="search-box">
      <a-input
        v-model:value="searchValue"
        placeholder="请输入关键词"
        allow-clear
        @change="handleSearch"
        @pressEnter="handleSearch">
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
  }

  const props = withDefaults(defineProps<Props>(), {
    title: '组织结构',
    showToggle: true,
    defaultExpandAll: false,
    defaultExpandLevel: 2,
    useOrgTree: false,
  });

  const emit = defineEmits<{
    select: [selectedKeys: string[], node: any];
  }>();

  // 树数据
  const treeData = ref<any[]>([]);
  const loading = ref(false);
  const selectedKeys = ref<string[]>([]);
  const expandedKeys = ref<string[]>([]);
  const searchValue = ref<string>('');
  const isAllExpanded = ref<boolean>(false);

  // 字段映射
  const fieldNames = {
    title: 'fullName',
    key: 'id',
    children: 'children',
  };

  // 加载组织数据
  const loadOrganizeData = async () => {
    try {
      loading.value = true;
      const res = await getAllDepartmentTree();
      // 处理数据格式，确保包含必要的字段
      if (res.data) {
        // 判断返回的数据格式
        const dataList = Array.isArray(res.data) ? res.data : (res.data.list || []);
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

  // 获取所有节点的key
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

  // 处理展开/收起切换
  const handleToggleExpand = () => {
    if (isAllExpanded.value) {
      // 收起所有节点
      expandedKeys.value = [];
      isAllExpanded.value = false;
    } else {
      // 展开所有节点
      const allKeys = getAllNodeKeys(treeData.value);
      expandedKeys.value = allKeys;
      isAllExpanded.value = true;
    }
  };

  // 处理选择
  const handleSelect = (keys: string[], info: any) => {
    selectedKeys.value = keys;
    emit('select', keys, info.node);
  };

  // 处理展开/折叠
  const handleExpandChange = (keys: string[]) => {
    expandedKeys.value = keys;
    // 检查是否所有节点都展开了
    const allKeys = getAllNodeKeys(treeData.value);
    isAllExpanded.value = keys.length === allKeys.length;
    console.log('展开节点:', keys);
  };

  // 搜索功能
  const handleSearch = () => {
    if (searchValue.value.trim()) {
      // 搜索时展开所有匹配的节点
      const matchedKeys = getMatchedKeys(treeData.value, searchValue.value.trim());
      expandedKeys.value = matchedKeys;
    }
  };

  // 获取匹配的节点key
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

  // 过滤树数据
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
            children: filteredChildren
          });
        }
        
        return acc;
      }, []);
    };
    
    return filterTree(treeData.value);
  });

  // 初始加载
  onMounted(() => {
    loadOrganizeData();
  });

  // 监听数据变化，初始化展开状态
  watch(treeData, (newData) => {
    if (newData.length > 0 && props.defaultExpandAll) {
      const allKeys = getAllNodeKeys(newData);
      expandedKeys.value = allKeys;
      isAllExpanded.value = true;
    }
  });

  // 监听props变化
  watch(
    () => props.title,
    () => {
      // 标题变化时的处理
    },
  );
</script>

<style lang="less" scoped>
  .announcement-org-tree {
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

      .ant-btn {
        font-size: 16px;
        color: #666;
        padding: 4px;
        border: none;
        box-shadow: none;

        &:hover {
          color: #3772FF;
          background: #f0f0f0;
        }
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

        &:focus,
        &:hover {
          border-color: #40a9ff;
          box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
        }

        &::placeholder {
          color: #bfbfbf;
        }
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

      :deep(.ant-tree) {
        font-size: 14px;
        line-height: 1.5;
        background: transparent;

        .ant-tree-list-holder-inner {
          padding: 0 16px;
        }

        .ant-tree-treenode {
          padding: 2px 0;

          .ant-tree-node-content-wrapper {
            padding: 6px 8px;
            margin: 0;
            border-radius: 4px;
            transition: all 0.2s;
            color: #595959;
            font-size: 14px;
            line-height: 20px;

            &:hover {
              background: #f5f5f5;
            }

            &.ant-tree-node-selected {
              background: #e6f7ff;
              color: #3772FF;
            }
          }
        }

        .ant-tree-switcher {
          width: 24px;
          height: 24px;
          line-height: 24px;
          color: #999;

          &.ant-tree-switcher_open,
          &.ant-tree-switcher_close {
            .ant-tree-switcher-icon {
              font-size: 12px;
              color: #999;
            }
          }

          &:hover {
            .ant-tree-switcher-icon {
              color: #3772FF;
            }
          }
        }

        .ant-tree-indent {
          width: 24px;
        }

        .ant-tree-indent-unit {
          width: 24px;
        }
      }
    }
  }
</style>
