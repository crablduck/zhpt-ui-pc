import type { Component } from 'vue';
import type { ComponentType } from './types/index';

/**
 * Component list, register here to setting it in the form
 */
import { StrengthMeter } from '/@/components/StrengthMeter';
import { CountdownInput } from '/@/components/CountDown';
// zhpt 组件
import {
  ZhptAlert,
  ZhptAreaSelect,
  ZhptAutoComplete,
  ZhptButton,
  ZhptCron,
  ZhptCascader,
  ZhptColorPicker,
  ZhptCheckbox,
  ZhptCheckboxSingle,
  ZhptDatePicker,
  ZhptDateRange,
  ZhptTimePicker,
  ZhptTimeRange,
  ZhptMonthPicker,
  ZhptWeekPicker,
  ZhptDivider,
  ZhptEditor,
  ZhptGroupTitle,
  ZhptIconPicker,
  ZhptInput,
  ZhptInputPassword,
  ZhptInputGroup,
  ZhptInputSearch,
  ZhptTextarea,
  ZhptInputNumber,
  ZhptLink,
  ZhptOpenData,
  ZhptOrganizeSelect,
  ZhptDepSelect,
  ZhptPosSelect,
  ZhptGroupSelect,
  ZhptRoleSelect,
  ZhptUserSelect,
  ZhptUsersSelect,
  ZhptScopedUsersSelect,
  ZhptQrcode,
  ZhptBarcode,
  ZhptRadio,
  ZhptRate,
  ZhptSelect,
  ZhptSlider,
  ZhptSign,
  ZhptSignature,
  ZhptSwitch,
  ZhptText,
  ZhptTreeSelect,
  ZhptUploadFile,
  ZhptUploadImg,
  ZhptUploadImgSingle,
  ZhptRelationForm,
  ZhptRelationFormAttr,
  ZhptPopupSelect,
  ZhptPopupTableSelect,
  ZhptPopupAttr,
  ZhptNumberRange,
  ZhptCalculate,
  ZhptInputTable,
  ZhptLocation,
  ZhptIframe,
  ZhptFlowSelector,
  ZhptPhotoInfo,
  ZhptDownloadFile,
  ZhptDateTimeRange,
} from '/@/components/Zhpt';
import { FileManager } from '/@/components/FileManager';
// ReferenceFormTable 独立导入以避免循环依赖
import { ZhptReferenceFormTable } from '/@/components/Zhpt/ReferenceFormTable';

const componentMap = new Map<ComponentType, Component>();

componentMap.set('StrengthMeter', StrengthMeter);
componentMap.set('InputCountDown', CountdownInput);

componentMap.set('InputGroup', ZhptInputGroup);
componentMap.set('InputSearch', ZhptInputSearch);
componentMap.set('MonthPicker', ZhptMonthPicker);
componentMap.set('WeekPicker', ZhptWeekPicker);

componentMap.set('Alert', ZhptAlert);
componentMap.set('AreaSelect', ZhptAreaSelect);
componentMap.set('AutoComplete', ZhptAutoComplete);
componentMap.set('Button', ZhptButton);
componentMap.set('Cron', ZhptCron);
componentMap.set('Cascader', ZhptCascader);
componentMap.set('ColorPicker', ZhptColorPicker);
componentMap.set('Checkbox', ZhptCheckbox);
componentMap.set('ZhptCheckboxSingle', ZhptCheckboxSingle);
componentMap.set('DatePicker', ZhptDatePicker);
componentMap.set('DateRange', ZhptDateRange);
componentMap.set('TimePicker', ZhptTimePicker);
componentMap.set('TimeRange', ZhptTimeRange);
componentMap.set('Divider', ZhptDivider);
componentMap.set('Editor', ZhptEditor);
componentMap.set('GroupTitle', ZhptGroupTitle);
componentMap.set('Input', ZhptInput);
componentMap.set('InputPassword', ZhptInputPassword);
componentMap.set('Textarea', ZhptTextarea);
componentMap.set('InputNumber', ZhptInputNumber);
componentMap.set('IconPicker', ZhptIconPicker);
componentMap.set('Link', ZhptLink);
componentMap.set('OrganizeSelect', ZhptOrganizeSelect);
componentMap.set('DepSelect', ZhptDepSelect);
componentMap.set('PosSelect', ZhptPosSelect);
componentMap.set('GroupSelect', ZhptGroupSelect);
componentMap.set('RoleSelect', ZhptRoleSelect);
componentMap.set('UserSelect', ZhptUserSelect);
componentMap.set('UsersSelect', ZhptUsersSelect);
componentMap.set('ScopedUsersSelect', ZhptScopedUsersSelect);
componentMap.set('Qrcode', ZhptQrcode);
componentMap.set('Barcode', ZhptBarcode);
componentMap.set('Radio', ZhptRadio);
componentMap.set('Rate', ZhptRate);
componentMap.set('Select', ZhptSelect);
componentMap.set('Slider', ZhptSlider);
componentMap.set('Sign', ZhptSign);
componentMap.set('Signature', ZhptSignature);
componentMap.set('Switch', ZhptSwitch);
componentMap.set('Text', ZhptText);
componentMap.set('TreeSelect', ZhptTreeSelect);
componentMap.set('UploadFile', ZhptUploadFile);
componentMap.set('UploadImg', ZhptUploadImg);
componentMap.set('UploadImgSingle', ZhptUploadImgSingle);
componentMap.set('FileManager', FileManager);
componentMap.set('BillRule', ZhptInput);
componentMap.set('ModifyUser', ZhptInput);
componentMap.set('ModifyTime', ZhptInput);
componentMap.set('CreateUser', ZhptOpenData);
componentMap.set('CreateTime', ZhptOpenData);
componentMap.set('CurrOrganize', ZhptOpenData);
componentMap.set('CurrPosition', ZhptOpenData);
componentMap.set('RelationForm', ZhptRelationForm);
componentMap.set('RelationFormAttr', ZhptRelationFormAttr);
componentMap.set('PopupSelect', ZhptPopupSelect);
componentMap.set('PopupTableSelect', ZhptPopupTableSelect);
componentMap.set('PopupAttr', ZhptPopupAttr);
componentMap.set('NumberRange', ZhptNumberRange);
componentMap.set('Calculate', ZhptCalculate);
componentMap.set('InputTable', ZhptInputTable);
componentMap.set('Location', ZhptLocation);
componentMap.set('Iframe', ZhptIframe);
componentMap.set('FlowSelector', ZhptFlowSelector);
componentMap.set('PhotoInfo', ZhptPhotoInfo);
componentMap.set('DownloadFile', ZhptDownloadFile);
componentMap.set('DateTimeRange', ZhptDateTimeRange);
componentMap.set('ReferenceFormTable', ZhptReferenceFormTable);

export function add(compName: ComponentType, component: Component) {
  componentMap.set(compName, component);
}

export function del(compName: ComponentType) {
  componentMap.delete(compName);
}

export { componentMap };
