<template>
  <Menu
    v-bind="getBindValues"
    :activeName="activeName"
    :openNames="getOpenKeys"
    :class="prefixCls"
    :activeSubMenuNames="activeSubMenuNames"
    @select="handleSelect">
    <template v-for="item in items" :key="item.path">
      <SimpleSubMenu :item="item" :parent="true" :collapsedShowTitle="collapsedShowTitle" :collapse="collapse" />
    </template>
  </Menu>
</template>
<script lang="ts">
  import type { MenuState } from './types';
  import type { Menu as MenuType } from '/@/router/types';
  import type { RouteLocationNormalizedLoaded } from 'vue-router';
  import { defineComponent, computed, ref, unref, reactive, toRefs, watch } from 'vue';
  import { useDesign } from '/@/hooks/web/useDesign';
  import Menu from './components/Menu.vue';
  import SimpleSubMenu from './SimpleSubMenu.vue';
  import { listenerRouteChange } from '/@/logics/mitt/routeChange';
  import { propTypes } from '/@/utils/propTypes';
  import { REDIRECT_NAME } from '/@/router/constant';
  import { useRouter } from 'vue-router';
  import { isFunction, isUrl } from '/@/utils/is';
  import { openWindow } from '/@/utils';

  import { useOpenKeys } from './useOpenKeys';
  export default defineComponent({
    name: 'SimpleMenu',
    components: {
      Menu,
      SimpleSubMenu,
    },
    inheritAttrs: false,
    props: {
      items: {
        type: Array as PropType<MenuType[]>,
        default: () => [],
      },
      collapse: propTypes.bool.def(false),
      mixSider: propTypes.bool.def(false),
      theme: propTypes.string,
      accordion: propTypes.bool.def(true),
      collapsedShowTitle: propTypes.bool,
      beforeClickFn: {
        type: Function as PropType<(key: string) => Promise<boolean>>,
      },
      isSplitMenu: propTypes.bool,
    },
    emits: ['menuClick'],
    setup(props, { attrs, emit }) {
      const currentActiveMenu = ref('');
      const isClickGo = ref(false);

      const menuState = reactive<MenuState>({
        activeName: '',
        openNames: [],
        activeSubMenuNames: [],
      });

      const { currentRoute } = useRouter();
      const { prefixCls } = useDesign('simple-menu');
      const { items, accordion, mixSider, collapse } = toRefs(props);

      const { setOpenKeys, getOpenKeys } = useOpenKeys(menuState, items, accordion, mixSider, collapse);

      const getBindValues = computed(() => ({ ...attrs, ...props }));

      watch(
        () => props.collapse,
        collapse => {
          if (collapse) {
            menuState.openNames = [];
          } else {
            setOpenKeys(currentRoute.value.path);
          }
        },
        { immediate: true },
      );

      watch(
        () => props.items,
        () => {
          if (!props.isSplitMenu) {
            return;
          }
          setOpenKeys(currentRoute.value.path);
        },
        { flush: 'post' },
      );

      const router = useRouter();
      
      listenerRouteChange(route => {
        if (route.name === REDIRECT_NAME) return;

        currentActiveMenu.value = route.meta?.currentActiveMenu as string;

        console.log('[SimpleMenu listenerRouteChange] 路由变化:', {
          routePath: route.path,
          routeFullPath: route.fullPath,
          currentActiveMenu: unref(currentActiveMenu),
          willSetActiveName: unref(currentActiveMenu) || null
        });

        handleMenuChange(route);

        if (unref(currentActiveMenu)) {
          menuState.activeName = unref(currentActiveMenu);
          setOpenKeys(unref(currentActiveMenu));
          
          console.log('[SimpleMenu] 设置 activeName:', menuState.activeName);
          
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
          
          console.log('[SimpleMenu] 所有菜单项（含子菜单）:', flattenMenuPaths(props.items));
        }
      });
      
      // 在路由完成后（afterEach）再次检查 currentActiveMenu
      // 因为守卫可能在 listenerRouteChange 之后才设置 currentActiveMenu
      router.afterEach((to) => {
        if (to.name === REDIRECT_NAME) return;
        
        console.log('[SimpleMenu afterEach] 路由完成，重新检查 currentActiveMenu:', {
          path: to.path,
          fullPath: to.fullPath,
          currentActiveMenu: to.meta?.currentActiveMenu
        });
        
        if (to.meta?.currentActiveMenu) {
          currentActiveMenu.value = to.meta.currentActiveMenu as string;
          menuState.activeName = to.meta.currentActiveMenu as string;
          setOpenKeys(to.meta.currentActiveMenu as string);
          
          console.log('[SimpleMenu afterEach] ✅ 重新设置 activeName:', menuState.activeName);
        }
      });

      async function handleMenuChange(route?: RouteLocationNormalizedLoaded) {
        if (unref(isClickGo)) {
          isClickGo.value = false;
          return;
        }
        const path = (route || unref(currentRoute)).path;

        menuState.activeName = path;

        setOpenKeys(path);
      }

      async function handleSelect(key: string) {
        // 带token的url需要把空格转义一下
        key = key.replace('bearer ', 'bearer%20');

        if (isUrl(key)) {
          openWindow(key);
          return;
        }
        const { beforeClickFn } = props;
        if (beforeClickFn && isFunction(beforeClickFn)) {
          const flag = await beforeClickFn(key);
          if (!flag) return;
        }
        emit('menuClick', key);

        isClickGo.value = true;
        setOpenKeys(key);
        menuState.activeName = key;
      }

      return {
        prefixCls,
        getBindValues,
        handleSelect,
        getOpenKeys,
        ...toRefs(menuState),
      };
    },
  });
</script>
<style lang="less">
  @import './index.less';
</style>
