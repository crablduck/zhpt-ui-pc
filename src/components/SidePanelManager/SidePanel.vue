<template>
  <div
    class="side-panel"
    :class="{
      'side-panel--floating': panel.isFloating,
      'side-panel--docked': !panel.isFloating,
    }"
    :style="panelStyle"
    ref="panelRef">
    <!-- 面板头部 -->
    <div class="side-panel__header" @mousedown="handleHeaderMouseDown">
      <div class="side-panel__title">
        <component :is="panel.icon" v-if="panel.icon" class="side-panel__icon" />
        <span>{{ panel.title }}</span>
      </div>
      <div class="side-panel__actions">
        <!-- 悬浮/停靠切换按钮 -->
        <a-tooltip :title="panel.isFloating ? '停靠到右侧' : '悬浮窗口'" v-if="panel.floatable !== false">
          <a-button type="text" size="small" @click.stop="handleToggleFloating">
            <template #icon>
              <FullscreenExitOutlined v-if="panel.isFloating" />
              <FullscreenOutlined v-else />
            </template>
          </a-button>
        </a-tooltip>
        <!-- 关闭按钮 -->
        <a-tooltip title="关闭" v-if="panel.closable !== false">
          <a-button type="text" size="small" @click.stop="handleClose">
            <template #icon>
              <CloseOutlined />
            </template>
          </a-button>
        </a-tooltip>
      </div>
    </div>

    <!-- 面板内容 -->
    <div class="side-panel__content">
      <slot></slot>
    </div>

    <!-- 悬浮窗调整大小手柄 -->
    <template v-if="panel.isFloating">
      <div class="side-panel__resize side-panel__resize--e" @mousedown.stop="handleResizeStart('e', $event)"></div>
      <div class="side-panel__resize side-panel__resize--s" @mousedown.stop="handleResizeStart('s', $event)"></div>
      <div class="side-panel__resize side-panel__resize--se" @mousedown.stop="handleResizeStart('se', $event)"></div>
    </template>
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref, onMounted, onUnmounted } from 'vue';
  import { CloseOutlined, FullscreenOutlined, FullscreenExitOutlined } from '@ant-design/icons-vue';
  import type { SidePanel } from './types';

  const props = defineProps<{
    panel: SidePanel;
    width?: number;
  }>();

  const emit = defineEmits<{
    (e: 'close'): void;
    (e: 'toggleFloating'): void;
    (e: 'updatePosition', position: { x: number; y: number }): void;
    (e: 'updateSize', size: { width: number; height: number }): void;
  }>();

  const panelRef = ref<HTMLElement | null>(null);
  const isDragging = ref(false);
  const isResizing = ref(false);
  const resizeDirection = ref<string>('');
  const dragStartPos = ref({ x: 0, y: 0 });
  const initialPos = ref({ x: 0, y: 0 });
  const initialSize = ref({ width: 0, height: 0 });

  const panelStyle = computed(() => {
    if (props.panel.isFloating) {
      const pos = props.panel.floatingPosition || { x: 100, y: 100 };
      const size = props.panel.floatingSize || { width: 400, height: 500 };
      return {
        position: 'fixed' as const,
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: `${size.width}px`,
        height: `${size.height}px`,
        zIndex: 1000,
      };
    }
    return {
      width: props.width ? `${props.width}px` : '320px',
    };
  });

  function handleClose() {
    emit('close');
  }

  function handleToggleFloating() {
    emit('toggleFloating');
  }

  function handleHeaderMouseDown(e: MouseEvent) {
    if (!props.panel.isFloating) return;
    if ((e.target as HTMLElement).closest('.side-panel__actions')) return;

    isDragging.value = true;
    dragStartPos.value = { x: e.clientX, y: e.clientY };
    initialPos.value = props.panel.floatingPosition || { x: 100, y: 100 };

    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('mouseup', handleDragEnd);
  }

  function handleDragMove(e: MouseEvent) {
    if (!isDragging.value) return;

    const deltaX = e.clientX - dragStartPos.value.x;
    const deltaY = e.clientY - dragStartPos.value.y;

    emit('updatePosition', {
      x: Math.max(0, initialPos.value.x + deltaX),
      y: Math.max(0, initialPos.value.y + deltaY),
    });
  }

  function handleDragEnd() {
    isDragging.value = false;
    document.removeEventListener('mousemove', handleDragMove);
    document.removeEventListener('mouseup', handleDragEnd);
  }

  function handleResizeStart(direction: string, e: MouseEvent) {
    isResizing.value = true;
    resizeDirection.value = direction;
    dragStartPos.value = { x: e.clientX, y: e.clientY };
    initialSize.value = props.panel.floatingSize || { width: 400, height: 500 };

    document.addEventListener('mousemove', handleResizeMove);
    document.addEventListener('mouseup', handleResizeEnd);
  }

  function handleResizeMove(e: MouseEvent) {
    if (!isResizing.value) return;

    const deltaX = e.clientX - dragStartPos.value.x;
    const deltaY = e.clientY - dragStartPos.value.y;

    let newWidth = initialSize.value.width;
    let newHeight = initialSize.value.height;

    if (resizeDirection.value.includes('e')) {
      newWidth = Math.max(300, initialSize.value.width + deltaX);
    }
    if (resizeDirection.value.includes('s')) {
      newHeight = Math.max(200, initialSize.value.height + deltaY);
    }

    emit('updateSize', { width: newWidth, height: newHeight });
  }

  function handleResizeEnd() {
    isResizing.value = false;
    document.removeEventListener('mousemove', handleResizeMove);
    document.removeEventListener('mouseup', handleResizeEnd);
  }

  onUnmounted(() => {
    document.removeEventListener('mousemove', handleDragMove);
    document.removeEventListener('mouseup', handleDragEnd);
    document.removeEventListener('mousemove', handleResizeMove);
    document.removeEventListener('mouseup', handleResizeEnd);
  });
</script>

<style lang="less" scoped>
  .side-panel {
    display: flex;
    flex-direction: column;
    background: #fff;
    border-left: 1px solid #e8e8e8;
    overflow: hidden;

    &--floating {
      border: 1px solid #d9d9d9;
      border-radius: 4px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }

    &--docked {
      height: 100%;
    }

    &__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      background: #fafafa;
      border-bottom: 1px solid #e8e8e8;
      cursor: default;

      .side-panel--floating & {
        cursor: move;
      }
    }

    &__title {
      display: flex;
      align-items: center;
      font-weight: 500;
      font-size: 14px;
      color: #333;
    }

    &__icon {
      margin-right: 8px;
      font-size: 16px;
      color: #1890ff;
    }

    &__actions {
      display: flex;
      gap: 4px;
    }

    &__content {
      flex: 1;
      overflow: auto;
      min-height: 0;
    }

    &__resize {
      position: absolute;

      &--e {
        right: 0;
        top: 0;
        bottom: 0;
        width: 6px;
        cursor: ew-resize;
      }

      &--s {
        bottom: 0;
        left: 0;
        right: 0;
        height: 6px;
        cursor: ns-resize;
      }

      &--se {
        right: 0;
        bottom: 0;
        width: 12px;
        height: 12px;
        cursor: nwse-resize;
      }
    }
  }
</style>
