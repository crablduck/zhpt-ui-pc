import type { Router } from 'vue-router';
import { usePermissionStoreWithOut } from '/@/store/modules/permission';
import type { Menu } from '/@/router/types';

/**
 * 菜单激活守卫
 * 用于处理带查询参数的路由，确保菜单正确高亮到具体的子菜单项
 * 
 * 对于某些路由，不同的查询参数对应不同的子菜单项
 * 例如：/pub/announcement/index?anID=1 和 /pub/announcement/index?anID=2
 * 应该分别激活不同的子菜单
 */

/**
 * 递归查找匹配的菜单项
 */
function findMatchingMenu(menus: Menu[], fullPath: string): Menu | null {
  for (const menu of menus) {
    // 比较菜单路径和当前路径
    const menuPath = menu.path.startsWith('/') ? menu.path : '/' + menu.path;
    const comparePath = fullPath.startsWith('/') ? fullPath : '/' + fullPath;
    
    // 完全匹配
    if (menuPath === comparePath) {
      return menu;
    }
    
    // 如果菜单有查询参数，提取基础路径和查询参数分别比较
    if (menuPath.includes('?') && comparePath.includes('?')) {
      const [menuBasePath, menuQuery] = menuPath.split('?');
      const [compareBasePath, compareQuery] = comparePath.split('?');
      
      // 基础路径必须匹配
      if (menuBasePath === compareBasePath) {
        // 解析查询参数
        const menuParams = new URLSearchParams(menuQuery);
        const compareParams = new URLSearchParams(compareQuery);
        
        // 检查所有菜单参数是否都匹配
        let allMatch = true;
        menuParams.forEach((value, key) => {
          if (compareParams.get(key) !== value) {
            allMatch = false;
          }
        });
        
        if (allMatch) {
          return menu;
        }
      }
    }
    
    // 递归查找子菜单
    if (menu.children && menu.children.length > 0) {
      const found = findMatchingMenu(menu.children, fullPath);
      if (found) {
        return found;
      }
    }
  }
  
  return null;
}

export function createMenuActiveGuard(router: Router) {
  router.beforeEach(async (to, _from, next) => {
    // 如果路由的 meta 中已经有 menuMapping，说明这是一个需要处理的路由
    const menuMapping = to.meta?.menuMapping as Record<string, {
      title: string;
      enCode: string;
      originalUrl: string;
    }> | undefined;

    console.log('[MenuActiveGuard beforeEach] 路由变化:', {
      path: to.path,
      fullPath: to.fullPath,
      hasMenuMapping: !!menuMapping,
      currentActiveMenu: to.meta?.currentActiveMenu
    });

    if (menuMapping && Object.keys(menuMapping).length > 0) {
      // 获取菜单列表
      const permissionStore = usePermissionStoreWithOut();
      const menuList = permissionStore.getMenuList;
      
      // 获取当前完整路径（包含查询参数）
      const fullPath = to.fullPath;
      
      console.log('[MenuActiveGuard beforeEach] menuMapping:', menuMapping);
      
      // 在菜单列表中查找匹配的菜单项
      const matchedMenu = findMatchingMenu(menuList, fullPath);
      
      if (matchedMenu) {
        // 使用匹配到的菜单的 path 作为 currentActiveMenu
        // 这样菜单系统就能正确高亮该菜单项
        to.meta.currentActiveMenu = matchedMenu.path;
        
        console.log('[MenuActiveGuard beforeEach] ✅ 匹配到菜单:', {
          fullPath,
          menuPath: matchedMenu.path,
          menuTitle: matchedMenu.fullName,
          setCurrentActiveMenu: to.meta.currentActiveMenu
        });
      } else {
        console.log('[MenuActiveGuard beforeEach] ❌ 未找到匹配的菜单:', fullPath);
      }
    }

    next();
  });
  
  // 在 afterEach 中再次检查并重新触发路由变化事件
  // 确保 currentActiveMenu 的设置能被菜单组件捕获
  router.afterEach((to) => {
    console.log('[MenuActiveGuard afterEach] 路由完成:', {
      path: to.path,
      fullPath: to.fullPath,
      currentActiveMenu: to.meta?.currentActiveMenu
    });
  });
}

