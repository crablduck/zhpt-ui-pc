# 菜单激活守卫（Menu Active Guard）

## 问题描述

当路由带有不同的查询参数时，例如：
- `/pub/announcement/index?anID=1` - 公告管理
- `/pub/announcement/index?anID=2` - 院内公告
- `/pub/announcement/index?anID=0` - 全部公告

菜单系统无法正确匹配并高亮显示当前激活的**具体子菜单项**，导致用户从面包屑重新选择时，左侧菜单列表只高亮了父节点，而没有高亮对应的子菜单。

## 解决方案

通过创建 `menuActiveGuard` 路由守卫，在路由跳转前自动查找匹配的菜单项（包括查询参数），并设置 `meta.currentActiveMenu` 为该菜单项的完整路径。

### 工作原理

1. 检测路由是否有 `menuMapping`（表示这是一个带查询参数的合并路由）
2. 从 `permissionStore` 获取完整的菜单列表
3. 递归查找与当前路由完全匹配的菜单项（包括查询参数）
4. 将匹配到的菜单项的 `path` 设置为 `currentActiveMenu`
5. 菜单组件会优先使用 `currentActiveMenu` 来高亮对应的子菜单项

### 代码位置

- **守卫文件**: `src/router/guard/menuActiveGuard.ts`
- **注册位置**: `src/router/guard/index.ts`

### 使用方法

#### 自动处理

该守卫**无需手动配置**，会自动处理所有带 `menuMapping` 的路由。

当后端返回的菜单配置中，多个菜单项指向同一个路由（但带有不同的查询参数）时：

**后端菜单配置示例：**
```json
{
  "id": "parent-id",
  "fullName": "公告管理",
  "type": 1,
  "children": [
    {
      "id": "menu-1",
      "fullName": "公告管理",
      "type": 2,
      "urlAddress": "pub/announcement/index?anID=1"
    },
    {
      "id": "menu-2",
      "fullName": "院内公告",
      "type": 2,
      "urlAddress": "pub/announcement/index?anID=2"
    },
    {
      "id": "menu-3",
      "fullName": "全部公告",
      "type": 2,
      "urlAddress": "pub/announcement/index?anID=0"
    }
  ]
}
```

系统会自动：
1. 将这些菜单合并到同一个路由 `/pub/announcement/index`
2. 在路由的 `meta.menuMapping` 中记录每个子菜单的信息
3. 守卫会根据当前的查询参数，精确匹配到对应的子菜单项
4. 设置 `currentActiveMenu` 为子菜单的完整路径（如 `/pub/announcement/index?anID=1`）

#### 匹配逻辑

守卫使用以下逻辑匹配菜单项：

1. **完全匹配优先**：路径和查询参数完全相同
2. **基础路径匹配 + 查询参数匹配**：分别比较路径部分和查询参数
3. **递归查找**：在菜单树中递归查找，支持多级菜单

**示例：**
- 访问 `/pub/announcement/index?anID=1`
- 匹配菜单项 `{ path: "/pub/announcement/index?anID=1", fullName: "公告管理" }`
- 设置 `currentActiveMenu = "/pub/announcement/index?anID=1"`
- 菜单系统高亮 "公告管理" 子菜单项

## 技术实现

### 核心流程

```typescript
// 1. 检测路由是否有 menuMapping
if (menuMapping && Object.keys(menuMapping).length > 0) {
  // 2. 获取菜单列表
  const menuList = permissionStore.getMenuList;
  
  // 3. 递归查找匹配的菜单项
  const matchedMenu = findMatchingMenu(menuList, fullPath);
  
  // 4. 设置 currentActiveMenu
  if (matchedMenu) {
    to.meta.currentActiveMenu = matchedMenu.path;
  }
}
```

### 菜单匹配函数

```typescript
function findMatchingMenu(menus: Menu[], fullPath: string): Menu | null {
  for (const menu of menus) {
    // 完全匹配
    if (menuPath === comparePath) {
      return menu;
    }
    
    // 带查询参数的匹配
    if (menuPath.includes('?') && comparePath.includes('?')) {
      const [menuBasePath, menuQuery] = menuPath.split('?');
      const [compareBasePath, compareQuery] = comparePath.split('?');
      
      if (menuBasePath === compareBasePath) {
        // 比较查询参数
        const menuParams = new URLSearchParams(menuQuery);
        const compareParams = new URLSearchParams(compareQuery);
        
        // 所有菜单参数都匹配才返回
        if (allParamsMatch) {
          return menu;
        }
      }
    }
    
    // 递归查找子菜单
    if (menu.children?.length > 0) {
      const found = findMatchingMenu(menu.children, fullPath);
      if (found) return found;
    }
  }
  
  return null;
}
```

### 菜单选中逻辑

菜单组件（`src/components/Menu/src/BasicMenu.vue`）的选中逻辑：

```typescript
listenerRouteChange(route => {
  currentActiveMenu.value = route.meta?.currentActiveMenu as string;
  
  if (unref(currentActiveMenu)) {
    // 优先使用 currentActiveMenu（由守卫设置的完整路径）
    menuState.selectedKeys = [unref(currentActiveMenu)];
    setOpenKeys(unref(currentActiveMenu));
  } else {
    // 否则使用路由路径
    const parentPaths = await getAllParentPath(props.items, path);
    menuState.selectedKeys = parentPaths;
  }
});
```

### 守卫执行顺序

在 `src/router/guard/index.ts` 中，守卫执行顺序为：
1. `createPageGuard` - 页面状态处理
2. `createPageLoadingGuard` - 页面加载状态
3. `createHttpGuard` - HTTP 请求取消
4. `createScrollGuard` - 滚动处理
5. `createMessageGuard` - 消息提示处理
6. `createProgressGuard` - 进度条处理
7. `createPermissionGuard` - 权限验证，构建菜单
8. **`createMenuActiveGuard`** - 菜单激活处理（必须在 permissionGuard 之后）
9. `createStateGuard` - 状态守卫

**注意**: `createMenuActiveGuard` 必须在 `createPermissionGuard` 之后执行，因为需要访问已构建的菜单列表。

## 优势

1. **自动识别**: 无需手动配置，自动处理所有带查询参数的合并路由
2. **精确匹配**: 支持查询参数的精确匹配，确保高亮到正确的子菜单
3. **递归支持**: 支持多级菜单结构的递归查找
4. **调试友好**: 内置 console.log 输出，方便调试匹配过程
5. **不影响现有逻辑**: 仅处理带 `menuMapping` 的路由，其他路由保持原有行为

## 其他方案

### 方案A: 后端配置（更优雅）

如果菜单是从后端动态生成的，也可以在后端为这些路由直接配置 `meta.currentActiveMenu`：

```json
{
  "path": "/pub/announcement/index",
  "meta": {
    "currentActiveMenu": "/pub/announcement/index"
  }
}
```

### 方案B: 路由配置（静态路由适用）

如果是静态路由配置，可以直接在路由定义中设置：

```typescript
{
  path: '/pub/announcement/index',
  component: () => import('@/views/pub/announcement/index.vue'),
  meta: {
    currentActiveMenu: '/pub/announcement/index'
  }
}
```

## 注意事项

1. `currentActiveMenu` 的值必须是菜单列表中实际存在的菜单项路径
2. 如果设置的路径在菜单中不存在，会导致没有菜单被高亮
3. 该守卫需要在 `createPermissionGuard` 之后执行，确保菜单已经构建完成

