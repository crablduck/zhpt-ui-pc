<template>
  <div class="processing-form">
    <div class="processing-toolbar">
      <div class="toolbar-left">
        <a-space :size="12" wrap>
          <a-select
            v-if="templateOptions.length"
            v-model:value="selectedTemplateId"
            placeholder="请选择打印模板"
            style="min-width: 220px"
            :disabled="loading"
            @change="handleTemplateChange">
            <a-select-option v-for="item in templateOptions" :key="item.id" :value="item.id">
              {{ item.fullName }}
            </a-select-option>
          </a-select>
          <a-button v-if="templateOptions.length" type="primary" @click="handleRefresh" :loading="loading">重新加载</a-button>
          <a-button v-if="hasPreview" @click="handleDownload" :loading="loading">下载</a-button>
          <a-button v-if="hasPreview" type="primary" ghost @click="handlePrint" :loading="loading">打印</a-button>
        </a-space>
      </div>
      <div class="toolbar-right" v-if="templateName">
        <span class="template-name">当前模板：{{ templateName }}</span>
      </div>
    </div>

    <div class="processing-content">
      <a-spin :spinning="loading">
        <template v-if="hasPreview">
          <div ref="previewRef" class="preview-body" v-html="previewHtml" />
        </template>
        <template v-else>
          <div class="empty-wrapper" v-if="!templateOptions.length && !loading">
            <Empty description="当前流程未配置打印模板" />
          </div>
          <div class="empty-wrapper" v-else-if="!loading">
            <Empty description="请选择打印模板以查看办理单" />
          </div>
        </template>
      </a-spin>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { computed, nextTick, reactive, ref, watch } from 'vue';
  import { Empty } from 'ant-design-vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getPrintDevByIds, getData, createPrintLog, getPrintDevSelector } from '/@/api/system/printDev';
  import { useBaseStore } from '/@/store/modules/base';
  import { useUserStore } from '/@/store/modules/user';
  import { useGlobSetting } from '/@/hooks/setting';
  import { buildBitUUID } from '/@/utils/uuid';
  import { getAmountChinese, getDateFormat } from '/@/utils/zhpt';
  import JsBarcode from 'jsbarcode';
  import { toDataURL } from 'qrcode';
  import dayjs from 'dayjs';

  interface Props {
    config: any;
    flowTaskInfo: any;
    flowFormInfo: any;
    flowTemplateInfo?: any;
    flowTaskOperatorRecordList?: any[];
    printTemplateIds?: string[] | string;
  }

  const props = defineProps<Props>();
  const { createMessage } = useMessage();
  const baseStore = useBaseStore();
  const userStore = useUserStore();
  const globSetting = useGlobSetting();

  const previewRef = ref<HTMLDivElement | null>(null);
  const templateOptions = ref<any[]>([]);
  const selectedTemplateId = ref<string>('');
  const templateName = ref('');
  const loading = ref(false);
  const apiUrl = ref(globSetting.apiUrl || '');

  const renderState = reactive({
    printTemplate: '',
    data: {} as Record<string, any>,
    recordList: [] as any[],
    qrList: [] as any[],
    barList: [] as any[],
  });

  const previewHtml = computed(() => renderState.printTemplate);
  const hasPreview = computed(() => !!renderState.printTemplate);
  const getUserInfo = computed(() => userStore.getUserInfo || {});

  watch(
    () => props.printTemplateIds,
    () => {
      loadTemplateOptions();
    },
    { immediate: true, deep: true },
  );

  watch(
    () => props.config?.id,
    () => {
      if (selectedTemplateId.value) fetchPreview(selectedTemplateId.value, true);
    },
  );

  function resetPreview() {
    renderState.printTemplate = '';
    renderState.data = {};
    renderState.recordList = [];
    renderState.qrList = [];
    renderState.barList = [];
  }

  async function loadTemplateOptions() {
    const ids = normalizeTemplateIds(props.printTemplateIds);
    if (!ids.length) {
      await loadDefaultTemplateByEnCode();
      return;
    }
    try {
      const res = await getPrintDevByIds({ ids });
      templateOptions.value = Array.isArray(res.data) ? res.data : [];
      if (!templateOptions.value.length) {
        await loadDefaultTemplateByEnCode();
        return;
      }
      const exist = templateOptions.value.some(item => item.id === selectedTemplateId.value);
      if (!exist) {
        const defaultId = getDefaultTemplateId(templateOptions.value);
        selectedTemplateId.value = defaultId || templateOptions.value[0].id;
      }
      await fetchPreview(selectedTemplateId.value);
    } catch (error) {
      console.error('加载打印模板失败:', error);
      createMessage.error('加载打印模板列表失败');
      templateOptions.value = [];
      selectedTemplateId.value = '';
      templateName.value = '';
      resetPreview();
    }
  }

  function getDefaultTemplateId(list: any[]) {
    const preferIds = [props.flowTemplateInfo?.printTemplateId, props.flowTemplateInfo?.processingFormTemplateId].filter(Boolean);
    for (const id of preferIds) {
      const target = list.find(item => item.id === id);
      if (target) return target.id;
    }
    const defaultTemplate = list.find(item => (item.enCode || '').toLowerCase() === 'fwbld');
    return defaultTemplate ? defaultTemplate.id : '';
  }

  function normalizeTemplateIds(source: any): string[] {
    if (!source) return [];
    if (Array.isArray(source)) return [...new Set(source.filter(Boolean).map(String))];
    if (typeof source === 'string') {
      const trimmed = source.trim();
      if (!trimmed) return [];
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) return [...new Set(parsed.filter(Boolean).map(String))];
        } catch (error) {
          // ignore
        }
      }
      if (trimmed.includes(',')) {
        return [...new Set(trimmed.split(',').map(item => item.trim()).filter(Boolean))];
      }
      return [trimmed];
    }
    return [String(source)];
  }

  async function loadDefaultTemplateByEnCode() {
    selectedTemplateId.value = '';
    templateName.value = '';
    resetPreview();
    try {
      const res = await getPrintDevSelector('1');
      const flatList = flattenPrintTemplate(res?.data?.list || []);
      if (!flatList.length) {
        templateOptions.value = [];
        return;
      }
      templateOptions.value = flatList;
      const defaultTemplate = flatList.find(item => (item.enCode || '').toLowerCase() === 'fwbld');
      if (!defaultTemplate) return;
      selectedTemplateId.value = defaultTemplate.id;
      templateName.value = defaultTemplate.fullName || '';
      await fetchPreview(defaultTemplate.id, true);
    } catch (error) {
      console.warn('加载默认打印模板失败:', error);
      templateOptions.value = [];
    }
  }

  function flattenPrintTemplate(list: any[]) {
    const result: any[] = [];
    const walk = (nodes: any[]) => {
      nodes.forEach(node => {
        if (node.children && node.children.length) {
          walk(node.children);
        } else {
          result.push({ id: node.id, fullName: node.fullName, enCode: node.enCode });
        }
      });
    };
    walk(list || []);
    return result;
  }

  function handleTemplateChange(value: string) {
    if (!value) {
      selectedTemplateId.value = '';
      templateName.value = '';
      resetPreview();
      return;
    }
    fetchPreview(value);
  }

  function handleRefresh() {
    if (!selectedTemplateId.value) return createMessage.warning('请选择打印模板');
    fetchPreview(selectedTemplateId.value, true);
  }

  async function fetchPreview(id: string, forceReload = false) {
    if (!id || !props.config?.id) return;
    loading.value = true;
    try {
      await baseStore.getDictionaryAll();
      const res = await getData({ id, formId: props.config.id });
      if (!res.data) {
        resetPreview();
        templateName.value = '';
        return;
      }
      const printData = res.data.printData || {};
      const operatorRecords = res.data.operatorRecordList?.length ? res.data.operatorRecordList : props.flowTaskOperatorRecordList || [];
      const wrapper = document.createElement('div');
      wrapper.innerHTML = res.data.printTemplate || '';
      await processTemplate(wrapper, printData, operatorRecords);
      renderState.printTemplate = renderState.printTemplate.replace('<p><!-- pagebreak --></p>', '<p style="page-break-after:always;"></p>');
      templateName.value = (templateOptions.value.find(item => item.id === id)?.fullName) || '';
      await nextTick();
      replaceQr();
      replaceBar();
    } catch (error) {
      console.error('加载办理单模板失败:', error);
      if (!forceReload) createMessage.error('加载办理单模板失败');
      resetPreview();
    } finally {
      loading.value = false;
    }
  }

  async function processTemplate(dom: HTMLElement, data: Record<string, any>, records: any[]) {
    renderState.printTemplate = dom.innerHTML || '';
    renderState.data = data || {};
    renderState.recordList = records || [];
    renderState.qrList = [];
    renderState.barList = [];
    replaceSysValue();
    replaceTable(dom, false);
    replaceTable(dom, true);
    handleReplaceValue(dom, 'p');
    replaceCommonValue();
    replaceOther();
    await nextTick(() => collapseBorder());
  }

  function handleDownload() {
    if (!previewRef.value) return;
    const html = previewRef.value.innerHTML;
    const blob = new Blob([html], { type: '' });
    const name = templateName.value ? `${templateName.value}.doc` : '办理单.doc';
    downloadFile(blob, name);
  }

  function downloadFile(data: BlobPart, name: string, type?: string) {
    const blob = new Blob([data], { type: type || '' });
    const downloadElement = document.createElement('a');
    const href = window.URL.createObjectURL(blob);
    downloadElement.href = href;
    downloadElement.download = name;
    document.body.appendChild(downloadElement);
    downloadElement.click();
    document.body.removeChild(downloadElement);
    window.URL.revokeObjectURL(href);
  }

  function handlePrint() {
    if (!previewRef.value) return;
    let print = previewRef.value.innerHTML;
    print = print + '<style>html * {word-break:break-all}</style>';
    const iframe = document.createElement('iframe') as HTMLIFrameElement;
    document.body.appendChild(iframe);
    iframe.setAttribute('style', 'position:absolute;width:0;height:0;left:-9999px;top:-9999px;');
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    iframe.onload = function () {
      const oldTitle = document.title;
      iframe.contentWindow?.addEventListener('afterprint', () => {
        const title = templateName.value || oldTitle.split('-')[0];
        createPrintLog({ printTitle: title, printNum: 1, printId: selectedTemplateId.value });
      });
      document.title = 'ZHPT快速开发平台';
      iframe.contentWindow?.print();
      document.title = oldTitle;
      document.body.removeChild(iframe);
    };
    doc.write(print);
    doc.close();
  }

  function collapseBorder() {
    const list: any[] = renderState.printTemplate.match(/<td.*>\n<table style="border-collapse: collapse; width: 100%; height: 100%;"/g) || [];
    for (const item of list) {
      const newStr = item.substring(0, item.length - 1) + ' border-style:hidden;"';
      replaceValue(item, newStr);
    }
  }

  function handleReplaceValue(dom: HTMLElement, tag: string) {
    const getValueFun = tag === 'td' ? getTdValue : getValue;
    const dataList = dom.getElementsByTagName(tag);
    for (let i = 0; i < dataList.length; i++) {
      const element = dataList[i];
      const elementText = element.outerHTML;
      if (elementText.includes('{') && elementText.includes('data-tag')) {
        if (elementText.includes('千位分隔符(')) {
          const text = elementText.match(/千位分隔符\(\<span[^>]+"[^<]+\>[^)]+\)/)?.[0];
          if (!text) continue;
          const place = text.includes('</span>,') ? text.split('</span>,')[1].replace(')', '') || 0 : 0;
          const value = getValueFun(tag === 'td' ? elementText : text);
          replaceValue(text, getThousands(value, place));
          continue;
        }
        if (elementText.includes('大写金额(')) {
          const text = elementText.match(/大写金额\(\<span[^>]+"[^<]+\>[^)]+\)/)?.[0];
          if (!text) continue;
          const value = getValueFun(tag === 'td' ? elementText : text);
          replaceValue(text, getAmountChinese(value));
          continue;
        }
        if (elementText.includes('数据字典(')) {
          const text = elementText.match(/数据字典\(\<span[^>]+"[^<]+\>[^)]+\)/)?.[0];
          if (!text) continue;
          const value = getValueFun(tag === 'td' ? elementText : text);
          const id = text.includes('</span>,') ? text.split('</span>,')[1].replace(')', '').replaceAll('"', '').replaceAll("'", '') : '';
          replaceValue(text, getDictionaryValue(value, id));
          continue;
        }
        if (elementText.includes('日期选择(')) {
          const text = elementText.match(/日期选择\(\<span[^>]+"[^<]+\>[^)]+\)/)?.[0];
          if (!text) continue;
          const value = getValueFun(tag === 'td' ? elementText : text);
          let format = text.includes('</span>,') ? text.split('</span>,')[1].replace(')', '') || '' : '';
          format = format.replaceAll('"', '').replaceAll("'", '');
          replaceValue(text, getDateValue(value, format));
          continue;
        }
        if (elementText.includes('&lt;img')) {
          const value = getValueFun(elementText);
          if (!value) {
            const cloneNode = element.cloneNode(true) as HTMLElement;
            const beginDom = cloneNode.innerHTML.substring(0, cloneNode.innerHTML.indexOf('&lt;img'));
            const endDom = cloneNode.innerHTML.substring(cloneNode.innerHTML.indexOf('&lt;/img&gt;') + 12);
            cloneNode.innerText = beginDom + endDom;
            replaceValue(elementText, cloneNode.outerHTML);
            continue;
          }
          replaceImage(element, value || '[]');
          continue;
        }
        if (elementText.includes('&lt;qrCode')) {
          const value = getValueFun(elementText);
          if (!value || !value.trim()) {
            const cloneNode = element.cloneNode(true) as HTMLElement;
            cloneNode.innerText = '';
            replaceValue(elementText, cloneNode.outerHTML);
            continue;
          }
          replaceQrCode(element, value);
          continue;
        }
        if (elementText.includes('&lt;barCode')) {
          const value = getValueFun(elementText);
          if (!value || !value.trim()) {
            replaceValue(elementText, '');
            continue;
          }
          replaceBarCode(element, value);
          continue;
        }
        if (tag === 'td') {
          const value = getValueFun(elementText);
          let spanText: any = elementText.match(/<span class="zhpt-print-tag-span.*?[^}]}.*?<\/span>/);
          if (spanText) {
            spanText = spanText[0];
            const fieldStr = spanText.match(/{.*}/g);
            if (fieldStr?.length) {
              const newVal = spanText.replace(fieldStr[0], value);
              replaceValue(spanText, newVal);
            }
          }
        }
      } else {
        if (elementText.includes('千位分隔符(')) {
          const data = elementText.match(/千位分隔符\((.*?)\)/);
          if (!data || isNaN(Number(data))) continue;
          const arr = data && data[1].split(',');
          const value = arr[0] ? arr[0] : '';
          if (isNaN(Number(value))) continue;
          const place = arr[1] ? arr[1] : 0;
          replaceValue(data[0], getThousands(value, place));
          continue;
        }
        if (elementText.includes('大写金额(')) {
          const arr = elementText.match(/大写金额\((.*?)\)/);
          if (!arr) continue;
          const text = arr[0];
          const value = arr[1] || '';
          if (!value || isNaN(Number(value))) continue;
          replaceValue(text, getAmountChinese(value));
          continue;
        }
        if (elementText.includes('&lt;qrCode')) {
          const value = elementText.match(/&gt;(.*)&lt;/)?.[1];
          if (!value) continue;
          replaceQrCode(element, value);
          continue;
        }
        if (elementText.includes('&lt;barCode')) {
          const value = elementText.match(/&gt;(.*)&lt;/)?.[1];
          if (!value) continue;
          replaceBarCode(element, value);
          continue;
        }
        if (elementText.includes('&lt;img')) {
          const value = elementText.match(/&gt;(http.*)&lt;/)?.[1];
          if (!value) continue;
          replaceImage(element, JSON.stringify([{ url: value }]));
        }
      }
    }
  }

  function replaceCommonValue() {
    const list: any[] = renderState.printTemplate.match(/<span class="zhpt-print-tag-span.*?[^}]}.*?<\/span>/g) || [];
    for (let i = 0; i < list.length; i++) {
      if (list[i].includes('{') && list[i].includes('data-tag')) {
        const value = getValue(list[i]);
        let spanText: any = list[i].match(/<span class="zhpt-print-tag-span.*?[^}]}.*?<\/span>/);
        if (spanText?.length) {
          spanText = spanText[0];
          const fieldStr = spanText.match(/{.*}/g);
          if (fieldStr?.length) {
            const newStr = spanText.replace(fieldStr[0], value);
            replaceValue(spanText, newStr);
          }
        }
      }
    }
  }

  function replaceOther() {
    const list: any[] = renderState.printTemplate.match(/大写金额\((.*?)\)/g) || [];
    for (const element of list) {
      const value = element.match(/大写金额\((.*?)\)/)?.[1];
      if (value === undefined || isNaN(Number(value))) continue;
      replaceValue(element, getAmountChinese(value));
    }
    const listThousands: any[] = renderState.printTemplate.match(/千位分隔符\((.*?)\)/g) || [];
    for (const element of listThousands) {
      const data = element.match(/千位分隔符\((.*?)\)/);
      if (!data) continue;
      const arr = data[1].split(',');
      const value = arr[0] ? arr[0] : '';
      if (isNaN(Number(value))) continue;
      const place = arr[1] ? arr[1] : 0;
      replaceValue(element, getThousands(value, place));
    }
  }

  function replaceTable(dom: HTMLElement, jump: boolean) {
    const list = dom.querySelectorAll('table');
    for (let i = 0; i < list.length; i++) {
      const table = list[i];
      const tdMode = table.parentElement?.tagName === 'TD';
      if ((tdMode && jump === false) || jump) {
        const tableWrap = document.createElement('table');
        const tableHead = tableWrap.appendChild(document.createElement('thead'));
        const tableBody = tableWrap.appendChild(document.createElement('tbody'));
        const tableKey = getTableKey(table);
        const data = renderState.data[tableKey] || '';
        if (data && Array.isArray(data)) {
          const tableSize = data.length;
          const cloneTable = table.cloneNode(true) as HTMLElement;
          const tableHeadTrs = cloneTable.querySelector('thead')?.querySelectorAll('tr');
          if (tableHeadTrs) Array.from(tableHeadTrs).forEach(tr => tableHead.appendChild(tr));
          for (let index = 0; index < tableSize; index++) {
            createTr(table, tableKey, index, index !== 0, tableBody);
          }
        } else {
          const cloneTable = table.cloneNode(true) as HTMLElement;
          const tableHeadTrs = cloneTable.querySelector('thead')?.querySelectorAll('tr');
          if (tableHeadTrs) Array.from(tableHeadTrs).forEach(tr => tableHead.appendChild(tr));
          createTr(table, 'headTable', '', false, tableBody);
        }
        replaceValue(table.innerHTML, tableWrap.innerHTML);
        handleReplaceValue(tableWrap, 'td');
      }
    }
  }

  function createTr(table: Element, tableKey: string, index: any, removeTitleTr: boolean, tableBody: HTMLElement) {
    const cloneTable = table.cloneNode(true) as HTMLElement;
    const tableBodyTrs = cloneTable.querySelector('tbody')?.querySelectorAll('tr');
    if (!tableBodyTrs) return;
    Array.from(tableBodyTrs).forEach(tr => {
      (tr as HTMLElement).style.height = '17px';
      if (tr.innerText.trim() === '') {
        tableBody.appendChild(tr);
        return;
      }
      if (removeTitleTr && !tr.innerHTML.includes('{')) return;
      const tds = tr.querySelectorAll('td');
      Array.from(tds).forEach(td => {
        if (td.innerHTML.includes('{')) td.setAttribute('tableKey', `${tableKey}.${index}`);
      });
      tableBody.appendChild(tr);
    });
  }

  function getTableKey(dom: Element) {
    const tdDoms = dom.querySelectorAll('span');
    for (let tdDom of tdDoms as any) {
      let dataTag = tdDom.getAttribute('data-tag');
      if (['thousands', 'isAmountChinese', 'zhptDictionary', 'zhptDate'].includes(dataTag)) {
        tdDom = tdDom.querySelector('span');
        dataTag = tdDom && tdDom.getAttribute('data-tag');
      }
      if (dataTag) return dataTag.split('.')[0];
    }
    return '';
  }

  function getValue(text: string) {
    const info = text.match(/data-tag="([^"]*)"/);
    if (!info) return '';
    const dataTag = info[1].split('.')[0];
    const field = text.match(/{([^}]*)}/)?.[1];
    if (!field) return '';
    if (dataTag === 'headTable') return renderState.data[field] || '';
    const data = renderState.data[dataTag] || '';
    if (!data) return '';
    let val = '';
    for (const item of data) {
      val += (item[field] || '') + '-';
    }
    return val;
  }

  function getTdValue(text: string) {
    const info = text.match(/tablekey="([^"]*)"/);
    if (!info) return '';
    const dataTag = info[1].split('.')[0];
    const index = info[1].split('.')[1];
    const spanText: any = text.match(/<span class="zhpt-print-tag-span.*?[^}]}.*?<\/span>/);
    if (!spanText) return '';
    const field = spanText[0].match(/{([^}]*)}/)?.[1];
    if (!field) return '';
    if (dataTag === 'headTable') return renderState.data[field] || '';
    const data = renderState.data[dataTag] || '';
    if (!data || !Array.isArray(data)) return '';
    const row = data[index];
    if (!row) return '';
    return row[field] || '';
  }

  function replaceImage(dom: Element, value: string) {
    const list = JSON.parse(value || '[]');
    if (!list.length) return;
    let template = '';
    const width = getWidthHeight(dom.innerHTML);
    const height = getWidthHeight(dom.innerHTML, 'height');
    for (const element of list) {
      if (element.url) {
        const url = !element.url.includes('http') && element.url.indexOf('data:image/png;base64') < 0 ? apiUrl.value + element.url : element.url;
        template += `<img style="width:${width}px;height:${height}px;display:inline-block;" src='${url}'/>`;
      }
    }
    const replaceDom = dom.cloneNode(true) as HTMLElement;
    const beginDom = replaceDom.innerHTML.substring(0, replaceDom.innerHTML.indexOf('&lt;img'));
    const endDom = replaceDom.innerHTML.substring(replaceDom.innerHTML.indexOf('&lt;/img&gt;') + 12);
    replaceDom.innerHTML = beginDom + template + endDom;
    replaceValue(dom.innerHTML, replaceDom.innerHTML);
  }

  function replaceQrCode(dom: Element, value: string) {
    const imgRegular = /&lt;qrCode(\S|\s)*?&lt;\/qrCode&gt;/g;
    const imgList = dom.innerHTML.match(imgRegular);
    if (imgList && imgList.length) {
      for (const item of imgList) {
        const width = getWidthHeight(item);
        const height = getWidthHeight(item, 'height');
        const id = buildBitUUID();
        renderState.qrList.push({ replaceStr: item, width, height, qrcodeId: `qrcode${id}`, value });
        const template = `<img style="width:${width}px;height:${height}px;display:inline-block;" id='qrcode${id}'/>`;
        replaceValue(dom.innerHTML, template);
      }
    }
  }

  function replaceBarCode(dom: Element, value: string) {
    const imgRegular = /&lt;barCode(\S|\s)*?&lt;\/barCode&gt;/g;
    const imgList = dom.innerHTML.match(imgRegular);
    if (imgList && imgList.length) {
      for (const item of imgList) {
        const width = getWidthHeight(item);
        const height = getWidthHeight(item, 'height');
        const id = buildBitUUID();
        renderState.barList.push({ replaceStr: item, width, height, barcodeId: `barcode${id}`, value });
        const template = `<img style="width:${width}px;height:${height}px;display:inline-block;" id='barcode${id}'/>`;
        replaceValue(dom.innerHTML, template);
      }
    }
  }

  function replaceBar() {
    if (!renderState.barList.length) return;
    for (const element of renderState.barList) {
      getJsBarcode(element.value, `#${element.barcodeId}`, element.width, element.height);
    }
  }

  function replaceQr() {
    if (!renderState.qrList.length) return;
    for (const element of renderState.qrList) {
      getJsQrcode(element.value, element.qrcodeId, element.width);
    }
  }

  function getJsBarcode(value: string, id: string, width: number, height: number) {
    if (!value) return;
    JsBarcode(id, value, {
      format: 'code128',
      width: width || 4,
      height: height || 80,
      displayValue: false,
      margin: 5,
    });
  }

  async function getJsQrcode(value: string, id: string, width: number) {
    if (!value) return;
    const url = await toDataURL(value, { margin: 0, width });
    document.getElementById(id)?.setAttribute('src', url);
  }

  function replaceValue(key: string, value: string) {
    renderState.printTemplate = renderState.printTemplate.replace(key, value);
  }

  function getThousands(value: any, place: any) {
    if (!value && value !== 0) return '';
    place = place ? place : getPlace(value);
    value = Number(value).toFixed(place);
    const numArr = value.toString().split('.');
    numArr[0] = numArr[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    numArr[1] = numArr[1] ? numArr[1].toString().substring(0, place) : '';
    return numArr[1] ? numArr.join('.') : numArr[0];
  }

  function getPlace(value: any) {
    if (!value || value.toString().indexOf('.') === -1) return 0;
    const index = value.toString().indexOf('.') + 1;
    return value.toString().length - index;
  }

  function replaceSysValue() {
    const recordList = renderState.recordList;
    const systemPrinter = `${getUserInfo.value.userName || ''}/${getUserInfo.value.userAccount || ''}`;
    const systemPrintTime = dayjs(new Date().getTime()).format('YYYY-MM-DD HH:mm:ss');
    let systemApprovalContent = '';
    if (recordList.length) {
      systemApprovalContent +=
        '<table style="border-collapse: collapse;table-layout: fixed; width: 100%;" border="1" data-mce-style="border-collapse: collapse; width: 100%;"><tbody><tr><td style="width:20%;" data-mce-style="width: 20%;">节点名称</td><td style="width:20%;" data-mce-style="width: 20%;">操作人员</td><td style="width:20%;" data-mce-style="width: 20%;">操作时间</td><td style="width:20%;" data-mce-style="width: 20%;">执行动作</td><td style="width: 20%;" data-mce-style="width: 20%;">备注</td><td style="width: 100px" data-mce-style="width: 100px;">签名</td></tr>';
      let content = '';
      for (const record of recordList) {
        content += `<tr><td style="width: 20%;" data-mce-style="width: 20%;"><span class="zhpt-print-tag-span zhpt-tiny-color--common" contenteditable="false">${record.nodeName || ''}</span></td><td style="width: 20%;" data-mce-style="width: 20%;"><span class="zhpt-print-tag-span zhpt-tiny-color--common" contenteditable="false">${record.userName || ''}</span></td><td style="width: 20%;" data-mce-style="width: 20%;"><span class="zhpt-print-tag-span zhpt-tiny-color--common" contenteditable="false">${dayjs(record.handleTime).format('YYYY-MM-DD HH:mm:ss')}</span></td><td style="width: 20%;" data-mce-style="width: 20%;"><span class="zhpt-print-tag-span zhpt-tiny-color--common" contenteditable="false">${getHandleName(record.handleStatus)}</span></td><td style="width: 20%;" data-mce-style="width: 20%;"><span class="zhpt-print-tag-span zhpt-tiny-color--common" contenteditable="false">${record.handleOpinion || ''}</span></td><td style="width: 100px" data-mce-style="width: 20%;"><span class="zhpt-print-tag-span zhpt-tiny-color--common" contenteditable="false">${record.signImg ? `<img src=${record.signImg} width="100px"/>` : ''}</span></td></tr>`;
      }
      systemApprovalContent += content;
      systemApprovalContent += '</tbody></table>';
    }
    replaceValue('{systemPrinter}', systemPrinter);
    replaceValue('{systemPrintTime}', systemPrintTime);
    replaceValue('{systemApprovalContent}', systemApprovalContent);
  }

  function getHandleName(status: number) {
    const statusMap: Record<number, string> = {
      0: '退回',
      1: '通过',
      2: '驳回',
      3: '提交',
      4: '终止',
      5: '撤回',
      6: '加签',
      7: '转办',
      8: '委托',
      9: '提醒',
    };
    return statusMap[status] || '';
  }

  function getDictionaryValue(value: any, id: string) {
    if (!value || !id) return value || '';
    const list = getDicDataSelector(id);
    if (!list.length) return value || '';
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        const txt: string[] = [];
        list.forEach(item => {
          parsed.forEach(val => {
            if (item.id === val) txt.push(item.fullName);
          });
        });
        return txt.join(',');
      }
    } catch (error) {
      // ignore json parse error, fallback below
    }
    const target = list.find(item => item.id === value);
    return target ? target.fullName : value;
  }

  function getDicDataSelector(id: string) {
    if (!id) return [];
    const list = baseStore.getDicList || [];
    const arr = list.filter((item: any) => item.id === id || item.enCode === id);
    if (!arr.length) return [];
    const data = arr[0];
    if (!data.isTree) return data.dictionaryList || [];
    const rowData: any[] = [];
    const findData = (dicList: any[]) => {
      dicList.forEach(e => {
        rowData.push(e);
        if (e.children && e.children.length) findData(e.children);
      });
    };
    findData(data.dictionaryList || []);
    return rowData;
  }

  function getDateValue(value: any, format: string) {
    if (!value) return '';
    return dayjs(value).format(getDateFormat(format) || 'YYYY-MM-DD HH:mm:ss');
  }

  function getWidthHeight(str: string, type: 'height' | 'width' = 'width') {
    const code = str.match(/[0-9]+/g);
    if (!code || !code.length) return type === 'width' ? 100 : 100;
    const value = Number(code[0]);
    if (!value) return type === 'width' ? 100 : 100;
    return value;
  }
</script>

<style lang="less" scoped>
    .processing-form {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: #fff;
    padding: 16px 16px 0;

    .processing-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
      flex-wrap: wrap;
      row-gap: 12px;

      .template-name {
        font-size: 14px;
        color: #4b5d7c;
      }
    }

    .processing-content {
      flex: 1 1 auto;
      min-height: 0;
      background: #f6f8fb;
      border: 1px solid #e5e9f2;
      border-radius: 12px 12px 0 0;
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      min-height: 1050px;
      .ant-spin-nested-loading,
      .ant-spin-container {
        height: 100%;
      }

      .preview-body {
        flex: 1;
        background: #fff;
        min-height: 0;
        height: 100%;
        padding: 32px 36px;
        overflow: auto;
      }

      .empty-wrapper {
        height: 100%;
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #fff;
      }
    }
  }
</style>
