<template>
  <a-col
    :class="[...(getConfig.className || []), getConfig.layout === 'colFormItem' ? 'ant-col-item' : '']"
    :span="getConfig.span"
    v-if="!getConfig.noShow && (!getConfig.visibility || (Array.isArray(getConfig.visibility) && getConfig.visibility.includes('pc')))">
    <template v-if="getConfig.layout === 'colFormItem'">
      <template v-if="getConfig.zhptKey === 'divider'">
        <zhpt-divider :contentPosition="item.contentPosition" :content="item.content" />
      </template>
      <template v-else>
        <a-form-item :name="item.__vModel__" :labelCol="getLabelCol">
          <template #label v-if="getConfig.showLabel">
            {{ getConfig.label ? getConfig.label + (formConf.labelSuffix || '') : '' }}
            <BasicHelp :text="getConfig.tipLabel" v-if="getConfig.label && getConfig.tipLabel" />
          </template>
          <template v-if="getConfig.zhptKey === 'text'">
            <zhpt-text :content="item.content" :textStyle="item.textStyle" />
          </template>
          <template v-else-if="getConfig.zhptKey === 'link'">
            <zhpt-link :content="item.content" :href="item.href" :target="item.target" :textStyle="item.textStyle" />
          </template>
          <template v-else-if="getConfig.zhptKey === 'alert'">
            <zhpt-alert
              :title="item.title"
              :type="item.type"
              :closable="item.closable"
              :showIcon="item.showIcon"
              :description="item.description"
              :closeText="item.closeText" />
          </template>
          <template v-else-if="getConfig.zhptKey === 'groupTitle'">
            <zhpt-group-title :content="item.content" :contentPosition="item.contentPosition" :helpMessage="item.helpMessage" />
          </template>
          <template v-else-if="getConfig.zhptKey === 'button'">
            <zhpt-button :align="item.align" :buttonText="item.buttonText" :type="item.type" :disabled="item.disabled" />
          </template>
          <template v-else-if="getConfig.zhptKey === 'uploadFile'">
            <zhpt-upload-file v-model:value="getConfig.defaultValue" detailed disabled />
          </template>
          <template v-else-if="getConfig.zhptKey === 'uploadImg'">
            <zhpt-upload-img v-model:value="getConfig.defaultValue" detailed disabled />
          </template>
          <template v-else-if="getConfig.zhptKey === 'colorPicker'">
            <zhpt-color-picker v-model:value="getConfig.defaultValue" :showAlpha="item.showAlpha" :colorFormat="item.colorFormat" disabled />
          </template>
          <template v-else-if="getConfig.zhptKey === 'rate'">
            <zhpt-rate v-model:value="getConfig.defaultValue" :count="item.count" :allowHalf="item.allowHalf" disabled />
          </template>
          <template v-else-if="getConfig.zhptKey === 'slider'">
            <zhpt-slider v-model:value="getConfig.defaultValue" :min="item.min" :max="item.max" :step="item.step" disabled />
          </template>
          <template v-else-if="getConfig.zhptKey === 'editor'">
            <div v-html="getConfig.defaultValue"></div>
          </template>
          <template v-else-if="getConfig.zhptKey === 'relationForm'">
            <p class="link-text" @click="toDetail(item)">{{ item.name }}</p>
          </template>
          <template v-else-if="getConfig.zhptKey === 'referenceFormTable'">
            <zhpt-reference-form-table
              v-model:value="getConfig.defaultValue"
              :config="item"
              :modelId="item.modelId"
              :formData="formData"
              :pageSize="item.pageSize"
              :showPagination="item.showPagination"
              :showAction="false"
              :enableAdd="false"
              :enableImport="false"
              :enableExport="false"
              :enableView="item.enableView"
              :enableEdit="false"
              :enableDelete="false"
              :relationConfig="item.relationConfig"
              disabled />
          </template>
          <template v-else-if="getConfig.zhptKey === 'popupSelect'">
            <p>{{ item.name }}</p>
          </template>
          <template v-else-if="getConfig.zhptKey === 'barcode'">
            <zhpt-barcode
              :format="item.format"
              :lineColor="item.lineColor"
              :background="item.background"
              :width="item.width"
              :height="item.height"
              :staticText="item.staticText"
              :dataType="item.dataType"
              :relationField="item.relationField + '_id'"
              :formData="formData" />
          </template>
          <template v-else-if="getConfig.zhptKey === 'qrcode'">
            <zhpt-qrcode
              :format="item.format"
              :colorLight="item.colorLight"
              :colorDark="item.colorDark"
              :width="item.width"
              :staticText="item.staticText"
              :dataType="item.dataType"
              :relationField="item.relationField + '_id'"
              :formData="formData" />
          </template>
          <template v-else-if="getConfig.zhptKey === 'inputNumber'">
            <zhpt-input-number
              v-model:value="getConfig.defaultValue"
              :precision="item.precision"
              :addonBefore="item.addonBefore"
              :addonAfter="item.addonAfter"
              :thousands="item.thousands"
              :isAmountChinese="item.isAmountChinese"
              disabled
              :detailed="!showDetailComponent(getConfig)" />
          </template>
          <template v-else-if="getConfig.zhptKey === 'calculate'">
            <zhpt-calculate
              :expression="item.expression"
              :isStorage="item.isStorage"
              :formData="formData"
              :precision="item.precision"
              :thousands="item.thousands"
              :isAmountChinese="item.isAmountChinese"
              detailed />
          </template>
          <template v-else-if="getConfig.zhptKey === 'location'">
            <zhpt-location v-model:value="getConfig.defaultValue" :enableLocationScope="item.enableLocationScope" detailed />
          </template>
          <template v-else-if="getConfig.zhptKey === 'sign'">
            <zhpt-sign v-model:value="getConfig.defaultValue" detailed />
          </template>
          <template v-else-if="getConfig.zhptKey === 'signature'">
            <zhpt-signature v-model:value="getConfig.defaultValue" detailed />
          </template>
          <template v-else-if="getConfig.zhptKey === 'iframe'">
            <zhpt-iframe
              :href="item.href"
              :height="item.height"
              :borderType="item.borderType"
              :borderColor="item.borderColor"
              :borderWidth="item.borderWidth" />
          </template>
          <template v-else-if="getConfig.zhptKey === 'input'">
            <zhpt-input
              v-model:value="getConfig.defaultValue"
              :addonBefore="item.addonBefore"
              :addonAfter="item.addonAfter"
              :useMask="item.useMask"
              :maskConfig="item.maskConfig"
              :detailed="!showDetailComponent(getConfig)"
              disabled />
          </template>
          <template v-else-if="getConfig.zhptKey === 'photoInfo'">
            <div class="photo-info-detail" style="display: flex; flex-direction: column; align-items: center;">
              <!-- 照片展示 -->
              <div class="photo-area" :style="{ width: item.imageWidth + 'px', height: item.imageHeight + 'px', border: '1px solid #d9d9d9', overflow: 'hidden' }">
                <img
                  v-if="getPhotoUrlSync(item.__vModel__)"
                  :src="getPhotoUrlSync(item.__vModel__)"
                  :style="{ width: '100%', height: '100%', objectFit: 'cover' }"
                  alt="照片"
                />
                <div v-else :style="{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fafafa' }">
                  <span style="color: #d9d9d9; font-size: 14px;">{{ getConfig.defaultValue ? '加载中...' : '暂无照片' }}</span>
                </div>
              </div>
              <!-- 信息展示 -->
              <div v-if="item.infoLabel" style="margin-top: 8px; font-weight: bold;">{{ item.infoLabel }}</div>
              <div v-if="item.infoFields && item.infoFields.length > 0" style="margin-top: 8px;">
                <div v-for="(field, index) in item.infoFields" :key="index" style="margin-bottom: 4px;">
                  <span style="color: #666;">{{ field.label }}:</span>
                  <span style="margin-left: 8px;">{{ formData?.[field.field] || '-' }}</span>
                </div>
              </div>
            </div>
          </template>
          <template v-else>
            <p v-if="getConfig.zhptKey === 'photoInfo'" style="color: red;">DEBUG: photoInfo 组件应该在这里，但走到了 else 分支！zhptKey={{ getConfig.zhptKey }}</p>
            <p v-else>{{ getValue(item.__config__?.defaultValue || '') }}</p>
          </template>
        </a-form-item>
      </template>
    </template>
    <template v-else>
      <template v-if="getConfig.zhptKey === 'card'">
        <a-card :hoverable="item.shadow === 'hover'" :size="formConf.size">
          <template #title v-if="item.header">{{ item.header }}<BasicHelp :text="getConfig.tipLabel" v-if="getConfig.tipLabel" /></template>
          <a-row>
            <Item v-for="(childItem, childIndex) in getConfig.children" v-bind="getBindValue" :key="childIndex" :item="childItem" @toDetail="toDetail" />
          </a-row>
        </a-card>
      </template>
      <a-row v-if="getConfig.zhptKey === 'row'">
        <Item v-for="(childItem, childIndex) in getConfig.children" v-bind="getBindValue" :key="childIndex" :item="childItem" @toDetail="toDetail" />
      </a-row>
      <template v-if="getConfig.zhptKey === 'tab'">
        <a-tabs :type="item.type" :tabPosition="item.tabPosition" :size="formConf.size" v-model:activeKey="getConfig.active">
          <a-tab-pane v-for="pane in getConfig.children" :key="pane.name" :tab="pane.title">
            <a-row>
              <Item
                v-for="(childItem, childIndex) in pane.__config__.children"
                v-bind="getBindValue"
                :key="childIndex"
                :item="childItem"
                @toDetail="toDetail" />
            </a-row>
          </a-tab-pane>
        </a-tabs>
      </template>
      <template v-if="getConfig.zhptKey === 'steps'">
        <a-steps :size="formConf.size" v-model:current="getConfig.active" :type="item.simple ? 'navigation' : 'default'" :status="item.processStatus">
          <a-step v-for="step in getConfig.children" :key="step.name" :title="step.title">
            <template #icon v-if="step.icon">
              <span :class="step.icon + ' custom-icon'"></span>
            </template>
          </a-step>
        </a-steps>
        <a-row v-for="(step, stepIndex) in getConfig.children" :key="step.name" class="!pt-12px w-full" v-show="getConfig.active === stepIndex">
          <Item v-for="(childItem, childIndex) in step.__config__.children" v-bind="getBindValue" :key="childIndex" :item="childItem" @toDetail="toDetail" />
        </a-row>
      </template>
      <template v-if="getConfig.zhptKey === 'collapse'">
        <IconCollapse :ghost="item.ghost" :expandIconPosition="item.expandIconPosition" :accordion="item.accordion" v-model:activeKey="getConfig.active">
          <a-collapse-panel v-for="pane in getConfig.children" :key="pane.name" :header="pane.title">
            <a-row>
              <Item
                v-for="(childItem, childIndex) in pane.__config__.children"
                v-bind="getBindValue"
                :key="childIndex"
                :item="childItem"
                @toDetail="toDetail" />
            </a-row>
          </a-collapse-panel>
        </IconCollapse>
      </template>
      <template v-if="getConfig.zhptKey === 'table' && !getConfig.noShow">
        <div class="zhpt-child-list" v-if="item.layoutType === 'list'">
          <IconCollapse expandIconPosition="right" :bordered="false" class="outer-collapse" v-model:activeKey="outerActiveKey">
            <a-collapse-panel forceRender>
              <template #header>
                <span class="min-h-22px inline-block">{{ getConfig.showTitle ? getConfig.label : '' }}</span>
                <BasicHelp :text="getConfig.tipLabel" v-if="getConfig.showTitle && getConfig.label && getConfig.tipLabel" />
              </template>
              <IconCollapse :bordered="false" v-model:activeKey="innerActiveKey">
                <template #expandIcon="{ isActive }">
                  <CaretRightOutlined :rotate="isActive ? 90 : 0" />
                </template>
                <a-collapse-panel v-for="(record, index) in getDefaultValue" :key="record.zhptId" forceRender>
                  <template #header>
                    <span class="min-h-22px inline-block">{{ getConfig.showTitle ? getConfig.label : '' }}({{ index + 1 }})</span>
                  </template>
                  <a-row :gutter="formConf.formStyle ? 0 : formConf.gutter">
                    <a-col :span="column.__config__.span" v-for="column in getColumns" :key="column.__config__.formId">
                      <a-form-item :labelCol="column.labelCol">
                        <template #label v-if="column.__config__.showLabel">
                          {{ column.__config__.label ? column.__config__.label + (column.__config__.labelSuffix || '') : '' }}
                          <BasicHelp :text="column.__config__.tipLabel" v-if="column.__config__.label && column.__config__.tipLabel" />
                        </template>
                        <template v-if="column.__config__?.zhptKey === 'uploadFile'">
                          <zhpt-upload-file v-model:value="record[column.dataIndex]" detailed disabled />
                        </template>
                        <template v-else-if="column.__config__?.zhptKey === 'uploadImg'">
                          <zhpt-upload-img v-model:value="record[column.dataIndex]" detailed disabled />
                        </template>
                        <template v-else-if="column.__config__?.zhptKey === 'colorPicker'">
                          <zhpt-color-picker
                            v-model:value="record[column.dataIndex]"
                            :showAlpha="column.showAlpha"
                            :colorFormat="column.colorFormat"
                            disabled />
                        </template>
                        <template v-else-if="column.__config__?.zhptKey === 'rate'">
                          <zhpt-rate v-model:value="record[column.dataIndex]" :count="column.count" :allowHalf="column.allowHalf" disabled />
                        </template>
                        <template v-else-if="column.__config__?.zhptKey === 'slider'">
                          <zhpt-slider v-model:value="record[column.dataIndex]" :min="column.min" :max="column.max" :step="column.step" disabled />
                        </template>
                        <template v-else-if="column.__config__?.zhptKey === 'relationForm'">
                          <p class="link-text" @click="toTableDetail(column, record[column.dataIndex + '_id'])">{{ record[column.dataIndex] }}</p>
                        </template>
                        <template v-else-if="['relationFormAttr', 'popupAttr'].includes(column.__config__?.zhptKey)">
                          <p v-if="!record[column.dataIndex]">{{ record[column.relationField.split('_zhptTable_')[0] + '_' + column.showField] }}</p>
                          <p v-else>{{ record[column.dataIndex] }}</p>
                        </template>
                        <template v-else-if="column.__config__?.zhptKey === 'inputNumber'">
                          <zhpt-input-number
                            v-model:value="record[column.dataIndex]"
                            :precision="column.precision"
                            :addonBefore="column.addonBefore"
                            :addonAfter="column.addonAfter"
                            :thousands="column.thousands"
                            :isAmountChinese="column.isAmountChinese"
                            disabled
                            :detailed="!showDetailComponent(column.__config__)" />
                        </template>
                        <template v-else-if="column.__config__?.zhptKey === 'calculate'">
                          <zhpt-calculate
                            :rowIndex="index"
                            :expression="column.expression"
                            :isStorage="column.isStorage"
                            :formData="formData"
                            :precision="column.precision"
                            :thousands="column.thousands"
                            :isAmountChinese="column.isAmountChinese"
                            detailed />
                        </template>
                        <template v-else-if="column.__config__?.zhptKey === 'location'">
                          <zhpt-location v-model:value="record[column.dataIndex]" :enableLocationScope="column.enableLocationScope" detailed />
                        </template>
                        <template v-else-if="column.__config__?.zhptKey === 'sign'">
                          <zhpt-sign v-model:value="record[column.dataIndex]" detailed />
                        </template>
                        <template v-else-if="column.__config__?.zhptKey === 'signature'">
                          <zhpt-signature v-model:value="record[column.dataIndex]" detailed />
                        </template>
                        <template v-else-if="column.__config__?.zhptKey === 'input'">
                          <zhpt-input
                            v-model:value="record[column.dataIndex]"
                            :addonBefore="column.addonBefore"
                            :addonAfter="column.addonAfter"
                            :useMask="column.useMask"
                            :maskConfig="column.maskConfig"
                            :detailed="!showDetailComponent(column.__config__)"
                            disabled />
                        </template>
                        <template v-else>
                          <p>{{ getValue(record[column.dataIndex]) }}</p>
                        </template>
                      </a-form-item>
                    </a-col>
                  </a-row>
                </a-collapse-panel>
                <a-collapse-panel key="summary" v-if="getDefaultValue.length && item.showSummary">
                  <template #header>
                    <span class="min-h-22px inline-block">合计</span>
                  </template>
                  <a-row :gutter="formConf.formStyle ? 0 : formConf.gutter">
                    <template v-for="(column, cIndex) in getColumns" :key="column.__config__.formId">
                      <a-col :span="column.__config__.span" v-if="column.dataIndex && item.summaryField.includes(column.dataIndex)">
                        <a-form-item :labelCol="column.labelCol">
                          <template #label v-if="column.__config__.showLabel">
                            {{ column.__config__.label ? column.__config__.label + (column.__config__.labelSuffix || '') : '' }}
                            <BasicHelp :text="column.__config__.tipLabel" v-if="column.__config__.label && column.__config__.tipLabel" />
                          </template>
                          <ZhptInputNumber :value="getColumnSum[cIndex]" disabled detailed :style="column.style" />
                        </a-form-item>
                      </a-col>
                    </template>
                  </a-row>
                </a-collapse-panel>
              </IconCollapse>
            </a-collapse-panel>
          </IconCollapse>
        </div>
        <a-form-item v-else>
          <ZhptGroupTitle :content="getConfig.label" v-if="getConfig.showTitle && getConfig.label" :helpMessage="getConfig.tipLabel" :bordered="false" />
          <a-table
            :data-source="item.__config__.defaultValue"
            :columns="getColumns"
            size="small"
            :pagination="false"
            :scroll="{ x: 'max-content' }"
            :bordered="formConf.formStyle === 'word-form' || !!getConfig?.complexHeaderList?.length">
            <template #headerCell="{ column }">
              {{ column.title }}
              <BasicHelp v-if="column.title && column.__config__?.tipLabel" :text="column.__config__.tipLabel" />
            </template>
            <template #bodyCell="{ column, record, index }">
              <template v-if="column.key === 'index'">{{ index + 1 }}</template>
              <template v-else-if="column.__config__?.zhptKey === 'uploadFile'">
                <zhpt-upload-file v-model:value="record[column.dataIndex]" detailed disabled />
              </template>
              <template v-else-if="column.__config__?.zhptKey === 'uploadImg'">
                <zhpt-upload-img v-model:value="record[column.dataIndex]" detailed disabled />
              </template>
              <template v-else-if="column.__config__?.zhptKey === 'colorPicker'">
                <zhpt-color-picker v-model:value="record[column.dataIndex]" :showAlpha="column.showAlpha" :colorFormat="column.colorFormat" disabled />
              </template>
              <template v-else-if="column.__config__?.zhptKey === 'rate'">
                <zhpt-rate v-model:value="record[column.dataIndex]" :count="column.count" :allowHalf="column.allowHalf" disabled />
              </template>
              <template v-else-if="column.__config__?.zhptKey === 'slider'">
                <zhpt-slider v-model:value="record[column.dataIndex]" :min="column.min" :max="column.max" :step="column.step" disabled />
              </template>
              <template v-else-if="column.__config__?.zhptKey === 'relationForm'">
                <p class="link-text" @click="toTableDetail(column, record[column.dataIndex + '_id'])">{{ record[column.dataIndex] }}</p>
              </template>
              <template v-else-if="['relationFormAttr', 'popupAttr'].includes(column.__config__?.zhptKey)">
                <p v-if="!record[column.dataIndex]">{{ record[column.relationField.split('_zhptTable_')[0] + '_' + column.showField] }}</p>
                <p v-else>{{ record[column.dataIndex] }}</p>
              </template>
              <template v-else-if="column.__config__?.zhptKey === 'inputNumber'">
                <zhpt-input-number
                  v-model:value="record[column.dataIndex]"
                  :precision="column.precision"
                  :addonBefore="column.addonBefore"
                  :addonAfter="column.addonAfter"
                  :thousands="column.thousands"
                  :isAmountChinese="column.isAmountChinese"
                  disabled
                  :detailed="!showDetailComponent(column.__config__)" />
              </template>
              <template v-else-if="column.__config__?.zhptKey === 'calculate'">
                <zhpt-calculate
                  :rowIndex="index"
                  :expression="column.expression"
                  :isStorage="column.isStorage"
                  :formData="formData"
                  :precision="column.precision"
                  :thousands="column.thousands"
                  :isAmountChinese="column.isAmountChinese"
                  detailed />
              </template>
              <template v-else-if="column.__config__?.zhptKey === 'location'">
                <zhpt-location v-model:value="record[column.dataIndex]" :enableLocationScope="column.enableLocationScope" detailed />
              </template>
              <template v-else-if="column.__config__?.zhptKey === 'sign'">
                <zhpt-sign v-model:value="record[column.dataIndex]" detailed />
              </template>
              <template v-else-if="column.__config__?.zhptKey === 'signature'">
                <zhpt-signature v-model:value="record[column.dataIndex]" detailed />
              </template>
              <template v-else-if="column.__config__?.zhptKey === 'input'">
                <zhpt-input
                  v-model:value="record[column.dataIndex]"
                  :addonBefore="column.addonBefore"
                  :addonAfter="column.addonAfter"
                  :useMask="column.useMask"
                  :maskConfig="column.maskConfig"
                  :detailed="!showDetailComponent(column.__config__)"
                  disabled />
              </template>
              <template v-else>
                <p>{{ getValue(record[column.dataIndex]) }}</p>
              </template>
            </template>
            <template #summary v-if="item.__config__.defaultValue.length && item.showSummary">
              <a-table-summary fixed>
                <a-table-summary-row>
                  <a-table-summary-cell :index="0">合计</a-table-summary-cell>
                  <a-table-summary-cell v-for="(item, index) in getColumnSum" :key="index" :index="index + 1" :align="getSummaryCellAlign(index)">
                    {{ item }}
                  </a-table-summary-cell>
                </a-table-summary-row>
              </a-table-summary>
            </template>
          </a-table>
        </a-form-item>
      </template>
      <template v-if="getConfig.zhptKey === 'tableGrid'">
        <table
          class="table-grid-box"
          :style="{
            '--borderType': item.__config__.borderType,
            '--borderColor': item.__config__.borderColor,
            '--borderWidth': item.__config__.borderWidth + 'px',
          }">
          <tbody>
            <tr v-for="(tr, index) in getConfig.children" :key="index">
              <td
                v-for="(td, i) in tr.__config__.children"
                :key="i"
                :colspan="td.__config__.colspan"
                :rowspan="td.__config__.rowspan"
                v-show="!td.__config__.merged"
                :style="{
                  '--backgroundColor': td.__config__.backgroundColor,
                }">
                <Item
                  v-for="(childItem, childIndex) in td.__config__.children"
                  v-bind="getBindValue"
                  :key="childIndex"
                  :item="childItem"
                  @toDetail="toDetail" />
              </td>
            </tr>
          </tbody>
        </table>
      </template>
    </template>
  </a-col>
</template>

<script lang="ts" setup>
  import { computed, unref, reactive, toRefs, onMounted } from 'vue';
  import { omit } from 'lodash-es';
  import { IconCollapse } from '/@/components/Collapse';
  import { thousandsFormat } from '/@/utils/zhpt';
  import { useGlobSetting } from '/@/hooks/setting';
  import { CaretRightOutlined } from '@ant-design/icons-vue';
  import { buildUUID } from '/@/utils/uuid';
  import { ZhptReferenceFormTable } from '/@/components/Zhpt/ReferenceFormTable';

  const detailComponentKeys = ['input', 'inputNumber'];

  interface State {
    outerActiveKey: number[];
    innerActiveKey: string[];
    photoUrls: Record<string, string>;
  }

  defineOptions({ name: 'Item' });
  const props = defineProps({
    item: { type: Object, required: true },
    formConf: { type: Object, required: true },
    formData: { type: Object },
    loading: { type: Boolean, default: false },
  });
  const emit = defineEmits(['toDetail']);
  const state = reactive<State>({
    outerActiveKey: [0],
    innerActiveKey: [],
    photoUrls: {},
  });
  const { outerActiveKey, innerActiveKey, photoUrls } = toRefs(state);

  const getBindValue = computed(() => ({ ...omit(props, ['item']) }));
  const getConfig = computed(() => props.item.__config__);
  const getDefaultValue = computed(() => {
    let defaultValue = props.item.__config__.defaultValue;
    if (unref(getConfig).zhptKey === 'table') {
      defaultValue = defaultValue.map(o => ({ ...o, zhptId: buildUUID() }));
    } else {
      Array.isArray(defaultValue) && (defaultValue = defaultValue.join());
    }
    return defaultValue;
  });
  const getLabelCol = computed(() => {
    const globalLabelWidth = props.formConf.labelWidth;
    let labelCol = {};
    if (props.formConf.labelPosition !== 'top' && unref(getConfig).showLabel) {
      let labelWidth = (unref(getConfig).labelWidth || globalLabelWidth) + 'px';
      if (!unref(getConfig).showLabel) labelWidth = '0px';
      labelCol = { style: { width: labelWidth } };
    }
    return labelCol;
  });
  const getColumns = computed(() => {
    if (unref(getConfig).zhptKey !== 'table') return [];
    const noColumn = { width: 50, title: '序号', dataIndex: 'index', key: 'index', align: 'center', customRender: ({ index }) => index + 1, fixed: 'left' };
    const list = unref(getConfig)
      .children.filter(
        o => !o.__config__.noShow && (!o.__config__.visibility || (Array.isArray(o.__config__.visibility) && o.__config__.visibility.includes('pc'))),
      )
      .map(o => ({
        ...o,
        title: o.__config__?.label,
        dataIndex: o.__vModel__,
        width: o.__config__?.columnWidth || undefined,
        align: o.__config__.tableAlign || 'left',
        fixed: o.__config__.tableFixed == 'left' || o.__config__.tableFixed == 'right' ? o.__config__.tableFixed : false,
        ...(props.item.layoutType === 'list' ? { labelCol: getChildTableLabelCol(o.__config__) } : {}),
      }));
    let columnList = list;
    if (props.item.layoutType === 'list') return columnList;
    let complexHeaderList: any[] = props.item.__config__.complexHeaderList || [];
    if (complexHeaderList.length) {
      let childColumns: any[] = [];
      let firstChildColumns: string[] = [];
      for (let i = 0; i < complexHeaderList.length; i++) {
        const e = complexHeaderList[i];
        e.title = e.fullName;
        e.align = e.align;
        e.children = [];
        e.zhptKey = 'complexHeader';
        if (e.childColumns?.length) {
          childColumns.push(...e.childColumns);
          for (let k = 0; k < e.childColumns.length; k++) {
            const item = e.childColumns[k];
            for (let j = 0; j < list.length; j++) {
              const o = list[j];
              if (o.__vModel__ == item && o.__config__.tableFixed !== 'left' && o.__config__.tableFixed !== 'right') e.children.push({ ...o });
            }
          }
        }
        if (e.children.length) firstChildColumns.push(e.children[0].__vModel__);
      }
      complexHeaderList = complexHeaderList.filter(o => o.children.length);
      let newList: any[] = [];
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (!childColumns.includes(e.__vModel__) || e.__config__?.tableFixed === 'left' || e.__config__?.tableFixed === 'right') {
          newList.push(e);
        } else {
          if (firstChildColumns.includes(e.__vModel__)) {
            const item = complexHeaderList.find(o => o.childColumns.includes(e.__vModel__));
            newList.push(item);
          }
        }
      }
      columnList = newList;
    }
    let columns = [noColumn, ...columnList];
    const leftFixedList = columns.filter(o => o.fixed === 'left');
    const rightFixedList = columns.filter(o => o.fixed === 'right');
    const noFixedList = columns.filter(o => o.fixed !== 'left' && o.fixed !== 'right');
    return [...leftFixedList, ...noFixedList, ...rightFixedList];
  });
  const getSummaryColumn = computed(() => {
    let defaultColumns = unref(getColumns);
    let columns: any[] = [];
    for (let i = 0; i < defaultColumns.length; i++) {
      const e = defaultColumns[i];
      if (e.zhptKey === 'table' || e.zhptKey === 'complexHeader') {
        if (e.children?.length) columns.push(...e.children);
      } else {
        columns.push(e);
      }
      if (e.fixed && e.children?.length) {
        for (let j = 0; j < e.children.length; j++) {
          e.children[j].fixed = e.fixed;
        }
      }
    }
    return columns.filter(o => o?.key != 'index' && o?.key != 'action');
  });
  const getColumnSum = computed(() => {
    if (unref(getConfig).zhptKey !== 'table') return [];
    const list = unref(getSummaryColumn);
    const sums: any[] = [];
    const isSummary = key => props.item.summaryField.includes(key);
    const useThousands = key => list.some(o => o.__vModel__ === key && o.thousands);
    const tableData = list.filter(o => !o.__config__.noShow && (!o.__config__.visibility || o.__config__.visibility.includes('pc')));
    tableData.forEach((column, index) => {
      let sumVal = unref(getConfig).defaultValue.reduce((sum, d) => sum + getCmpValOfRow(d, column.__vModel__), 0);
      if (!isSummary(column.__vModel__)) sumVal = '';
      sumVal = Number.isNaN(sumVal) ? '' : sumVal;
      const realVal = sumVal && !Number.isInteger(sumVal) ? Number(sumVal).toFixed(2) : sumVal;
      sums[index] = useThousands(column.__vModel__) ? thousandsFormat(realVal) : realVal;
    });
    return sums;
  });

  function toDetail(item) {
    emit('toDetail', item);
  }
  function toTableDetail(item, value) {
    item.__config__.defaultValue = value;
    emit('toDetail', item);
  }
  function getValue(value) {
    return Array.isArray(value) ? value.join() : value;
  }
  function getCmpValOfRow(row, key) {
    const isSummary = key => props.item.summaryField.includes(key);
    if (!props.item.summaryField.length || !isSummary(key)) return 0;
    const target = row[key];
    if (!target) return 0;
    const data = isNaN(target) ? 0 : Number(target);
    return data;
  }
  function getSummaryCellAlign(index) {
    if (!unref(getSummaryColumn).length) return;
    return unref(getSummaryColumn)[index]?.align || 'left';
  }
  function getChildTableLabelCol(config) {
    const globalLabelWidth = props.formConf.labelWidth;
    let labelCol = {};
    if (props.formConf.labelPosition !== 'top' && config.showLabel) {
      let labelWidth = (config.labelWidth || globalLabelWidth) + 'px';
      if (!config.showLabel) labelWidth = '0px';
      labelCol = { style: { width: labelWidth } };
    }
    return labelCol;
  }
  // 平铺布局时设置默认展开
  function setActiveKey() {
    if (unref(getConfig).zhptKey !== 'table' || props.item.layoutType !== 'list') return;
    state.outerActiveKey = [0];
    state.innerActiveKey = [];
    if (!props.item.defaultExpandAll) return;
    state.innerActiveKey = ['summary'];
    if (!unref(getDefaultValue).length) return;
    for (let i = 0; i < unref(getDefaultValue).length; i++) {
      state.innerActiveKey.push(unref(getDefaultValue)[i].zhptId);
    }
  }

  function showDetailComponent(config) {
    if (!config) return false;
    return detailComponentKeys.includes(config.zhptKey) && !!config.detailComponent;
  }

  function getPhotoUrlSync(vModel) {
    const fileId = props.formData?.[vModel];
    if (!fileId) return '';
    // 如果已经缓存，直接返回
    if (photoUrls.value[vModel]) return photoUrls.value[vModel];
    // 如果是完整URL，直接返回并缓存
    if (String(fileId).startsWith('http')) {
      photoUrls.value[vModel] = fileId;
      return fileId;
    }
    // 异步获取文件信息
    fetchPhotoUrl(vModel, fileId);
    return '';
  }

  async function fetchPhotoUrl(vModel, fileId) {
    try {
      const { getUploadInfo } = await import('/@/api/common');
      const res: any = await getUploadInfo(fileId);
      if (res?.code === 200 && res.data) {
        const { path, filePath, fileName, url } = res.data;
        if (url) {
          photoUrls.value[vModel] = url.startsWith('http') ? url : `${useGlobSetting().apiUrl}${url}`;
        } else {
          const pathValue = filePath || path;
          if (pathValue && fileName) {
            const normalizedPath = pathValue.startsWith('/') ? pathValue.slice(1) : pathValue;
            photoUrls.value[vModel] = `/fileupload/${normalizedPath}${fileName}`;
          }
        }
      }
    } catch (error) {
      console.warn('[Item fetchPhotoUrl] 获取文件信息失败:', error);
    }
  }

  onMounted(() => {
    setActiveKey();
  });
</script>
