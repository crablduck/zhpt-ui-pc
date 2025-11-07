<template>
  <div class="ai-history">
    <!-- 顶部导航栏 -->
    <div class="history-header">
      <button class="header-btn" @click="handleBack">
        <span class="back-icon">‹</span>
      </button>
      <h2 class="header-title">历史记录</h2>
      <div class="header-actions">
        <button v-if="!editMode" class="action-btn clear-btn" @click="handleClearAll">清空</button>
        <button v-if="editMode" class="action-btn delete-btn" @click="handleDeleteMode">
          <span class="delete-icon">🗑</span>
        </button>
        <button class="action-btn done-btn" @click="editMode ? finishEdit() : handleBack()">完成</button>
      </div>
    </div>
    
    <!-- 历史记录列表 -->
    <div class="history-content">
      <div v-if="groupedHistory.length === 0" class="empty-state">
        <div class="empty-icon">📝</div>
        <div class="empty-text">暂无历史记录</div>
      </div>
      
      <div v-else class="history-list">
        <div 
          v-for="(group, groupIndex) in groupedHistory" 
          :key="groupIndex"
          class="history-card">
          <div class="card-header">
            <span class="card-date">{{ group.date }}</span>
            <button 
              class="delete-card-btn"
              @click="handleDeleteGroup(groupIndex)">
              <span class="delete-icon-circle">✕</span>
            </button>
          </div>
          
          <div class="card-items">
            <div 
              v-for="(item, itemIndex) in group.items"
              :key="itemIndex"
              class="history-item"
              @click="handleItemClick(item)">
              {{ item.text }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted, computed } from 'vue';
  import { Modal, message } from 'ant-design-vue';

  interface HistoryEntry {
    date: string;
    timestamp: number;
    messages: string[];
  }

  interface HistoryGroup {
    date: string;
    items: Array<{ text: string; entry: HistoryEntry }>;
  }

  const emit = defineEmits<{
    back: [];
    restoreChat: [messages: string[]];
  }>();

  const historyData = ref<HistoryEntry[]>([]);
  const editMode = ref(false);

  // 按日期分组
  const groupedHistory = computed<HistoryGroup[]>(() => {
    const groups: Record<string, HistoryGroup> = {};
    
    historyData.value.forEach((entry) => {
      if (!groups[entry.date]) {
        groups[entry.date] = {
          date: entry.date,
          items: [],
        };
      }
      
      // 添加每条消息作为独立项
      entry.messages.forEach((msg) => {
        groups[entry.date].items.push({
          text: msg,
          entry,
        });
      });
    });
    
    return Object.values(groups);
  });

  // 加载历史记录
  function loadHistory() {
    try {
      const stored = localStorage.getItem('ai-chat-history');
      if (stored) {
        historyData.value = JSON.parse(stored);
      }
    } catch (error) {
      console.error('加载历史记录失败:', error);
      historyData.value = [];
    }
  }

  // 保存历史记录
  function saveHistory() {
    try {
      localStorage.setItem('ai-chat-history', JSON.stringify(historyData.value));
    } catch (error) {
      console.error('保存历史记录失败:', error);
    }
  }

  // 返回
  function handleBack() {
    emit('back');
  }

  // 清空所有历史
  function handleClearAll() {
    Modal.confirm({
      title: '确认清空',
      content: '确定要清空所有历史记录吗？此操作不可恢复。',
      okText: '确定',
      cancelText: '取消',
      onOk: () => {
        historyData.value = [];
        saveHistory();
        message.success('已清空所有历史记录');
      },
    });
  }

  // 删除模式
  function handleDeleteMode() {
    editMode.value = true;
  }

  // 完成编辑
  function finishEdit() {
    editMode.value = false;
  }

  // 删除分组
  function handleDeleteGroup(groupIndex: number) {
    const group = groupedHistory.value[groupIndex];
    
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除 ${group.date} 的所有记录吗？`,
      okText: '确定',
      cancelText: '取消',
      onOk: () => {
        // 过滤掉该日期的所有记录
        historyData.value = historyData.value.filter(
          (entry) => entry.date !== group.date
        );
        saveHistory();
        message.success('已删除');
      },
    });
  }

  // 点击历史项
  function handleItemClick(item: { text: string; entry: HistoryEntry }) {
    if (editMode.value) return;
    
    // 恢复对话
    emit('restoreChat', item.entry.messages);
    emit('back');
  }

  onMounted(() => {
    loadHistory();
  });
</script>

<style lang="less" scoped>
  @ai-primary: #3D7AFF;
  @ai-bg-gradient-start: #E8EFFD;
  @ai-bg-gradient-end: #F5F7FB;
  @ai-text-primary: #1A1A1A;
  @ai-text-secondary: #999999;
  @ai-border: #E5E5E5;

  .ai-history {
    width: 100%;
    height: 100%;
    background: linear-gradient(180deg, @ai-bg-gradient-start 0%, @ai-bg-gradient-end 100%);
    display: flex;
    flex-direction: column;
  }

  // 顶部导航栏
  .history-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    background: transparent;
    flex-shrink: 0;
    
    .header-btn {
      width: 36px;
      height: 36px;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      transition: background 0.3s ease;
      
      &:hover {
        background: #F5F5F5;
      }
      
      .back-icon {
        font-size: 32px;
        color: #666666;
        font-weight: 300;
        line-height: 1;
      }
    }
    
    .header-title {
      font-size: 17px;
      font-weight: 600;
      color: @ai-text-primary;
      margin: 0;
      flex: 1;
      text-align: center;
    }
    
    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      
      .action-btn {
        padding: 6px 14px;
        border: none;
        border-radius: 6px;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.3s ease;
        background: transparent;
        
        &.clear-btn {
          color: @ai-text-secondary;
          
          &:hover {
            background: #F5F5F5;
          }
        }
        
        &.delete-btn {
          color: @ai-text-secondary;
          display: flex;
          align-items: center;
          justify-content: center;
          
          .delete-icon {
            font-size: 18px;
          }
          
          &:hover {
            background: #F5F5F5;
          }
        }
        
        &.done-btn {
          background: @ai-primary;
          color: #FFFFFF;
          font-weight: 500;
          
          &:hover {
            background: #2D6AEF;
          }
        }
      }
    }
  }

  // 历史记录内容
  .history-content {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
  }

  // 空状态
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    
    .empty-icon {
      font-size: 64px;
      margin-bottom: 16px;
      opacity: 0.3;
    }
    
    .empty-text {
      font-size: 15px;
      color: @ai-text-secondary;
    }
  }

  // 历史记录列表
  .history-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  // 历史卡片
  .history-card {
    background: #FFFFFF;
    border-radius: 16px;
    padding: 16px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
    
    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
      
      .card-date {
        font-size: 15px;
        font-weight: 500;
        color: @ai-text-secondary;
      }
      
      .delete-card-btn {
        width: 28px;
        height: 28px;
        border: none;
        background: #F5F5F5;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.3s ease;
        
        .delete-icon-circle {
          font-size: 14px;
          color: #999999;
        }
        
        &:hover {
          background: #FFEBEE;
          
          .delete-icon-circle {
            color: #F44336;
          }
        }
      }
    }
    
    .card-items {
      display: flex;
      flex-direction: column;
    }
    
    .history-item {
      padding: 14px 0;
      border-top: 1px solid #F5F5F5;
      font-size: 15px;
      color: @ai-text-primary;
      cursor: pointer;
      transition: color 0.3s ease;
      
      &:first-child {
        border-top: none;
        padding-top: 0;
      }
      
      &:last-child {
        padding-bottom: 0;
      }
      
      &:hover {
        color: @ai-primary;
      }
    }
  }
</style>

