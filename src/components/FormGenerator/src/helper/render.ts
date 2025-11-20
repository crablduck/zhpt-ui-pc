import { defineComponent, h, ref, unref, onMounted, getCurrentInstance } from 'vue';
import { cloneDeep, upperFirst } from 'lodash-es';
import { componentMap } from '/@/components/Form/src/componentMap';
import type { ComponentType } from '/@/components/Form/src/types/index';
import { getRealProps } from './transform';

export default defineComponent({
  props: {
    conf: {
      type: Object,
      required: true,
    },
    formData: {
      type: Object,
      default: () => {},
    },
    size: {
      type: String,
      default: 'default',
    },
    relations: Object,
  },
  setup(props, { emit, expose }) {
    const tableRef = ref<any>(null);

    expose({ tableRef });
    function buildVModel(dataObject, defaultValue) {
      dataObject.value = defaultValue;
      let obj = dataObject.on ?? {};
      obj['update:value'] = val => {
        emit('update:value', val);
      };
      dataObject.on = obj;
    }

    function emitEvents(confClone) {
      ['on', 'nativeOn'].forEach(attr => {
        const eventKeyList = Object.keys(confClone[attr] || {});
        eventKeyList.forEach(key => {
          if (typeof key === 'string') {
            confClone[attr][key] = (...arg) => emit(key, arg);
          }
        });
      });
    }

    function buildDataObject(confClone, dataObject, formData) {
      const zhptKey = confClone.__config__.zhptKey;
      Object.keys(confClone).forEach(key => {
        const val = confClone[key];
        if (key === '__vModel__') {
          buildVModel(dataObject, confClone.__config__.defaultValue);
        } else if (dataObject[key] !== undefined) {
          if (dataObject[key] === null || dataObject[key] instanceof RegExp || ['boolean', 'string', 'number', 'function'].includes(typeof dataObject[key])) {
            dataObject[key] = val;
          } else if (Array.isArray(dataObject[key])) {
            dataObject[key] = [...dataObject[key], ...val];
          } else {
            dataObject[key] = { ...dataObject[key], ...val };
          }
        } else {
          dataObject[key] = val;
        }
      });
      if (['calculate', 'table', 'barcode', 'qrcode', 'popupSelect', 'popupTableSelect', 'autoComplete', 'referenceFormTable', 'photoInfo'].includes(zhptKey)) {
        dataObject['formData'] = formData;
      }
      if (['table'].includes(zhptKey)) {
        dataObject['relations'] = props.relations;
        dataObject['vModel'] = confClone.__vModel__;
        dataObject['ref'] = 'tableRef';
      }
      if (['relationForm', 'popupSelect'].includes(zhptKey)) {
        dataObject['field'] = confClone.__config__.tableName
          ? confClone.__vModel__ + '_zhptTable_' + confClone.__config__.tableName + (confClone.__config__.isSubTable ? '0' : '1')
          : confClone.__vModel__;
      }
      if (['referenceFormTable'].includes(zhptKey)) {
        dataObject['config'] = confClone;
        dataObject['modelId'] = confClone.modelId;
        dataObject['enableAdd'] = confClone.enableAdd;
        dataObject['enableImport'] = confClone.enableImport;
        dataObject['enableExport'] = confClone.enableExport;
        dataObject['enableView'] = confClone.enableView;
        dataObject['enableEdit'] = confClone.enableEdit;
        dataObject['enableDelete'] = confClone.enableDelete;
        dataObject['showAction'] = confClone.showAction;
        dataObject['showPagination'] = confClone.showPagination;
        dataObject['pageSize'] = confClone.pageSize;
        dataObject['disabled'] = confClone.disabled;
        dataObject['relationConfig'] = confClone.relationConfig;
      }
      // 清理属性
      clearAttrs(dataObject);
    }

    function clearAttrs(dataObject) {
      delete dataObject.__config__;
      delete dataObject.__slot__;
      delete dataObject.__methods__;
      delete dataObject.on;
    }
    onMounted(() => {
      const instance = getCurrentInstance();
      tableRef.value = unref(instance?.refs?.tableRef);
    });

    return () => {
      const dataObject = {};
      const confClone = cloneDeep(props.conf);
      // 将字符串类型的事件，发送为消息
      emitEvents(confClone);
      // 将json表单配置转化为vue render可以识别的数据对象(dataObject)
      buildDataObject(confClone, dataObject, props.formData);
      const zhptKey = upperFirst(props.conf.__config__.zhptKey) === 'Table' ? 'InputTable' : upperFirst(props.conf.__config__.zhptKey);
      const Comp = componentMap.get(zhptKey as ComponentType) as ReturnType<typeof defineComponent>;
      
      if (!Comp) return null;
      const realDataObject = getRealProps(dataObject, props.conf.__config__.zhptKey);
      return h(Comp, realDataObject as any);
    };
  },
});
