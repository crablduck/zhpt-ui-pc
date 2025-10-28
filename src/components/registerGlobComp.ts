import type { App } from 'vue';
import { Button } from './Button';
import {
  Input,
  InputNumber,
  Layout,
  Form,
  Switch,
  Dropdown,
  Menu,
  Select,
  Table,
  Checkbox,
  Tabs,
  Collapse,
  Card,
  Tooltip,
  Row,
  Col,
  Popconfirm,
  Divider,
  Alert,
  AutoComplete,
  Cascader,
  Rate,
  Slider,
  Avatar,
  Tag,
  Space,
  Steps,
  Popover,
  Radio,
  Progress,
  Image,
  Upload,
} from 'ant-design-vue';

import { BasicHelp, BasicCaption } from '/@/components/Basic';
import { ZhptAlert } from '/@/components/Zhpt/Alert';
import { ZhptAreaSelect } from '/@/components/Zhpt/AreaSelect';
import { ZhptAutoComplete } from '/@/components/Zhpt/AutoComplete';
import { ZhptButton } from '/@/components/Zhpt/Button';
import { ZhptCron } from '/@/components/Zhpt/Cron';
import { ZhptCascader } from '/@/components/Zhpt/Cascader';
import { ZhptCheckbox, ZhptCheckboxSingle } from '/@/components/Zhpt/Checkbox';
import { ZhptColorPicker } from '/@/components/Zhpt/ColorPicker';
import { ZhptDatePicker, ZhptDateRange, ZhptTimePicker, ZhptTimeRange } from '/@/components/Zhpt/DatePicker';
import { ZhptDivider } from '/@/components/Zhpt/Divider';
import { ZhptEmpty } from '/@/components/Zhpt/Empty';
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
import { ZhptUploadFile, ZhptUploadImg, ZhptUploadImgSingle, ZhptUploadBtn } from '/@/components/Zhpt/Upload';
import { Tinymce } from '/@/components/Tinymce/index';
import { FileManager } from '/@/components/FileManager';
import { ZhptNumberRange } from '/@/components/Zhpt/NumberRange';
import { ZhptRelationFormAttr } from '/@/components/Zhpt/RelationFormAttr';
import { ZhptPopupSelect, ZhptPopupTableSelect } from '/@/components/Zhpt/PopupSelect';
import { ZhptPopupAttr } from '/@/components/Zhpt/PopupAttr';
import { ZhptCalculate } from '/@/components/Zhpt/Calculate';
import { ZhptLocation } from '/@/components/Zhpt/Location';
import { ZhptIframe } from '/@/components/Zhpt/Iframe';

const ZhptEditor = Tinymce;
ZhptEditor.name = 'ZhptEditor';
const ZhptGroupTitle = BasicCaption;
ZhptGroupTitle.name = 'ZhptGroupTitle';

export function registerGlobComp(app: App) {
  app
    .use(Input)
    .use(InputNumber)
    .use(Button)
    .use(Layout)
    .use(Form)
    .use(Switch)
    .use(Dropdown)
    .use(Menu)
    .use(Select)
    .use(Table)
    .use(Checkbox)
    .use(Tabs)
    .use(Card)
    .use(Collapse)
    .use(Tooltip)
    .use(Row)
    .use(Col)
    .use(Popconfirm)
    .use(Popover)
    .use(Divider)
    .use(Slider)
    .use(Rate)
    .use(Alert)
    .use(AutoComplete)
    .use(Cascader)
    .use(Avatar)
    .use(Tag)
    .use(Space)
    .use(Steps)
    .use(Radio)
    .use(Progress)
    .use(Image)
    .use(Upload)
    .use(BasicHelp)
    .use(ZhptAlert)
    .use(ZhptRate)
    .use(ZhptSlider)
    .use(ZhptAreaSelect)
    .use(ZhptAutoComplete)
    .use(ZhptButton)
    .use(ZhptCron)
    .use(ZhptCascader)
    .use(ZhptCheckbox)
    .use(ZhptCheckboxSingle)
    .use(ZhptColorPicker)
    .use(ZhptDatePicker)
    .use(ZhptDateRange)
    .use(ZhptTimePicker)
    .use(ZhptTimeRange)
    .use(ZhptDivider)
    .use(ZhptEmpty)
    .use(ZhptGroupTitle)
    .use(ZhptIconPicker)
    .use(ZhptInput)
    .use(ZhptTextarea)
    .use(ZhptInputNumber)
    .use(ZhptLink)
    .use(ZhptOrganizeSelect)
    .use(ZhptDepSelect)
    .use(ZhptPosSelect)
    .use(ZhptGroupSelect)
    .use(ZhptRoleSelect)
    .use(ZhptUserSelect)
    .use(ZhptUsersSelect)
    .use(ZhptOpenData)
    .use(ZhptQrcode)
    .use(ZhptBarcode)
    .use(ZhptRadio)
    .use(ZhptSelect)
    .use(ZhptSign)
    .use(ZhptSignature)
    .use(ZhptSwitch)
    .use(ZhptText)
    .use(ZhptTreeSelect)
    .use(ZhptEditor)
    .use(ZhptRelationFormAttr)
    .use(ZhptPopupSelect)
    .use(ZhptPopupTableSelect)
    .use(ZhptPopupAttr)
    .use(ZhptNumberRange)
    .use(ZhptCalculate)
    .use(ZhptUploadFile)
    .use(ZhptUploadImg)
    .use(ZhptUploadImgSingle)
    .use(ZhptUploadBtn)
    .use(FileManager)
    .use(ZhptLocation)
    .use(ZhptIframe);
}
