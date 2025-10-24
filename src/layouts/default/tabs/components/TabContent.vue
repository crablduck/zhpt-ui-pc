<template>
  <Dropdown :dropMenuList="getDropMenuList" :trigger="getTrigger" placement="bottom" overlayClassName="multiple-tabs__dropdown" @menu-event="handleMenuEvent">
    <div :class="`${prefixCls}__info`" @contextmenu="handleContext" v-if="getIsTabs">
      <span :class="`${getIcon} ${prefixCls}__icon`" v-if="getShowIcon || tabItem.name == 'home'"></span>
      <span class="ml-1" v-if="tabItem.name !== 'home'">{{ getTitle }}</span>
    </div>
    <span :class="`${prefixCls}__extra-quick`" v-else @click="handleContext">
      <Icon icon="ion:chevron-down" />
    </span>
  </Dropdown>
</template>
<script lang="ts">
  import type { PropType } from 'vue';
  import type { RouteLocationNormalized } from 'vue-router';

  import { defineComponent, computed, unref } from 'vue';
  import { Dropdown } from '/@/components/Dropdown/index';
  import { Icon } from '/@/components/Icon';

  import { TabContentProps } from '../types';

  import { useDesign } from '/@/hooks/web/useDesign';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useTabDropdown } from '../useTabDropdown';
  import { useMultipleTabSetting } from '/@/hooks/setting/useMultipleTabSetting';

  export default defineComponent({
    name: 'TabContent',
    components: { Dropdown, Icon },
    props: {
      tabItem: {
        type: Object as PropType<RouteLocationNormalized>,
        default: null,
      },
      isExtra: Boolean,
    },
    setup(props) {
      const { prefixCls } = useDesign('multiple-tabs-content');
      const { t } = useI18n();
      const getIcon = computed(() => {
        const { tabItem: { meta } = {} } = props;
        return meta && meta.icon;
      });
      const getTitle = computed(() => {
        const { tabItem: { meta, fullPath } = {} } = props;

        if (!meta) return '';

        // 如果存在 menuMapping，尝试根据 fullPath 匹配
        if (meta.menuMapping && fullPath) {
          // 遍历 menuMapping 查找匹配的 originalUrl
          for (const [menuId, menuInfo] of Object.entries(meta.menuMapping as Record<string, any>)) {
            const originalUrl = menuInfo.originalUrl;

            // 匹配逻辑：fullPath 应该包含 originalUrl 的路径和查询参数
            if (
              fullPath.includes(originalUrl) ||
              (originalUrl.includes('?') && fullPath.includes(originalUrl.split('?')[0]) && fullPath.includes(originalUrl.split('?')[1]))
            ) {
              return menuInfo.title;
            }
          }
        }

        // 如果没有 menuMapping 或未匹配到，使用默认逻辑
        const defaultTitle = t(meta.title as string, meta.defaultTitle as string);

        return defaultTitle;
      });

      const getIsTabs = computed(() => !props.isExtra);

      const getTrigger = computed((): ('contextmenu' | 'click' | 'hover')[] => (unref(getIsTabs) ? ['contextmenu'] : ['click']));

      const { getDropMenuList, handleMenuEvent, handleContextMenu } = useTabDropdown(props as TabContentProps, getIsTabs);
      const { getShowIcon } = useMultipleTabSetting();

      function handleContext(e) {
        props.tabItem && handleContextMenu(props.tabItem)(e);
      }

      return {
        prefixCls,
        getDropMenuList,
        handleMenuEvent,
        handleContext,
        getTrigger,
        getIsTabs,
        getIcon,
        getTitle,
        getShowIcon,
      };
    },
  });
</script>
