import {
  useInputList,
  useDateList,
  noVModelList,
  noColumnShowList,
  noSearchList,
  systemComponentsList,
  noGroupList,
} from '/@/components/FormGenerator/src/helper/config';

const noUploadList = [
  ...noVModelList,
  'uploadFile',
  'uploadImg',
  'colorPicker',
  'popupTableSelect',
  'relationForm',
  'popupSelect',
  'calculate',
  'sign',
  'signature',
  'location',
];

const getSearchType = item => {
  const zhptKey = item.__config__.zhptKey;
  // 等于-1  模糊-2  范围-3
  const fuzzyList = [...useInputList];
  const RangeList = [...useDateList, 'timePicker', 'datePicker', 'inputNumber', 'calculate', 'rate', 'slider'];
  if (RangeList.includes(zhptKey)) return 3;
  if (fuzzyList.includes(zhptKey)) return 2;
  return 1;
};
const getSearchMultiple = zhptKey => {
  const searchMultipleList = ['select', 'depSelect', 'roleSelect', 'userSelect', 'usersSelect', 'organizeSelect', 'posSelect', 'groupSelect'];
  return searchMultipleList.includes(zhptKey);
};
const getDefaultValue = item => {
  if (item.__config__.isFromParam) return undefined;
  const zhptKey = item.__config__.zhptKey;
  const list = ['areaSelect', 'timePicker', 'datePicker', 'inputNumber', 'organizeSelect', 'calculate'];
  return list.includes(zhptKey) || item.multiple ? [] : undefined;
};

const defaultBtnFunc = '({ data, index, refresh, onlineUtils }) => {\r\n   \r\n}';
const defaultBtnEnableFunc = '({ row, rowIndex, onlineUtils }) => {\r\n\r\n  return true \r\n}';
const defaultFuncsData = {
  afterOnload: '({ data, tableRef, onlineUtils }) => {\r\n   \r\n}',
  rowStyle: '({ row, rowIndex }) => {\r\n   \r\n}',
  cellStyle: '({ row, column, rowIndex, columnIndex }) => {\r\n   \r\n}',
};

const defaultColumnData = {
  detailPageMode: false, // 详情页模式（单记录模式）
  detailPageConfig: {
    relationField: 'createUser', // 关联字段
    matchUserAttr: 'userId', // 匹配用户属性
    canEdit: true, // 允许编辑
    canCreate: true, // 允许创建
    showHeader: true, // 显示头部
  },
  ruleList: { matchLogic: 'and', conditionList: [] }, // 过滤规则
  searchList: [], // 查询字段
  hasSuperQuery: true, // 高级查询
  showOverflow: true, // 溢出省略
  childTableStyle: 1, // 子表样式
  showSummary: false, // 合计配置
  summaryField: [], // 合计字段
  columnList: [], // 字段列表
  columnOptions: [], // 字段列表
  defaultColumnList: [], // 所有可选择字段列表
  type: 1, //列表类型
  defaultSortConfig: [], // 默认排序配置
  hasPage: true, // 列表分页
  pageSize: 20, // 分页条数
  hasTreeQuery: false, //左侧树查询
  treeTitle: '左侧标题', // 树形标题
  treeDataSource: 'dictionary', // 树形数据来源
  treeDictionary: '', //数据字典
  treeRelation: '', // 关联字段
  treeSyncType: 0, //数据加载 同步、异步
  treeSyncInterfaceId: '',
  treeSyncInterfaceName: '',
  treeSyncTemplateJson: [],
  treePropsUrl: '', // 数据选择id
  treePropsName: '', // 数据选择名称
  treeTemplateJson: [],
  treePropsValue: 'id', // 主键字段
  treePropsChildren: 'children', // 子级字段
  treePropsLabel: 'fullName', // 显示字段
  groupField: '', // 分组字段
  parentField: '', // 父级字段
  printIds: [],
  useColumnPermission: false,
  useFormPermission: false,
  useBtnPermission: false,
  useDataPermission: false,
  customBtnsList: [],
  topCustomBtnsList: [], // 顶部自定义按钮
  btnsList: [{ value: 'add', icon: 'icon-zhpt icon-zhpt-btn-add', label: '新增' }], // 按钮
  columnBtnsList: [
    { value: 'edit', icon: 'icon-zhpt icon-zhpt-btn-edit', label: '编辑', event: { enableFunc: defaultBtnEnableFunc } },
    { value: 'remove', icon: 'icon-zhpt icon-zhpt-btn-clearn', label: '删除', event: { enableFunc: defaultBtnEnableFunc } },
    { value: 'detail', icon: 'icon-zhpt icon-zhpt-generator-menu', label: '详情', event: { enableFunc: defaultBtnEnableFunc } },
  ], // 列按钮
  funcs: {
    afterOnload: '({ data, tableRef, onlineUtils }) => {\r\n   \r\n}',
    rowStyle: '({ row, rowIndex }) => {\r\n   \r\n}',
    cellStyle: '({ row, column, rowIndex, columnIndex }) => {\r\n   \r\n}',
  },
  uploaderTemplateJson: {},
  complexHeaderList: [],
  tabConfig: { on: false, relationField: '', hasAllTab: true }, //标签面板
};
const defaultAppColumnData = {
  ruleListApp: { matchLogic: 'and', conditionList: [] }, // 过滤规则
  searchList: [], // 查询字段
  hasSuperQuery: false, // 高级查询
  showOverflow: true, // 溢出省略
  columnList: [], // 字段列表
  columnOptions: [],
  defaultColumnList: [], // 所有可选择字段列表
  type: 1, //列表类型
  defaultSortConfig: [], // 默认排序配置
  hasPage: true, // 列表分页
  pageSize: 20, // 分页条数
  useColumnPermission: false,
  useFormPermission: false,
  useBtnPermission: false,
  useDataPermission: false,
  customBtnsList: [],
  topCustomBtnsList: [], // 顶部自定义按钮
  btnsList: [{ value: 'add', icon: 'icon-zhpt icon-zhpt-btn-add', label: '新增' }], // 按钮
  columnBtnsList: [
    { value: 'edit', icon: 'icon-zhpt icon-zhpt-btn-edit', label: '编辑', event: { enableFunc: defaultBtnEnableFunc } },
    { value: 'remove', icon: 'icon-zhpt icon-zhpt-btn-clearn', label: '删除', event: { enableFunc: defaultBtnEnableFunc } },
    { value: 'detail', icon: 'icon-zhpt icon-zhpt-generator-menu', label: '详情', event: { enableFunc: defaultBtnEnableFunc } },
  ], // 列按钮
  funcs: {
    afterOnload: '({ data, tableRef, onlineUtils }) => {\r\n   \r\n}',
  },
  tabConfig: { on: false, relationField: '', hasAllTab: true }, //标签面板
};

export {
  noColumnShowList,
  noSearchList,
  systemComponentsList,
  noGroupList,
  noUploadList,
  getSearchType,
  getSearchMultiple,
  getDefaultValue,
  defaultBtnFunc,
  defaultBtnEnableFunc,
  defaultFuncsData,
  defaultColumnData,
  defaultAppColumnData,
};
