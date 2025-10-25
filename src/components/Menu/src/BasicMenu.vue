<template>
  <Menu
    :selectedKeys="selectedKeys"
    :defaultSelectedKeys="defaultSelectedKeys"
    :mode="mode"
    :openKeys="getOpenKeys"
    :inlineIndent="inlineIndent"
    :theme="theme"
    @open-change="handleOpenChange"
    :class="getMenuClass"
    @click="handleMenuClick"
    :subMenuOpenDelay="0.2"
    v-bind="getInlineCollapseOptions">
    <template v-for="item in items" :key="item.path">
      <BasicSubMenuItem :item="item" :theme="theme" :isHorizontal="isHorizontal" />
    </template>
  </Menu>
</template>
<script lang="ts">
  import type { MenuState } from './types';
  import { computed, defineComponent, unref, reactive, watch, toRefs, ref } from 'vue';
  import { Menu } from 'ant-design-vue';
  import BasicSubMenuItem from './components/BasicSubMenuItem.vue';
  import { MenuModeEnum, MenuTypeEnum } from '/@/enums/menuEnum';
  import { useOpenKeys } from './useOpenKeys';
  import { RouteLocationNormalizedLoaded, useRouter } from 'vue-router';
  import { isFunction } from '/@/utils/is';
  import { basicProps } from './props';
  import { useMenuSetting } from '/@/hooks/setting/useMenuSetting';
  import { REDIRECT_NAME } from '/@/router/constant';
  import { useDesign } from '/@/hooks/web/useDesign';
  import { getCurrentParentPath, getMenus } from '/@/router/menus';
  import { listenerRouteChange } from '/@/logics/mitt/routeChange';
  import { getAllParentPath } from '/@/router/helper/menuHelper';

  export default defineComponent({
    name: 'BasicMenu',
    components: {
      Menu,
      BasicSubMenuItem,
    },
    props: basicProps,
    emits: ['menuClick'],
    setup(props, { emit }) {
      const isClickGo = ref(false);
      const currentActiveMenu = ref('');

      const menuState = reactive<MenuState>({
        defaultSelectedKeys: [],
        openKeys: [],
        selectedKeys: [],
        collapsedOpenKeys: [],
      });

      const { prefixCls } = useDesign('basic-menu');
      const { items, mode, accordion } = toRefs(props);

      const { getCollapsed, getTopMenuAlign, getSplit } = useMenuSetting();

      const { currentRoute } = useRouter();

      const { handleOpenChange, setOpenKeys, getOpenKeys } = useOpenKeys(menuState, items, mode as any, accordion);

      const getIsTopMenu = computed(() => {
        const { type, mode } = props;

        return (type === MenuTypeEnum.TOP_MENU && mode === MenuModeEnum.HORIZONTAL) || (props.isHorizontal && unref(getSplit));
      });

      const getMenuClass = computed(() => {
        const align = props.isHorizontal && unref(getSplit) ? 'start' : unref(getTopMenuAlign);
        return [
          prefixCls,
          `justify-${align}`,
          {
            [`${prefixCls}__second`]: !props.isHorizontal && unref(getSplit),
            [`${prefixCls}__sidebar-hor`]: unref(getIsTopMenu),
          },
        ];
      });

      const getInlineCollapseOptions = computed(() => {
        const isInline = props.mode === MenuModeEnum.INLINE;

        const inlineCollapseOptions: { inlineCollapsed?: boolean } = {};
        if (isInline) {
          inlineCollapseOptions.inlineCollapsed = props.mixSider ? false : unref(getCollapsed);
        }
        return inlineCollapseOptions;
      });

      const router = useRouter();
      
      listenerRouteChange(route => {
        if (route.name === REDIRECT_NAME) return;
        handleMenuChange(route);
        currentActiveMenu.value = route.meta?.currentActiveMenu as string;

        console.log('[BasicMenu listenerRouteChange] 路由变化:', {
          routePath: route.path,
          routeFullPath: route.fullPath,
          currentActiveMenu: unref(currentActiveMenu),
          willSetSelectedKeys: unref(currentActiveMenu) ? [unref(currentActiveMenu)] : null
        });

        if (unref(currentActiveMenu)) {
          menuState.selectedKeys = [unref(currentActiveMenu)];
          setOpenKeys(unref(currentActiveMenu));
          
          console.log('[BasicMenu] 设置 selectedKeys:', menuState.selectedKeys);
          
          // 递归打印所有菜单项（包括子菜单）
          const flattenMenuPaths = (items: any[], level = 0): any[] => {
            const result: any[] = [];
            items.forEach(item => {
              result.push({
                level,
                path: item.path,
                fullName: item.fullName || item.meta?.title,
                type: item.type
              });
              if (item.children?.length) {
                result.push(...flattenMenuPaths(item.children, level + 1));
              }
            });
            return result;
          };
          
          console.log('[BasicMenu] 所有菜单项（含子菜单）:', flattenMenuPaths(props.items));
        }
      });
      
      // 在路由完成后（afterEach）再次检查 currentActiveMenu
      // 因为守卫可能在 listenerRouteChange 之后才设置 currentActiveMenu
      router.afterEach((to) => {
        if (to.name === REDIRECT_NAME) return;
        
        console.log('[BasicMenu afterEach] 路由完成，重新检查 currentActiveMenu:', {
          path: to.path,
          fullPath: to.fullPath,
          currentActiveMenu: to.meta?.currentActiveMenu
        });
        
        if (to.meta?.currentActiveMenu) {
          currentActiveMenu.value = to.meta.currentActiveMenu as string;
          menuState.selectedKeys = [to.meta.currentActiveMenu as string];
          setOpenKeys(to.meta.currentActiveMenu as string);
          
          console.log('[BasicMenu afterEach] ✅ 重新设置 selectedKeys:', menuState.selectedKeys);
        }
      });

      !props.mixSider &&
        watch(
          () => props.items,
          () => {
            handleMenuChange();
          },
        );

      async function handleMenuClick({ key }: { key: string; keyPath: string[] }) {
        let realKey = key;
        const menus = await getMenus();
        let list = menus.filter(o => o.path === key && o.type === 1);
        const loop = list => {
          if (list.length) {
            let item = list[0];
            if (item.children?.length) {
              if (item.children[0].type != 1) {
                realKey = item.children[0].path;
              } else {
                loop(item.children);
              }
            }
          }
        };
        loop(list);
        const { beforeClickFn } = props;
        if (beforeClickFn && isFunction(beforeClickFn)) {
          const flag = await beforeClickFn(realKey);
          if (!flag) return;
        }
        emit('menuClick', realKey);

        isClickGo.value = true;
        menuState.selectedKeys = [key];
      }

      async function handleMenuChange(route?: RouteLocationNormalizedLoaded) {
        if (unref(isClickGo)) {
          isClickGo.value = false;
          return;
        }
        const path = (route || unref(currentRoute)).meta?.currentActiveMenu || (route || unref(currentRoute)).path;
        setOpenKeys(path);
        if (unref(currentActiveMenu)) return;
        if (props.isHorizontal && unref(getSplit)) {
          const parentPath = await getCurrentParentPath(path);
          menuState.selectedKeys = [parentPath];
        } else {
          const parentPaths = await getAllParentPath(props.items, path);
          menuState.selectedKeys = parentPaths;
        }
      }

      return {
        handleMenuClick,
        getInlineCollapseOptions,
        getMenuClass,
        handleOpenChange,
        getOpenKeys,
        ...toRefs(menuState),
      };
    },
  });
</script>
<style lang="less">
  @import './index.less';
</style>
