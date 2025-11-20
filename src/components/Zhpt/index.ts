import { Input, DatePicker } from 'ant-design-vue';

// zhpt 组件
import { BasicCaption } from '/@/components/Basic';
import { ZhptAlert } from '/@/components/Zhpt/Alert';
import { ZhptAreaSelect } from '/@/components/Zhpt/AreaSelect';
import { ZhptAutoComplete } from '/@/components/Zhpt/AutoComplete';
import { ZhptButton } from '/@/components/Zhpt/Button';
import { ZhptCron } from '/@/components/Zhpt/Cron';
import { ZhptCascader } from '/@/components/Zhpt/Cascader';
import { ZhptCheckbox, ZhptCheckboxSingle } from '/@/components/Zhpt/Checkbox';
import { ZhptColorPicker } from '/@/components/Zhpt/ColorPicker';
import { ZhptDatePicker, ZhptDateRange, ZhptTimePicker, ZhptTimeRange, ZhptDateTimeRange } from '/@/components/Zhpt/DatePicker';
import { ZhptDivider } from '/@/components/Zhpt/Divider';
import { ZhptIconPicker } from '/@/components/Zhpt/IconPicker';
import { ZhptInput, ZhptTextarea } from '/@/components/Zhpt/Input';
import { ZhptInputNumber } from '/@/components/Zhpt/InputNumber';
import { ZhptLink } from '/@/components/Zhpt/Link';
import { ZhptOpenData } from '/@/components/Zhpt/OpenData';
import {
  ZhptOrganizeSelect,
  ZhptDepSelect,
  ZhptPosSelect,
  ZhptGroupSelect,
  ZhptRoleSelect,
  ZhptUserSelect,
  ZhptUsersSelect,
  ZhptScopedUsersSelect,
} from '/@/components/Zhpt/Organize';
import { ZhptQrcode } from '/@/components/Zhpt/Qrcode';
import { ZhptBarcode } from '/@/components/Zhpt/Barcode';
import { ZhptRadio } from '/@/components/Zhpt/Radio';
import { ZhptSelect } from '/@/components/Zhpt/Select';
import { ZhptRate } from '/@/components/Zhpt/Rate';
import { ZhptSlider } from '/@/components/Zhpt/Slider';
import { ZhptSign } from '/@/components/Zhpt/Sign';
import { ZhptSignature } from '/@/components/Zhpt/Signature';
import { ZhptSwitch } from '/@/components/Zhpt/Switch';
import { ZhptText } from '/@/components/Zhpt/Text';
import { ZhptTreeSelect } from '/@/components/Zhpt/TreeSelect';
import { ZhptUploadFile, ZhptUploadImg, ZhptUploadImgSingle } from '/@/components/Zhpt/Upload';
import { Tinymce } from '/@/components/Tinymce/index';
import { ZhptRelationForm } from '/@/components/Zhpt/RelationForm';
import { ZhptRelationFormAttr } from '/@/components/Zhpt/RelationFormAttr';
import { ZhptPopupSelect, ZhptPopupTableSelect } from '/@/components/Zhpt/PopupSelect';
import { ZhptPopupAttr } from '/@/components/Zhpt/PopupAttr';
import { ZhptNumberRange } from '/@/components/Zhpt/NumberRange';
import { ZhptCalculate } from '/@/components/Zhpt/Calculate';
import { ZhptInputTable } from '/@/components/Zhpt/InputTable';
import { ZhptLocation } from '/@/components/Zhpt/Location';
import { ZhptIframe } from '/@/components/Zhpt/Iframe';
import { ZhptFlowSelector } from '/@/components/Zhpt/FlowSelector';
import { ZhptPhotoInfo } from '/@/components/Zhpt/PhotoInfo';
import { ZhptDownloadFile } from '/@/components/Zhpt/DownloadFile';
// ReferenceFormTable 单独导入，不通过 index.ts，避免循环依赖
// import { ZhptReferenceFormTable } from '/@/components/Zhpt/ReferenceFormTable';

const ZhptInputPassword = Input.Password;
ZhptInputPassword.name = 'ZhptInputPassword';
const ZhptInputGroup = Input.Group;
ZhptInputGroup.name = 'ZhptInputGroup';
const ZhptInputSearch = Input.Search;
ZhptInputSearch.name = 'ZhptInputSearch';
const ZhptEditor = Tinymce;
ZhptEditor.name = 'ZhptEditor';
const ZhptGroupTitle = BasicCaption;
ZhptGroupTitle.name = 'ZhptGroupTitle';
const ZhptMonthPicker = DatePicker.MonthPicker;
ZhptMonthPicker.name = 'ZhptMonthPicker';
const ZhptWeekPicker = DatePicker.WeekPicker;
ZhptWeekPicker.name = 'ZhptWeekPicker';

export {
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
  // ZhptReferenceFormTable, // 单独导入，避免循环依赖
};
