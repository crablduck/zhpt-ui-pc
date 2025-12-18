<template>
  <BasicPopup
    v-bind="$attrs"
    @register="registerPopup"
    :showBackIcon="!config.hideCancelBtn"
    :showCancelBtn="false"
    destroyOnClose
    :closeFunc="onClose"
    class="full-popup basic-flow-parser toolbar-wrap-mode">
    <template #title>
      <a-space :size="10">
        <div class="header-title">{{ getTitle }}</div>
        <template v-if="!loading || getTitle">
          <a-dropdown :disabled="config.opType != '-1'">
            <template #overlay>
              <a-menu @click="handleUrgentClick">
                <a-menu-item :key="item.id" v-for="item in flowUrgentList">
                  <div class="flow-urgent-value" :class="'urgent' + item.id">{{ item.fullName }}</div>
                </a-menu-item>
              </a-menu>
            </template>
            <div class="flow-urgent-value" :class="'urgent' + state.flowUrgent">{{ getUrgentName }}</div>
          </a-dropdown>
        </template>
      </a-space>
    </template>
    <template #insertToolbar>
      <div class="header-options">
        <!-- 发起流程时的按钮移到底部，这里只显示其他操作按钮 -->
        <a-button v-for="item in state.moreBtnList.filter(btn => config.opType != '-1' || (btn.id !== 'save'))" :key="item.id" :disabled="loading || allBtnDisabled" @click="handleBtnClick({ key: item.id })">
          {{ item.fullName }}
        </a-button>
        <!-- 通过按钮移到底部审批面板 -->
        <a-button type="primary" @click="handlePress()" v-if="config.opType == 0 && config.status == 1 && properties.hasPressBtn">
          {{ properties.pressBtnText || '催办' }}
        </a-button>
        <a-button type="error" @click="actionLauncher('recall')" v-if="config.opType == 2 && properties.hasRevokeBtn">
          {{ properties.revokeBtnText || '撤回' }}
        </a-button>
        <a-button type="error" @click="actionLauncher('cancel')" v-if="config.opType == 4 && config.status == 1 && !noOperateAuth">终止</a-button>
        <!-- 取消按钮：非待办审批和非发起流程时显示在顶部 -->
        <a-button @click="handleClose()" :disabled="allBtnDisabled" v-if="!config.hideCancelBtn && config.opType != 1 && config.opType != '-1'">
          {{ t('common.cancelText') }}
        </a-button>
      </div>
    </template>
    <div class="flow-parser-content" :class="{ 'has-approval-panel': String(config.opType) === '1', 'has-launch-panel': String(config.opType) === '-1' }">
      <div class="zhpt-common-form-wrapper">
        <div class="zhpt-common-form-wrapper__main">
          <div class="approve-result" v-if="(config.opType == 0 && state.activeKey === '1') || (config.opType == 4 && state.activeKey === '2')">
            <div class="approve-result-img" :class="getFlowStatusClass"></div>
          </div>
          <a-tabs
            v-model:activeKey="state.activeKey"
            class="flow-parser-tabs"
            :class="{ 'no-head-margin': state.activeKey == 'flowRecord' }"
            size="small"
            v-loading="loading">
            <template v-for="tabKey in sortedFlowTabs" :key="tabKey">
              <!-- 表单信息 -->
              <a-tab-pane key="formInfo" tab="表单信息" v-if="tabKey === 'formInfo' && config.opType != '4'">
                <component
                  :is="state.currentView"
                  ref="formRef"
                  :config="config"
                  @eventReceiver="eventReceiver"
                  @setPageLoad="setPageLoad"
                  @openSideEditor="handleOpenSideEditor"
                  @closeSideEditor="handleCloseSideEditor" />
              </a-tab-pane>
              <!-- 流程信息 -->
              <a-tab-pane key="flowInfo" tab="流程信息" class="!overflow-hidden" v-if="tabKey === 'flowInfo'">
                <FlowProcessMain
                  :conf="state.flowTemplateJson"
                  :isPreview="true"
                  :isEnd="state.flowTaskInfo.completion == 100"
                  v-if="state.flowTemplateJson.nodeId"
                  @viewSubFlow="viewSubFlow" />
              </a-tab-pane>
              <!-- 检视流转 -->
              <a-tab-pane key="flowRecord" tab="检视流转" class="!p-0" v-if="tabKey === 'flowRecord' && (config.opType != '-1' || (config.opType == '-1' && config.status == 7))">
                <RecordList
                  :list="state.flowTaskOperatorRecordList"
                  :endTime="state.endTime"
                  :flowId="config.flowId"
                  :opType="config.opType"
                  @viewDetail="viewNodeDetail"
                  @viewLog="viewNodeLog"
                  v-if="state.activeKey == 'flowRecord'" />
              </a-tab-pane>
              <!-- 审批意见 -->
              <a-tab-pane key="approvalSummary" forceRender v-if="tabKey === 'approvalSummary' && config.opType != '-1' && state.isSummary">
                <template #tab>
                  <div class="tab-with-action">
                    <span>审批意见</span>
                    <a-tooltip title="在右侧打开审批意见" placement="top">
                      <ExportOutlined class="tab-action-icon" @click.stop="openApprovalPanel" />
                    </a-tooltip>
                  </div>
                </template>
                <RecordSummary :id="config.id" :summaryType="state.summaryType" ref="recordSummaryRef" />
              </a-tab-pane>
              <!-- 办理单 -->
              <a-tab-pane key="processingForm" tab="办理单" v-if="tabKey === 'processingForm' && (config.opType != '-1' || (config.opType == '-1' && config.status == 7))">
                <ProcessingForm
                  v-if="state.activeKey == 'processingForm'"
                  :config="config"
                  :flowTaskInfo="state.flowTaskInfo"
                  :flowFormInfo="state.flowFormInfo"
                  :flowTemplateInfo="flowTemplateInfo"
                  :flowTaskOperatorRecordList="flowTaskOperatorRecordList"
                  :printTemplateIds="properties.printId || []" />
              </a-tab-pane>
              <!-- 修改记录 -->
              <a-tab-pane key="modifyRecord" tab="修改记录" v-if="tabKey === 'modifyRecord' && (config.opType != '-1' || (config.opType == '-1' && config.status == 7))">
                <ModifyRecordList :taskId="config.id" :fieldRecords="state.fieldRecords" v-if="state.activeKey == 'modifyRecord'" />
              </a-tab-pane>
              <!-- 传阅记录 -->
              <a-tab-pane key="circulateRecord" tab="传阅记录" v-if="tabKey === 'circulateRecord' && (config.opType != '-1' || (config.opType == '-1' && config.status == 7))">
                <CirculateRecordList :taskId="config.id" v-if="state.activeKey == 'circulateRecord'" />
              </a-tab-pane>
              <!-- 评论 -->
              <a-tab-pane key="comment" v-if="tabKey === 'comment' && state.isComment">
                <template #tab>
                  <div class="tab-with-action">
                    <span>评论</span>
                    <a-tooltip title="在右侧打开评论" placement="top">
                      <ExportOutlined class="tab-action-icon" @click.stop="openCommentPanel" />
                    </a-tooltip>
                  </div>
                </template>
                <CommentListEnhanced :taskId="config.id" v-if="state.activeKey == 'comment'" />
              </a-tab-pane>
            </template>
          </a-tabs>
          <!-- 底部审批面板（仅待办审批时显示，opType=1 表示待办事宜） -->
          <ApprovalPanel
            ref="approvalPanelRef"
            :visible="String(config.opType) === '1'"
            :loading="btnLoading || allBtnDisabled"
            :showOpinionForm="properties.hasOpinion !== false"
            :showRejectBtn="properties.hasRejectBtn !== false"
            :showApproveBtn="properties.hasAuditBtn !== false"
            :properties="properties"
            @cancel="handleClose"
            @reject="handleBottomReject"
            @approve="handleBottomApprove"
            @saveOpinion="handleSaveOpinion" />
          <!-- 发起流程底部面板 -->
          <div class="launch-panel" v-if="String(config.opType) === '-1'">
            <div class="launch-panel-btns">
              <a-button @click="handleClose()" :disabled="allBtnDisabled">
                {{ t('common.cancelText') }}
              </a-button>
              <a-button @click="eventLauncher('save')" :disabled="loading || allBtnDisabled">
                {{ properties.saveBtnText || '暂存' }}
              </a-button>
              <a-button type="primary" @click="eventLauncher('submit')" :loading="btnLoading" :disabled="loading || allBtnDisabled">
                {{ properties.submitBtnText || '提交' }}
              </a-button>
            </div>
          </div>
        </div>
        <SidePanelManager
          ref="sidePanelManagerRef"
          :taskId="config.id"
          :showComment="false"
          :summaryType="state.summaryType"
          :showDocEditor="state.showDocEditor"
          :docFilePath="state.docFilePath"
          :docEditorMode="state.docEditorMode"
          :docEditorDisabled="state.docEditorDisabled"
          :docEditorWatermark="state.docEditorWatermark"
          @docSave="handleDocEditorSave"
          @docFullscreen="handleDocFullscreen"
          @panelChange="handlePanelChange" />
      </div>
    </div>
  </BasicPopup>
  <ErrorModal @register="registerError" @confirm="errorReceiver" @close="onErrorModalClose" />
  <CandidateModal @register="registerCandidate" @confirm="handleRequest" />
  <ActionModal @register="registerAction" @confirm="actionReceiver" />
  <ApprovalModal @register="registerApproval" @confirm="approvalReceiver" />
  <RejectModal @register="registerReject" @confirm="rejectReceiver" />
  <BranchSelectModal @register="registerBranchSelect" @confirm="branchSelectReceiver" />
  <ResurgenceModal @register="registerResurgence" @confirm="resurgenceReceiver" />
  <NodeFormParser @register="registerNodeFormParser" />
  <LogList @register="registerNodeLog" />
  <SubFlowParser @register="registerSubFlowParser" />
  <PrintSelect @register="registerPrintSelect" @change="handleShowBrowse" />
  <PrintBrowse @register="registerPrintBrowse" />
  <FileNumberModal @register="registerFileNumber" @confirm="fileNumberReceiver" />
  <LeaderSignModal @register="registerLeaderSign" @confirm="leaderSignReceiver" />
  <CirculationSendModal @register="registerCirculation" @confirm="circulationReceiver" @success="circulationSuccess" />
  <ArchiveModal :doc-type="resolveDocumentFlowType() || 'DISPATCH'" @register="registerArchive" @confirm="archiveReceiver" />
  <RedTemplateSelectModal @register="registerRedTemplate" @select="redTemplateReceiver" />
  <FoxitDocEditor
    ref="foxitRedheadEditorRef"
    :showDownload="true"
    :showTrackChange="true"
    :showDocAssistant="true"
    @save="handleRedheadSave"
    @taohong="handleRedheadTaohong"
  />
</template>
<script lang="ts" setup>
  import { computed, reactive, toRefs, watch, defineAsyncComponent, markRaw, ref, nextTick, onMounted, onUnmounted } from 'vue';
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { useModal } from '/@/components/Modal';
  import { usePopup } from '/@/components/Popup';

  import { useI18n } from '/@/hooks/web/useI18n';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { importViewsFile } from '/@/utils';
  import {
    getFlowBeforeInfo,
    getCandidates,
    transfer,
    assign,
    recall,
    cancel,
    saveAudit,
    getRejectList,
    audit,
    reject,
    freeApprover,
    resurgence,
    getResurgenceList,
    suspend,
    getSuspendType,
    restore,
  } from '/@/api/workFlow/flowBefore';
  import { create, update } from '/@/api/workFlow/workFlowForm';
  import { revoke, press } from '/@/api/workFlow/flowLaunch';
  import FlowProcessMain from '/@/components/FlowProcess/src/Main.vue';
  import ErrorModal from './modal/ErrorModal.vue';
  import CandidateModal from './modal/CandidateModal.vue';
  import ActionModal from './modal/ActionModal.vue';
  import ApprovalModal from './modal/ApprovalModal.vue';
  import RejectModal from './modal/RejectModal.vue';
  import ResurgenceModal from './modal/ResurgenceModal.vue';
  import RecordList from './RecordList.vue';
  import RecordSummary from './RecordSummary.vue';
  import NodeFormParser from './NodeFormParser.vue';
  import LogList from './LogList.vue';
  import SubFlowParser from './SubFlowParser.vue';
  import ProcessingForm from './ProcessingForm.vue';
  import PrintSelect from '/@/components/PrintDesign/printSelect/index.vue';
  import PrintBrowse from '/@/components/PrintDesign/printBrowse/index.vue';
  import SidePanelManager from '/@/components/SidePanelManager/index.vue';
  import ApprovalPanel from '/@/components/ApprovalPanel/index.vue';
  import FileNumberModal from './modal/FileNumberModal.vue';
  import LeaderSignModal from './modal/LeaderSignModal.vue';
  import BranchSelectModal from './modal/BranchSelectModal.vue';
  import CirculationSendModal from './modal/CirculationSendModal.vue';
  import ArchiveModal from './modal/ArchiveModal.vue';
  import RedTemplateSelectModal from './modal/RedTemplateSelectModal.vue';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import { doTaohong, edit } from '/@/api/example/foxit';
  import { archiveDispatchApi, updateDocKey } from '/@/api/pub/document/dispatch';
  import { archiveReceiptApi, getReceiptDocNumApi } from '/@/api/pub/document/receipt';
  import { registerSideEditor, unregisterSideEditor } from '/@/utils/sideEditorBus';
  import { ExportOutlined } from '@ant-design/icons-vue';
  import CommentList from '/@/components/FormExtraPanel/CommentList.vue';
  import CommentListEnhanced from '/@/components/FormExtraPanel/CommentListEnhanced.vue';
  import CirculateRecordList from './CirculateRecordList.vue';
  import ModifyRecordList from './ModifyRecordList.vue';

  interface State {
    config: any;
    properties: any;
    loading: boolean;
    btnLoading: boolean;
    allBtnDisabled: boolean;
    flowUrgent: any;
    moreBtnList: any[];
    activeKey: any;
    flowTaskInfo: any;
    flowFormInfo: any;
    flowTemplateInfo: any;
    flowTemplateJson: any;
    flowTaskNodeList: any;
    flowTaskOperatorRecordList: any;
    assignNodeList: any;
    thisStep: string;
    endTime: any;
    currentView: any;
    formData: any;
    eventType: string;
    candidateType: number;
    countersignOver: boolean;
    isComment: boolean;
    isSummary: boolean;
    summaryType: number;
    approvalData: any;
    resurgenceData: any;
    noOperateAuth: boolean;
    fileNumberData: any; // 文件编号数据
    leaderSignData: any; // 院领导签发数据
    showDocEditor: boolean; // 是否显示右侧正文编辑
    docFilePath: string; // 正文文件路径
    docEditorMode: 'view' | 'edit'; // 正文编辑模式
    docEditorDisabled: boolean; // 正文编辑是否禁用
    docEditorWatermark: boolean; // 正文编辑是否显示水印
    rejectData: {
      showReject: boolean;
      rejectList: any[];
    }; // 退回相关数据
    flowTabs: string[]; // 流程页签配置
    flowTabsOrder: string[]; // 流程页签排序
    fieldRecords: any[]; // 修改记录数据
  }

  const emit = defineEmits(['register', 'reload']);
  const { t } = useI18n();
  const { createMessage, createConfirm } = useMessage();
  const [registerPopup, { closePopup }] = usePopupInner(init);
  const [registerError, { openModal: openErrorModal, closeModal: closeErrorModal, setModalProps: setErrorModalProps }] = useModal();
  const [registerCandidate, { openModal: openCandidateModal, closeModal: closeCandidateModal, setModalProps: setCandidateModalProps }] = useModal();
  const [registerAction, { openModal: openActionModal, closeModal: closeActionModal, setModalProps: setActionModalProps }] = useModal();
  const [registerApproval, { openModal: openApprovalModal, closeModal: closeApprovalModal, setModalProps: setApprovalModalProps }] = useModal();
  const [registerReject, { openModal: openRejectModal, closeModal: closeRejectModal, setModalProps: setRejectModalProps }] = useModal();
  const [registerBranchSelect, { openModal: openBranchSelectModal, closeModal: closeBranchSelectModal }] = useModal();
  const [registerResurgence, { openModal: openResurgenceModal, closeModal: closeResurgenceModal, setModalProps: setResurgenceModalProps }] = useModal();
  const [registerNodeFormParser, { openPopup: openNodeFormParserPopup }] = usePopup();
  const [registerNodeLog, { openPopup: openNodeLogPopup }] = usePopup();
  const [registerSubFlowParser, { openPopup: openSubFlowParserPopup }] = usePopup();
  const [registerPrintSelect, { openModal: openPrintSelect }] = useModal();
  const [registerPrintBrowse, { openModal: openPrintBrowse }] = useModal();
  const [registerFileNumber, { openModal: openFileNumberModal, closeModal: closeFileNumberModal, setModalProps: setFileNumberModalProps }] = useModal();
  const [registerLeaderSign, { openModal: openLeaderSignModal, closeModal: closeLeaderSignModal }] = useModal();
  const [registerCirculation, { openModal: openCirculationModal, closeModal: closeCirculationModal, setModalProps: setCirculationModalProps }] = useModal();
  const [registerArchive, { openModal: openArchiveModal, closeModal: closeArchiveModal, setModalProps: setArchiveModalProps }] = useModal();
  const [registerRedTemplate, { openModal: openRedTemplateModal, closeModal: closeRedTemplateModal, setModalProps: setRedTemplateModalProps }] = useModal();

  // 套红编辑器 ref
  const foxitRedheadEditorRef = ref<any>(null);

  const flowUrgentList = [
    { id: 1, fullName: '普通' },
    { id: 2, fullName: '重要' },
    { id: 3, fullName: '紧急' },
  ];
  const formRef = ref<any>(null);
  const recordSummaryRef = ref<any>(null);
  const sidePanelManagerRef = ref<any>(null);
  const approvalPanelRef = ref<any>(null);

  // 辅助函数：获取正确的 ref（处理 v-for 中 ref 变成数组的情况）
  function getFormRef() {
    return Array.isArray(formRef.value) ? formRef.value[0] : formRef.value;
  }
  function getRecordSummaryRef() {
    return Array.isArray(recordSummaryRef.value) ? recordSummaryRef.value[0] : recordSummaryRef.value;
  }
  const state = reactive<State>({
    config: {},
    properties: {},
    loading: false,
    btnLoading: false,
    allBtnDisabled: false,
    flowUrgent: 1,
    moreBtnList: [],
    activeKey: ' 1',
    flowTaskInfo: {},
    flowFormInfo: {},
    flowTemplateInfo: {},
    flowTemplateJson: {},
    flowTaskNodeList: [],
    flowTaskOperatorRecordList: [],
    assignNodeList: [],
    thisStep: '',
    endTime: 0,
    currentView: null,
    formData: {},
    eventType: '',
    candidateType: 1,
    countersignOver: false,
    isComment: false,
    isSummary: false,
    summaryType: 0,
    approvalData: {},
    resurgenceData: {},
    noOperateAuth: false, // 是否没有操作权限
    fileNumberData: null, // 文件编号数据
    leaderSignData: null, // 院领导签发数据
    showDocEditor: false, // 是否显示右侧正文编辑
    docFilePath: '', // 正文文件路径
    docEditorMode: 'edit', // 正文编辑模式，默认编辑
    docEditorDisabled: false, // 正文编辑是否禁用，默认不禁用
    docEditorWatermark: false, // 正文编辑是否显示水印
    rejectData: {
      showReject: false,
      rejectList: [],
    }, // 退回相关数据
    flowTabs: [], // 流程页签配置
    flowTabsOrder: [], // 流程页签排序
    fieldRecords: [], // 修改记录数据
  });
  const { config, properties, loading, btnLoading, allBtnDisabled, noOperateAuth, flowTemplateInfo, flowTaskOperatorRecordList } = toRefs(state);

  // 默认页签顺序
  const defaultFlowTabsOrder = ['formInfo', 'flowInfo', 'flowRecord', 'approvalSummary', 'processingForm', 'modifyRecord', 'circulateRecord', 'comment'];

  // 计算排序后的页签列表
  const sortedFlowTabs = computed(() => {
    const order = state.flowTabsOrder.length ? state.flowTabsOrder : defaultFlowTabsOrder;
    const tabs = state.flowTabs.length ? state.flowTabs : order;
    // 按照 flowTabsOrder 的顺序过滤出 flowTabs 中存在的页签
    return order.filter(tab => tabs.includes(tab));
  });



  const getTitle = computed(() => {
    const fullName = state.config.fullName;
    if ([2, 3, 4].includes(state.config.opType)) return fullName;
    return state.thisStep ? fullName + '/' + state.thisStep : fullName;
  });
  const getUrgentName = computed(() => {
    const list = flowUrgentList.filter(o => o.id === state.flowUrgent);
    if (!list.length) return '普通';
    return list[0].fullName || '普通';
  });
  const getFlowStatusClass = computed(() => {
    const status = state.flowTaskInfo.status;
    if (status == 1) return 'wait';
    if (status == 2) return 'adopt';
    if (status == 3) return 'reject';
    if (status == 4) return 'revoke';
    if (status == 5) return 'cancel';
    return '';
  });

  watch(
    () => state.activeKey,
    val => {
      if (val === 'approvalSummary') {
        getRecordSummaryRef()?.init?.();
      }
    },
  );

  // 从 flowTemplateJson 中查找指定节点的 properties
  function findNodeProperties(templateJson: any, nodeId: string): any {
    if (!templateJson || !nodeId) return null;

    const loop = (data: any): any => {
      if (!data) return null;
      if (Array.isArray(data)) {
        for (const item of data) {
          const result = loop(item);
          if (result) return result;
        }
        return null;
      }
      // 检查当前节点是否匹配
      if (data.nodeId === nodeId && data.properties) {
        return data.properties;
      }
      // 递归查找子节点
      if (data.conditionNodes && Array.isArray(data.conditionNodes)) {
        const result = loop(data.conditionNodes);
        if (result) return result;
      }
      if (data.childNode) {
        const result = loop(data.childNode);
        if (result) return result;
      }
      return null;
    };

    return loop(templateJson);
  }

  function init(data) {
    state.isComment = false;
    state.loading = true;
    state.btnLoading = false;
    state.config = data;
    state.config.disabled = data.opType != 1 && data.opType != '-1';
    state.flowUrgent = 1;
    state.flowTabs = [];
    state.flowTabsOrder = [];
    // activeKey 会在 getBeforeInfo 中根据 flowTabsOrder 设置
    state.activeKey = data.opType == 4 ? 'flowInfo' : 'formInfo';
    /**
     * opType
     * -1 - 我发起的新建/编辑
     * 0 - 我发起的详情
     * 1 - 待办事宜
     * 2 - 已办事宜
     * 3 - 抄送事宜
     * 4 - 流程监控
     */
    // 保存OCR数据和上传文件信息，稍后传递给表单
    state.config.ocrData = data.ocrData || null;
    state.config.uploadedFile = data.uploadedFile || null;

    getBeforeInfo(state.config);
  }
  function getBeforeInfo(config) {
    const query = { taskNodeId: config.taskNodeId, taskOperatorId: config.taskId, flowId: config.flowId };
    getFlowBeforeInfo(config.id || '0', query)
      .then(res => {
        state.flowFormInfo = res.data.flowFormInfo;
        state.flowTaskInfo = res.data.flowTaskInfo || {};
        state.flowTemplateInfo = res.data.flowTemplateInfo;
        state.noOperateAuth = res.data.noOperateAuth || false;
        const fullName = config.opType == '-1' ? state.flowTemplateInfo.fullName : state.flowTaskInfo.fullName;
        config.fullName = fullName;
        state.thisStep = state.flowTaskInfo.thisStep || '';
        state.flowUrgent = state.flowTaskInfo.flowUrgent || 1;
        config.status = state.flowTaskInfo.status;
        config.type = state.flowTemplateInfo.type;
        config.draftData = res.data.draftData || null;
        // 合并后端返回的formData和传入的initData（initData优先级更高）
        config.formData = { ...(res.data.formData || {}), ...(config.initData || {}) };
        config.formEnCode = state.flowFormInfo.enCode;
        state.flowTaskNodeList = res.data.flowTaskNodeList || [];
        state.flowTemplateJson = state.flowTemplateInfo.flowTemplateJson ? JSON.parse(state.flowTemplateInfo.flowTemplateJson) : null;
        // 先使用后端返回的 approversProperties
        state.properties = res.data.approversProperties || {};
        // 发起流程时（opType 为 0 或 -1）不显示评论和审批意见
        const isStarting = config.opType == 0 || config.opType == '-1';
        state.isComment = isStarting ? false : state.flowTemplateJson.properties.isComment;
        state.isSummary = isStarting ? false : state.flowTemplateJson.properties.isSummary;
        state.summaryType = state.flowTemplateJson.properties.summaryType;
        // 解析流程页签配置
        try {
          const flowTabsOrder = state.flowTemplateInfo.flowTabsOrder;
          if (flowTabsOrder) {
            state.flowTabsOrder = typeof flowTabsOrder === 'string' ? JSON.parse(flowTabsOrder) : flowTabsOrder;
            // 如果没有单独的 flowTabs，则使用 flowTabsOrder 作为 flowTabs
            state.flowTabs = state.flowTabsOrder;
            // 根据 flowTabsOrder 设置默认激活的 tab
            if (config.opType == 4) {
              // 流程监控默认显示流程信息
              state.activeKey = state.flowTabsOrder.includes('flowInfo') ? 'flowInfo' : state.flowTabsOrder[0] || 'flowInfo';
            } else if (config.opType == '-1') {
              // 新建/编辑时默认显示表单信息
              state.activeKey = state.flowTabsOrder.includes('formInfo') ? 'formInfo' : state.flowTabsOrder[0] || 'formInfo';
            } else {
              // 其他情况默认显示第一个可用的 tab
              state.activeKey = state.flowTabsOrder[0] || 'formInfo';
            }
          }
        } catch (e) {
          console.warn('解析 flowTabsOrder 失败:', e);
        }
        // 设置右侧正文编辑（可通过流程配置控制，这里默认根据是否有正文路径来判断）
        state.showDocEditor = state.flowTemplateJson.properties.showDocEditor || false;
        // 正文文件路径优先取套红后的，否则取原始正文
        const formData = res.data.formData || {};
        state.docFilePath = formData.redheadDocUrl || formData.approveDocUrl || '';
        state.flowTaskOperatorRecordList = (res.data.flowTaskOperatorRecordList || []).reverse();
        state.fieldRecords = res.data.fieldRecords || [];
        state.endTime = state.flowTaskInfo.completion == 100 ? state.flowTaskInfo.endTime : 0;
        // 审批意见面板不再自动打开，用户可以通过检视流转tab的按钮手动打开
        // 设置默认审批data
        state.approvalData = {
          branchList: [],
          fileList: [],
          handleOpinion: '',
          signImg: '',
          copyIds: '',
          rejectStep: '',
          rejectType: state.properties.rejectType || 1,
        };
        // 如果是待办事宜，预先获取退回节点列表
        if (config.opType == 1 && config.taskId) {
          fetchRejectList(config.taskId);
        }
        config.formConf = state.flowFormInfo.propertyJson;
        config.formOperates = res.data.formOperates || [];
        if (config.opType == 0) {
          for (let i = 0; i < config.formOperates.length; i++) {
            config.formOperates[i].write = false;
          }
        }
        config.flowTemplateJson = state.flowTemplateJson;
        if (state.flowTaskNodeList.length) {
          let assignNodeList: any[] = [];
          let currentNodeCode: string | null = null;
          for (let i = 0; i < state.flowTaskNodeList.length; i++) {
            const nodeItem = state.flowTaskNodeList[i];
            config.opType == 4 && nodeItem.type == 1 && nodeItem.nodeType === 'approver' && assignNodeList.push(nodeItem);
            // 记录当前节点的 nodeCode（type == 1 表示当前节点）
            if (nodeItem.type == 1) {
              currentNodeCode = nodeItem.nodeCode;
            }
            const loop = data => {
              if (Array.isArray(data)) data.forEach(d => loop(d));
              if (data.nodeId === nodeItem.nodeCode) {
                if (nodeItem.type == 0) data.state = 'state-past';
                if (nodeItem.type == 1) data.state = 'state-curr';
                if (nodeItem.nodeType === 'approver' || nodeItem.nodeType === 'start' || nodeItem.nodeType === 'subFlow') data.content = nodeItem.userName;
                return;
              }
              if (data.conditionNodes && Array.isArray(data.conditionNodes)) loop(data.conditionNodes);
              if (data.childNode) loop(data.childNode);
            };
            loop(state.flowTemplateJson);
          }
          state.assignNodeList = assignNodeList;
          // 如果找到当前节点，从 flowTemplateJson 中获取该节点的 properties
          if (currentNodeCode && state.flowTemplateJson) {
            const currentNodeProps = findNodeProperties(state.flowTemplateJson, currentNodeCode);
            if (currentNodeProps) {
              console.log('[FlowParser] 使用当前节点配置:', currentNodeCode, currentNodeProps);
              state.properties = currentNodeProps;
            }
          }
        } else {
          state.flowTemplateJson.state = 'state-curr';
        }
        initBtnList();
        if (config.opType == 4) {
          state.activeKey = '2';
          setPageLoad();
          return;
        }
        const formUrl =
          state.flowFormInfo.formType == 2
            ? 'workFlow/workFlowForm/dynamicForm'
            : state.flowFormInfo.urlAddress
            ? state.flowFormInfo.urlAddress.replace(/\s*/g, '')
            : `workFlow/workFlowForm/${state.flowFormInfo.enCode}`;
        state.currentView = markRaw(defineAsyncComponent(() => importViewsFile(formUrl)));
      })
      .catch(() => {
        state.loading = false;
      });
  }
  function initBtnList() {
    const list: any[] = [];
    const config = state.config;
    const opType = config.opType;
    const properties = state.properties;
    const flowTaskInfo = state.flowTaskInfo;
    // 调试日志：打印 properties 对象，查看是否包含 hasLeaderSignBtn
    console.log('[FlowParser] initBtnList - opType:', opType);
    console.log('[FlowParser] initBtnList - properties:', JSON.stringify(properties, null, 2));
    console.log('[FlowParser] initBtnList - hasLeaderSignBtn:', properties.hasLeaderSignBtn);
    console.log('[FlowParser] initBtnList - hasFileNumberBtn:', properties.hasFileNumberBtn);
    if (opType == '-1' && !config.hideCancelBtn) list.push({ id: 'save', fullName: properties.saveBtnText || '暂存' });
    if (opType == 0 && config.status == 1 && properties.hasRevokeBtn) list.push({ id: 'revoke', fullName: properties.revokeBtnText || '撤回' });
    if (opType != 4 && config.id && properties.hasPrintBtn && properties.printId?.length) {
      list.push({ id: 'print', fullName: properties.printBtnText || '打印' });
    }
    if (opType == 1 || opType == 4) {
      // 文件编号按钮 - 在待办事宜和流程监控时显示
      if (properties.hasFileNumberBtn) {
        list.push({ id: 'fileNumber', fullName: properties.fileNumberBtnText || '文件编号' });
      }
      // 院领导签发按钮 - 在待办事宜和流程监控时显示
      if (properties.hasLeaderSignBtn) {
        list.push({ id: 'leaderSign', fullName: properties.leaderSignBtnText || '院领导签发' });
      }
      // 套红按钮 - 在待办事宜和流程监控时显示
      if (properties.hasRedTemplateBtn) {
        list.push({ id: 'redTemplate', fullName: properties.redTemplateBtnText || '套红' });
      }
      // 传阅按钮 - 在待办事宜和流程监控时显示（兼容两种属性名）
      if (properties.hasCirculateBtn || properties.hasCirculationBtn) {
        list.push({ id: 'circulation', fullName: properties.circulationBtnText || '传阅' });
      }
      // 归档按钮 - 在待办事宜和流程监控时显示
      if (properties.hasArchiveBtn) {
        list.push({ id: 'archive', fullName: properties.archiveBtnText || '归档' });
      }
    }
    if (opType == 1) {
      if (properties.hasTransferBtn) list.push({ id: 'transfer', fullName: properties.transferBtnText || '转审' });
      if (properties.hasSaveBtn) list.push({ id: 'saveAudit', fullName: properties.saveBtnText || '暂存' });
      // 退回按钮已移到底部审批面板，不再显示在顶部
      if (properties.hasFreeApproverBtn) list.push({ id: 'freeApprover', fullName: properties.hasFreeApproverBtnText || '加签' });
      if (properties.hasCancelBtn) list.push({ id: 'approvalCancel', fullName: properties.cancelBtnText || '驳回' });
    }
    if (opType == 4) {
      if (state.noOperateAuth) return (state.moreBtnList = []);
      if (flowTaskInfo.completion == 100) list.push({ id: 'resurgence', fullName: '复活' });
      if (flowTaskInfo.completion > 0 && flowTaskInfo.completion < 100 && !flowTaskInfo.rejectDataId && (config.status == 1 || config.status == 3))
        list.push({ id: 'vary', fullName: '变更' });
      if (config.status == 1 && state.assignNodeList.length) list.push({ id: 'assign', fullName: '指派' });
      if (flowTaskInfo.status == 1) list.push({ id: 'suspend', fullName: '挂起' });
      if (flowTaskInfo.status == 6 && !flowTaskInfo.suspend) list.push({ id: 'restore', fullName: '恢复' });
    }
    state.moreBtnList = list;
  }
  function eventLauncher(eventType) {
    getFormRef()?.dataFormSubmit(eventType, state.flowUrgent);
  }
  function eventReceiver(formData, eventType) {
    state.formData = formData;
    state.formData.flowId = state.config.flowId;
    state.formData.id = state.config.id;
    state.eventType = eventType;

    // 从底部审批面板获取意见数据（如果有）
    if (approvalPanelRef.value && (eventType === 'audit' || eventType === 'reject')) {
      const panelData = approvalPanelRef.value.getFormData();
      if (panelData.handleOpinion) {
        state.approvalData.handleOpinion = panelData.handleOpinion;
      }
      if (panelData.fileList?.length) {
        state.approvalData.fileList = panelData.fileList;
      }
      if (panelData.signImg) {
        state.approvalData.signImg = panelData.signImg;
      }
    }

    // 尝试从多个位置同步套红文件路径
    let redheadDocUrl = null;

    // 方法1: 从 formRef.dataForm 获取（现在 Form.vue 已暴露 dataForm）
    if (getFormRef()?.dataForm?.redheadDocUrl) {
      redheadDocUrl = getFormRef().dataForm.redheadDocUrl;
    }

    // 方法2: 从 state.config.formData 获取（套红时保存到这里）
    if (!redheadDocUrl && state.config.formData?.redheadDocUrl) {
      redheadDocUrl = state.config.formData.redheadDocUrl;
    }

    // 同步 redheadDocUrl 到 state.formData
    if (redheadDocUrl) {
      state.formData.redheadDocUrl = redheadDocUrl;
    }

    if (eventType === 'save' || eventType === 'submit') {
      return submitOrSave();
    }
    if (eventType === 'saveAudit') {
      return handleSaveAudit();
    }
    if (eventType === 'reject') {
      // 退回节点已在 RejectModal 弹窗中选择，或使用默认值
      // 直接执行退回操作
      handleApproval();
      return;
    }
    if (eventType === 'audit' || eventType === 'freeApprover') {
      eventType === 'freeApprover' ? (state.allBtnDisabled = true) : (state.btnLoading = true);
      getCandidates(state.config.taskId, state.formData)
        .then(res => {
          const data = res.data;
          eventType === 'freeApprover' ? (state.allBtnDisabled = false) : (state.btnLoading = false);
          state.candidateType = data.type;
          state.countersignOver = !!data.countersignOver;
          // 如果不需要选择候选人，且意见已在底部面板填写，直接审批
          if (eventType === 'audit' && data.type == 3) {
            // 不需要签名和抄送时，直接使用底部面板的意见
            if (!state.properties.hasSign && !state.properties.isCustomCopy) {
              createConfirm({
                iconType: 'warning',
                title: '提示',
                content: '此操作将通过该审批单，是否继续?',
                onOk: () => {
                  handleApproval();
                },
              });
              return;
            }
          }
          let branchList = [];
          let candidateList = [];
          if (data.type == 1) {
            branchList = res.data.list.filter(o => o.isBranchFlow);
            candidateList = res.data.list.filter(o => !o.isBranchFlow && o.isCandidates);
          }
          if (data.type == 2) {
            candidateList = res.data.list.filter(o => o.isCandidates);
          }
          // 如果是审批通过且有分支选择，使用新的分支选择弹窗（不包含审批意见）
          if (eventType === 'audit' && branchList.length > 0) {
            openBranchSelectModal(true, {
              branchList,
              candidateList,
              taskId: state.config.taskId,
              formData: state.formData,
            });
          } else {
            // 其他情况使用原来的审批弹窗
            openApprovalModal(true, {
              branchList,
              candidateList,
              showReject: false,
              rejectList: [],
              taskId: state.config.taskId,
              formData: state.formData,
              eventType: state.eventType,
              properties: state.properties,
            });
          }
        })
        .catch(error => {
          eventType === 'freeApprover' ? (state.allBtnDisabled = false) : (state.btnLoading = false);
        });
    }
  }
  // 提交或者暂存
  function submitOrSave() {
    state.formData.status = state.eventType === 'submit' ? 0 : 1;
    state.formData.flowUrgent = state.flowUrgent;
    //受委托人不为空的时候走委托创建流程
    if (state.config.delegateUserList) state.formData.delegateUserList = state.config.delegateUserList;
    if (state.eventType === 'save') return handleRequest();
    state.btnLoading = true;
    getCandidates('0', state.formData)
      .then(res => {
        const data = res.data;
        state.btnLoading = false;
        state.candidateType = data.type;
        state.countersignOver = !!data.countersignOver;
        if (data.type == 3 && !state.properties.isCustomCopy) {
          createConfirm({
            iconType: 'warning',
            title: '提示',
            content: '您确定要提交当前流程吗, 是否继续?',
            onOk: () => {
              handleRequest();
            },
          });
          return;
        }
        let branchList = [];
        let candidateList = [];
        if (data.type == 1) {
          branchList = res.data.list.filter(o => o.isBranchFlow);
          candidateList = res.data.list.filter(o => !o.isBranchFlow && o.isCandidates);
        }
        if (data.type == 2) {
          candidateList = res.data.list.filter(o => o.isCandidates);
        }
        openCandidateModal(true, {
          branchList,
          candidateList,
          isCustomCopy: state.properties.isCustomCopy,
          taskId: state.config.taskId,
          formData: state.formData,
        });
      })
      .catch(() => {
        state.btnLoading = false;
      });
  }
  // 提交或者暂存请求接口
  async function handleRequest(candidateData: any = null) {
    if (candidateData) state.formData = { ...state.formData, ...candidateData };
    state.formData.candidateType = state.candidateType;
    state.formData.countersignOver = state.countersignOver;
    if (!state.formData.id) delete state.formData.id;

    // 提交前，从 formRef.dataForm 同步套红文件路径（如果存在）
    if (getFormRef()?.dataForm?.redheadDocUrl) {
      state.formData.redheadDocUrl = getFormRef().dataForm.redheadDocUrl;
    }

    state.allBtnDisabled = true;

    try {
      // 如果有文件编号数据且当前流程有文件编号按钮配置，先调用更新文号接口
      if (state.fileNumberData && state.properties.hasFileNumberBtn) {
        const docId = state.config.formData.id || state.config.id;
        const keyId = state.fileNumberData.docKeyInfo?.id || state.fileNumberData.docKeyInfo?.keyId;

        if (docId && keyId) {
          await updateDocKey({
            docId,
            keyId,
            maxYear: state.fileNumberData.year || '',
            maxSeq: state.fileNumberData.serialNumber || '',
            docNo: state.fileNumberData.docNumber,
          });
          state.formData.docKeyId = keyId;
        }
      }

      // 继续正常的表单提交流程
      const formMethod = state.formData.id ? update : create;
      const res = await formMethod(state.formData);
      
      // 处理收文编号重复的错误（服务端返回 code: 400）
      if (res?.code === 400 && res?.msg?.includes('收文编号已重复')) {
        await handleDocNumberDuplicate();
        return;
      }
      
      handleError(res);
    } catch (error: any) {
      console.error('[FlowParser] 提交流程失败:', error);
      
      // 处理收文编号重复的错误（异常形式）
      // defHttp 会将 code !== 200 的响应转换为 Error，错误消息在 error.message 中
      const errorMsg = error?.message || error?.msg || '';
      if (errorMsg.includes('收文编号已重复')) {
        await handleDocNumberDuplicate();
        return;
      }
      
      setCandidateModalProps({ confirmLoading: false });
      setErrorModalProps({ confirmLoading: false });
      state.allBtnDisabled = false;
      createMessage.error(errorMsg || '提交失败，请重试');
    }
  }
  
  // 处理收文编号重复的情况
  async function handleDocNumberDuplicate() {
    try {
      const formRefInstance = getFormRef();
      if (formRefInstance?.regenerateDocNumber && typeof formRefInstance.regenerateDocNumber === 'function') {
        const result = await formRefInstance.regenerateDocNumber();
        if (result?.success) {
          state.formData.docNumber = result.docNumber;
          createMessage.success(`已重新生成收文编号: ${result.docNumber}，请重新提交`);
        } else {
          createMessage.error(result?.message || '重新生成收文编号失败，请手动修改');
        }
      } else {
        // 兜底：直接调用 API
        const docNumRes = await getReceiptDocNumApi();
        if (docNumRes && docNumRes.code === 200 && docNumRes.msg) {
          state.formData.docNumber = docNumRes.msg;
          if (formRefInstance?.dataForm) {
            formRefInstance.dataForm.docNumber = docNumRes.msg;
          }
          createMessage.success(`已重新生成收文编号: ${docNumRes.msg}，请重新提交`);
        } else {
          createMessage.error('重新生成收文编号失败，请手动修改');
        }
      }
    } catch (error) {
      createMessage.error('重新生成收文编号失败，请手动修改');
    }
    setCandidateModalProps({ confirmLoading: false });
    setErrorModalProps({ confirmLoading: false });
    state.allBtnDisabled = false;
  }
  // 异常处理
  function handleError(res) {
    const errorData = res.data;
    if (errorData && Array.isArray(errorData) && errorData.length) {
      state.allBtnDisabled = false;
      openErrorModal(true, { errorData });
    } else {
      createMessage.success(res.msg).then(() => {
        closeErrorModal();
        closeCandidateModal();
        closeApprovalModal();
        closeResurgenceModal();
        state.allBtnDisabled = false;
        handleClose(true);
      });
    }
  }
  // 异常处理弹窗提交
  function errorReceiver(data) {
    state.formData.errorRuleUserList = data;
    if (state.eventType === 'submit') return handleRequest();
    if (state.eventType === 'audit' || state.eventType === 'reject') return handleApproval();
    if (state.eventType === 'resurgence' || state.eventType === 'vary') return handleResurgence();
  }
  // 关闭异常处理弹窗
  function onErrorModalClose() {
    setCandidateModalProps({ confirmLoading: false });
    setResurgenceModalProps({ confirmLoading: false });
    setApprovalModalProps({ confirmLoading: false });
    setErrorModalProps({ confirmLoading: false });
    state.allBtnDisabled = false;
  }
  // 审批通过/审批退回/加签
  async function handleApproval() {
    // 审批前，从 formRef.dataForm 同步套红文件路径（如果存在）
    if (getFormRef()?.dataForm?.redheadDocUrl) {
      state.formData.redheadDocUrl = getFormRef().dataForm.redheadDocUrl;
    }

    const query = {
      candidateType: state.candidateType,
      countersignOver: state.countersignOver,
      ...state.approvalData,
      ...state.formData,
    };

    const approvalMethod = state.eventType === 'freeApprover' ? freeApprover : state.eventType === 'audit' ? audit : reject;

    state.allBtnDisabled = true;

    try {
      // 如果有文件编号数据且当前流程有文件编号按钮配置，先调用更新文号接口
      if (state.fileNumberData && state.properties.hasFileNumberBtn) {
        const docId = state.config.formData.id || state.config.id;
        const keyId = state.fileNumberData.docKeyInfo?.id || state.fileNumberData.docKeyInfo?.keyId;

        if (docId && keyId) {
          await updateDocKey({
            docId,
            keyId,
            maxYear: state.fileNumberData.year || '',
            maxSeq: state.fileNumberData.serialNumber || '',
            docNo: state.fileNumberData.docNumber,
          });
          query.docKeyId = keyId;
        }
      }

      // 继续正常的审批流程
      const res = await approvalMethod(state.config.taskId, query);
      handleError(res);
    } catch (error) {
      console.error('[FlowParser] 审批失败:', error);
      setApprovalModalProps({ confirmLoading: false });
      setErrorModalProps({ confirmLoading: false });
      state.allBtnDisabled = false;
      createMessage.error('审批失败，请重试');
    }
  }
  // 审批通过/审批退回/加签弹窗提交
  function approvalReceiver(data) {
    state.approvalData = data;
    handleApproval();
  }

  // 分支选择弹窗提交（仅选择分支，审批意见已在底部面板填写）
  function branchSelectReceiver(data) {
    // 合并分支选择数据到 approvalData，保留底部面板已填写的审批意见
    state.approvalData = {
      ...state.approvalData,
      branchList: data.branchList,
      candidateList: data.candidateList,
    };
    handleApproval();
  }

  // 审批暂存
  function handleSaveAudit() {
    state.allBtnDisabled = true;
    saveAudit(state.config.taskId, state.formData)
      .then(res => {
        createMessage.success(res.msg).then(() => {
          state.allBtnDisabled = false;
          handleClose(true);
        });
      })
      .catch(() => {
        state.allBtnDisabled = false;
      });
  }
  // 复活/变更/挂起
  function handleResurgence() {
    let query = {};
    if (state.eventType === 'suspend') {
      query = { ...state.resurgenceData, id: state.config.id };
    } else {
      query = {
        ...state.resurgenceData,
        ...state.formData,
        taskId: state.config.taskId,
        resurgence: state.eventType === 'resurgence',
      };
    }
    state.allBtnDisabled = true;
    const method = state.eventType === 'suspend' ? suspend : resurgence;
    method(query)
      .then(res => {
        handleError(res);
      })
      .catch(() => {
        setResurgenceModalProps({ confirmLoading: false });
        setErrorModalProps({ confirmLoading: false });
        state.allBtnDisabled = false;
      });
  }
  // 复活/变更/挂起弹窗提交
  function resurgenceReceiver(data) {
    state.resurgenceData = data;
    handleResurgence();
  }
  // 当前右侧编辑器的来源标识：'content' 表示正文，'attachment' 表示附件
  const docEditorSource = ref<'content' | 'attachment'>('content');

  // 打开右侧正文编辑
  function handleOpenSideEditor(filePath: string, options?: { mode?: 'view' | 'edit'; title?: string; watermark?: boolean; source?: 'content' | 'attachment' }) {
    // 先设置水印状态
    state.docEditorWatermark = options?.watermark || false;
    // 设置编辑模式：优先使用传入的 mode，否则根据 config.disabled 判断
    state.docEditorMode = options?.mode || (state.config.disabled ? 'view' : 'edit');
    // 设置禁用状态：如果传入了 mode，则根据 mode 判断；否则使用 config.disabled
    state.docEditorDisabled = options?.mode ? options.mode === 'view' : state.config.disabled;
    // 保存来源标识，默认为正文
    docEditorSource.value = options?.source || 'content';
    // 先设置文件路径，再设置显示状态，避免 watch 使用旧路径
    state.docFilePath = filePath;
    state.showDocEditor = true;

    // 使用 nextTick 确保状态都已更新后，调用 openDocEditor
    nextTick(() => {
      sidePanelManagerRef.value?.openDocEditor(filePath, { mode: state.docEditorMode });
    });
  }
  // 关闭右侧正文编辑
  function handleCloseSideEditor() {
    state.showDocEditor = false;
    state.docFilePath = '';
    docEditorSource.value = 'content'; // 重置来源标识
  }
  // 右侧正文编辑保存回调
  function handleDocEditorSave(result: any) {
    // 只有来源为正文时才更新正文路径，附件编辑不影响正文
    if (docEditorSource.value === 'attachment') {
      console.log('[FlowParser] 附件编辑保存，不更新正文路径');
      return;
    }

    // 更新正文路径
    if (result?.filePath) {
      state.docFilePath = result.filePath;
      // 同步到表单数据
      if (getFormRef()?.dataForm) {
        getFormRef().dataForm.approveDocUrl = result.filePath;
      }
      if (state.config.formData) {
        state.config.formData.approveDocUrl = result.filePath;
      }
    }
  }
  // 全屏编辑 - 从右侧面板切换到弹窗模式
  async function handleDocFullscreen(filePath: string) {
    // 保存当前的编辑模式
    const currentMode = state.docEditorMode;
    // 先关闭右侧编辑器
    handleCloseSideEditor();

    // 尝试通知表单组件打开弹窗编辑器
    const formRef = getFormRef();
    if (formRef?.openDocEditorModal) {
      formRef.openDocEditorModal(filePath, undefined, undefined, currentMode);
    } else {
      // 如果表单没有 openDocEditorModal 方法，使用通用的福昕编辑器打开
      try {
        await foxitRedheadEditorRef.value?.open({
          mode: currentMode === 'view' ? 'view' : 'edit',
          filePath: filePath,
          title: currentMode === 'view' ? '文档预览' : '文档编辑',
          disableAutoSave: currentMode === 'view',
        });
      } catch (error) {
        console.error('[FlowParser] 打开全屏编辑器失败:', error);
        createMessage.error('打开编辑器失败');
      }
    }
  }
  // 面板变化回调
  function handlePanelChange(panels: any[]) {
    console.log('[FlowParser] 面板变化:', panels.length);
  }
  // 打开审批意见面板
  function openApprovalPanel() {
    sidePanelManagerRef.value?.openApproval(state.flowTaskOperatorRecordList);
  }

  // 打开评论面板
  function openCommentPanel() {
    sidePanelManagerRef.value?.openComment();
  }

  // 预先获取退回节点列表（在页面加载时调用）
  function fetchRejectList(taskId: string) {
    getRejectList(taskId)
      .then(res => {
        state.rejectData = {
          showReject: res.data.isLastAppro,
          rejectList: res.data.list || [],
        };
        // 设置默认退回节点
        if (state.rejectData.rejectList.length) {
          state.approvalData.rejectStep = state.rejectData.rejectList[0].nodeCode;
        }
      })
      .catch(() => {
        state.rejectData = { showReject: false, rejectList: [] };
      });
  }

  // 底部审批面板 - 退回
  function handleBottomReject(data: any) {
    // 先保存底部面板的审批意见数据
    state.approvalData.handleOpinion = data.handleOpinion || '';
    state.approvalData.fileList = data.fileList || [];

    // 设置事件类型
    state.eventType = 'reject';

    // 如果退回数据还没有加载，先获取
    if (!state.rejectData.rejectList.length && state.rejectData.showReject === undefined) {
      state.allBtnDisabled = true;
      getRejectList(state.config.taskId)
        .then(res => {
          state.allBtnDisabled = false;
          state.rejectData = {
            showReject: res.data.isLastAppro,
            rejectList: res.data.list || [],
          };
          // 递归调用自己，使用新获取的数据
          handleBottomReject(data);
        })
        .catch(() => {
          state.allBtnDisabled = false;
          state.rejectData = { showReject: false, rejectList: [] };
          createMessage.error('获取退回节点失败');
        });
      return;
    }

    // 如果需要选择退回节点（showReject=true）或需要签名/抄送，打开退回弹窗
    if (state.rejectData.showReject || state.properties.hasSign || state.properties.isCustomCopy) {
      openRejectModal(true, {
        rejectList: state.rejectData.rejectList,
        properties: state.properties,
      });
      return;
    }

    // 否则直接确认退回（使用默认第一个退回节点）
    state.approvalData.rejectStep = state.rejectData.rejectList.length ? state.rejectData.rejectList[0].nodeCode : '';
    state.approvalData.rejectType = state.properties.rejectType != 3 ? Number(state.properties.rejectType) : 1;

    createConfirm({
      iconType: 'warning',
      title: '提示',
      content: '此操作将退回该审批单，是否继续?',
      onOk: () => {
        // 触发表单验证，验证通过后执行退回
        eventLauncher('reject');
      },
    });
  }

  // 退回弹窗确认回调
  function rejectReceiver(data: any) {
    // 合并退回弹窗的数据到 approvalData
    state.approvalData.rejectStep = data.rejectStep;
    state.approvalData.rejectType = data.rejectType;
    state.approvalData.copyIds = data.copyIds;
    if (data.signImg) {
      state.approvalData.signImg = data.signImg;
    }

    // 关闭弹窗
    closeRejectModal();

    // 触发表单验证，验证通过后执行退回
    eventLauncher('reject');
  }

  // 底部审批面板 - 通过
  function handleBottomApprove(data: any) {
    // 合并审批面板的数据到 approvalData
    state.approvalData.handleOpinion = data.handleOpinion || '';
    state.approvalData.fileList = data.fileList || [];
    state.approvalData.signImg = data.signImg || '';
    // 触发审批通过流程
    eventLauncher('audit');
  }

  // 底部审批面板 - 临时保存意见
  function handleSaveOpinion(opinion: string) {
    state.approvalData.handleOpinion = opinion;
  }
  // 催办
  function handlePress() {
    createConfirm({
      iconType: 'warning',
      title: '提示',
      content: '此操作将提示该节点尽快处理，是否继续?',
      onOk: () => {
        press(state.config.id).then(res => {
          createMessage.success(res.msg);
        });
      },
    });
  }
  // 撤回、转办、终止、驳回等操作弹窗
  function actionLauncher(eventType) {
    state.eventType = eventType;
    if (['revoke', 'recall', 'approvalCancel'].includes(eventType) && !state.properties.hasOpinion && !state.properties.hasSign) {
      let content = '';
      if (eventType == 'revoke') content = '此操作将撤回该流程，是否继续？';
      if (eventType == 'recall') content = '此操作将撤回该审批单，是否继续？';
      if (eventType == 'approvalCancel') content = '此操作将审批驳回终止流程，是否继续？';
      createConfirm({
        iconType: 'warning',
        title: '提示',
        content,
        onOk: () => {
          actionReceiver();
        },
      });
      return;
    }
    openActionModal(true, { properties: state.properties, assignNodeList: state.assignNodeList, eventType });
  }
  // 撤回、转办、终止、驳回等操作请求
  function actionReceiver(data: any = null) {
    if (!data) data = { handleOpinion: '', signImg: '', fileList: [] };
    const id = state.eventType == 'revoke' || state.eventType == 'approvalCancel' ? state.config.id : state.config.taskId;
    if (state.eventType == 'approvalCancel') data.eventType = state.eventType;
    const actionMethod = getActionMethod();
    state.allBtnDisabled = true;
    actionMethod(id, data)
      .then(res => {
        state.allBtnDisabled = false;
        createMessage.success(res.msg).then(() => {
          closeActionModal();
          state.allBtnDisabled = false;
          handleClose(true);
        });
      })
      .catch(() => {
        setActionModalProps({ confirmLoading: false });
        state.allBtnDisabled = false;
      });
  }
  // 恢复流程
  function handleRestore() {
    state.allBtnDisabled = true;
    restore(state.config.id).then(res => {
      createMessage.success(res.msg).then(() => {
        state.allBtnDisabled = false;
        handleClose(true);
      });
    });
  }
  function getActionMethod() {
    if (state.eventType === 'transfer') return transfer;
    if (state.eventType === 'assign') return assign;
    if (state.eventType === 'revoke') return revoke;
    if (state.eventType === 'recall') return recall;
    if (state.eventType === 'cancel') return cancel;
    if (state.eventType === 'approvalCancel') return cancel;
    return cancel;
  }
  function handleUrgentClick({ key }) {
    state.flowUrgent = key;
  }
  function handleBtnClick({ key }) {
    state.eventType = key;
    if (key == 'saveAudit') return eventLauncher('saveAudit');
    if (key == 'reject') return eventReceiver({}, 'reject');
    if (key == 'revoke') return actionLauncher('revoke');
    if (key == 'transfer') return actionLauncher('transfer');
    if (key == 'assign') return actionLauncher('assign');
    if (key == 'approvalCancel') return actionLauncher('approvalCancel');
    if (key == 'resurgence' || key === 'vary') {
      getResurgenceList(state.config.taskId).then(res => {
        openResurgenceModal(true, { nodeList: res.data || [], eventType: key });
      });
      return;
    }
    if (key == 'suspend') {
      getSuspendType(state.config.id).then(res => {
        openResurgenceModal(true, { nodeList: [], eventType: key, suspendType: res.data || false });
      });
      return;
    }
    if (key == 'restore') return handleRestore();
    if (key == 'print') return handlePrint();
    if (key == 'fileNumber') return handleFileNumber();
    if (key == 'leaderSign') return handleLeaderSign();
    if (key == 'redTemplate') return handleRedTemplate();
    if (key == 'circulation') return handleCirculation();
    if (key == 'archive') return handleArchive();
    eventLauncher(key);
  }
  function handlePrint() {
    if (!state.properties.printId?.length) return createMessage.error('未配置打印模板');
    if (state.properties.printId?.length === 1) return handleShowBrowse(state.properties.printId[0]);
    openPrintSelect(true, state.properties.printId);
  }
  function handleShowBrowse(id) {
    openPrintBrowse(true, { id, formId: state.config.id });
  }
  // 文件编号
  function handleFileNumber() {
    // 打开文件编号弹窗，传递之前保存的数据或初始数据
    const initData = state.fileNumberData || {
      docId: state.config.formData?.id || state.config.id || '',
      docType: '',
      year: new Date().getFullYear().toString(),
      serialNumber: '',
      docNumber: '',
    };

    openFileNumberModal(true, {
      ...initData,
      docId: state.config.formData?.id || state.config.id || '', // 确保 docId 是最新的
    });
  }

  // 文件编号弹窗确认
  function fileNumberReceiver(data) {
    try {
      // 保存文件编号数据到 state，用于回显
      state.fileNumberData = {
        docType: data.docType,
        year: data.year,
        serialNumber: data.serialNumber,
        docNumber: data.docNumber,
        docKeyInfo: data.docKeyInfo,
      };

      // 将文号填入表单数据
      if (state.config.formData) {
        state.config.formData.docNo = data.docNumber;
        createMessage.success('文号已自动填入');
      } else {
        createMessage.warning('表单加载中，请稍后重试');
      }
    } catch (error) {
      console.error('[FlowParser] 填入文号失败:', error);
      createMessage.error('填入文号失败');
    } finally {
      closeFileNumberModal();
    }
  }

  // 院领导签发
  function handleLeaderSign() {
    // 获取表单数据中的发文ID
    const formData = state.config.formData || getFormRef()?.dataForm || {};
    const docId = formData.id || config.id || '';
    // 打开院领导签发弹窗，传递之前保存的数据或初始数据
    const initData = state.leaderSignData || {};
    openLeaderSignModal(true, { ...initData, docId });
  }

  // 院领导签发弹窗确认
  function leaderSignReceiver(data) {
    try {
      // 保存院领导签发数据到 state，用于回显
      state.leaderSignData = {
        signUserId: data.signUserId,
        signUserName: data.signUserName,
        proofreadUserId: data.proofreadUserId,
        proofreadUserName: data.proofreadUserName,
        signTime: data.signTime,
        signOpinion: data.signOpinion,
      };

      // 将签发信息填入表单数据
      if (state.config.formData) {
        state.config.formData.signUserId = data.signUserId;
        state.config.formData.signUserName = data.signUserName;
        state.config.formData.proofreadUserId = data.proofreadUserId;
        state.config.formData.proofreadUserName = data.proofreadUserName;
        state.config.formData.signTime = data.signTime;
        state.config.formData.signOpinion = data.signOpinion;
        createMessage.success('院领导签发信息已填入');
      } else {
        createMessage.warning('表单加载中，请稍后重试');
      }
    } catch (error) {
      console.error('[FlowParser] 填入院领导签发信息失败:', error);
      createMessage.error('填入院领导签发信息失败');
    } finally {
      closeLeaderSignModal();
    }
  }

  // 套红
  async function handleRedTemplate() {
    try {
      // 获取当前表单数据中的 approveDocUrl
      const formData = state.config.formData || getFormRef()?.dataForm;
      const approveDocUrl = formData?.approveDocUrl;

      if (!approveDocUrl) {
        createMessage.warning('当前流程未找到正文文件路径，请先创建正文');
        return;
      }

      // 1. 先调用 edit API 创建新文件副本
      createMessage.loading({ content: '正在创建临时文件...', key: 'redhead', duration: 0 });

      const editRes = await edit({
        filePath: approveDocUrl,
        createNewFile: true,
        bizType: formData?.docClassType || '',
      });

      createMessage.destroy('redhead');

      if (!editRes || !editRes.data || !editRes.data.filePath) {
        createMessage.error('创建临时文件失败');
        return;
      }

      const newFilePath = editRes.data.filePath;
      const editorUrl = editRes.data.editorUrl;
      const docId = editRes.data.docId;

      // 2. 打开福昕编辑器套红模式
      await foxitRedheadEditorRef.value?.open({
        mode: 'redhead',
        filePath: newFilePath,
        docId: docId,
        url: editorUrl,
        flowId: state.config.id || '',
        bizType: formData?.docClassType || '',
        title: '套红',
        disableAutoSave: false,
      });
    } catch (error: any) {
      createMessage.destroy('redhead');
      createMessage.error(error.message || '打开套红编辑器失败');
      console.error('[套红] 打开编辑器失败:', error);
    }
  }

  // 套红保存回调
  function handleRedheadSave(result: any) {
    // 将套红后的文件路径保存到多个位置，确保提交时能获取到
    if (result.filePath) {
      // 保存到 formRef.dataForm（子表单数据）
      if (getFormRef()?.dataForm) {
        getFormRef().dataForm.redheadDocUrl = result.filePath;
      }
      // 保存到 state.config.formData（配置数据）
      if (state.config.formData) {
        state.config.formData.redheadDocUrl = result.filePath;
      }
      // 保存到 state.formData（提交数据）
      state.formData.redheadDocUrl = result.filePath;
    }

    createMessage.success('套红文件已保存');
  }

  // 套红完成回调
  function handleRedheadTaohong(type: string, config: any) {
    // 更新表单中的套红文件路径
    if (config.resultFilePath) {
      // 保存到 formRef.dataForm（子表单数据）
      if (getFormRef()?.dataForm) {
        getFormRef().dataForm.redheadDocUrl = config.resultFilePath;
      }
      // 保存到 state.config.formData（配置数据）
      if (state.config.formData) {
        state.config.formData.redheadDocUrl = config.resultFilePath;
      }
      // 保存到 state.formData（提交数据）
      state.formData.redheadDocUrl = config.resultFilePath;
    }
  }

  // 红头模板选择确认
  async function redTemplateReceiver(template: any) {
    try {
      setRedTemplateModalProps({ confirmLoading: true });

      // 获取正文文件路径
      const formData = state.config.formData || getFormRef()?.dataForm;
      const approveDocUrl = formData?.approveDocUrl;

      if (!approveDocUrl) {
        createMessage.warning('未找到正文文件路径');
        setRedTemplateModalProps({ confirmLoading: false });
        return;
      }

      // 拼接红头模板完整路径：path + fileName
      const attachmentObj = template.attachmentObj;
      if (!attachmentObj || !attachmentObj.path || !attachmentObj.fileName) {
        createMessage.warning('红头模板文件信息不完整');
        setRedTemplateModalProps({ confirmLoading: false });
        return;
      }

      const templatePath = attachmentObj.path + attachmentObj.fileName;

      // 关闭模板选择弹窗
      closeRedTemplateModal();
      setRedTemplateModalProps({ confirmLoading: false });

      // 1. 调用 edit API 创建新文件副本
      createMessage.loading({ content: '正在创建新文件...', key: 'redTemplateLoading', duration: 0 });

      try {
        // 调用福昕编辑 API，createNewFile=true 会创建新文件副本
        const editRes = await edit({
          filePath: approveDocUrl,
          createNewFile: true,
          bizType: formData?.docClassType || '',
        });

        if (!editRes || !editRes.data || !editRes.data.filePath) {
          createMessage.destroy('redTemplateLoading');
          createMessage.error('创建新文件失败');
          return;
        }

        const newFilePath = editRes.data.filePath;
        const editorUrl = editRes.data.editorUrl;
        const docId = editRes.data.docId;

        // 2. 静默执行套红接口
        createMessage.loading({ content: '正在执行套红，请稍候...', key: 'redTemplateLoading', duration: 0 });

        const taohongRes = await doTaohong({
          currentDocId: state.config.id || '', // 当前流程ID
          templatePath: templatePath, // 红头模板路径
          zwDocPath: newFilePath, // 新文件路径（套红目标）
          templateBookmarkName: 'Content', // 书签名称
        });

        createMessage.destroy('redTemplateLoading');

        if (!taohongRes || taohongRes.code !== 200) {
          createMessage.error(taohongRes?.msg || '套红失败');
          return;
        }

        // 3. 套红成功，获取套红后的文件路径
        // 尝试多个可能的字段名
        const taohongFilePath = taohongRes.data?.resultFilePath || taohongRes.data?.taohongFilePath || taohongRes.data?.filePath || newFilePath;

        // 4. 将套红后的文件路径保存到多个位置，确保提交时能获取到
        // 保存到 formRef.dataForm（子表单数据）
        if (getFormRef()?.dataForm) {
          getFormRef().dataForm.redheadDocUrl = taohongFilePath;
        }

        // 保存到 state.config.formData（配置数据）
        if (state.config.formData) {
          state.config.formData.redheadDocUrl = taohongFilePath;
        }

        // 保存到 state.formData（提交数据）
        state.formData.redheadDocUrl = taohongFilePath;

        createMessage.success('套红成功！请点击"编辑正文"查看套红后的文件');
      } catch (error: any) {
        createMessage.destroy('redTemplateLoading');
        createMessage.error(error.message || '套红操作失败');
        console.error('[套红] 操作失败:', error);
      }
    } catch (error: any) {
      createMessage.destroy('redTemplateLoading');
      createMessage.error(error.message || '操作失败，请重试');
      console.error('[套红] 操作失败:', error);
      setRedTemplateModalProps({ confirmLoading: false });
    }
  }
  // 传阅
  function handleCirculation() {
    // 判断是发文还是收文流程
    const flowType = resolveDocumentFlowType();
    let bizType = 'workflow'; // 默认业务类型

    if (flowType === 'DISPATCH') {
      bizType = '发文流程';
    } else if (flowType === 'RECEIVE') {
      bizType = '收文流程';
    }

    // 从表单数据中获取标题
    const formData = state.config.formData || {};
    const bizTitle = formData.title || formData.docTitle || formData.fullName || state.config.fullName || state.flowFormInfo.flowTitle || '流程传阅';

    openCirculationModal(true, {
      bizType, // 业务类型：发文流程/收文流程/workflow
      bizId: state.config.id, // 业务ID（任务ID）
      bizTitle, // 业务标题（优先使用表单中的标题字段）
      flowId: state.config.flowId || state.config.id, // 流程ID
      nodeCode: state.thisStep || '', // 节点编码
      nodeName: state.thisStep || '', // 节点名称（暂无独立名称，先用编码占位）
      pendingUserList: [],
      readUserList: [],
    });
  }
  // 传阅成功回调
  function circulationSuccess() {
    // 传阅成功后的处理（如果需要刷新列表等）
    console.log('传阅成功');
  }
  // 传阅弹窗确认（保留用于兼容，但实际逻辑已在 CirculationSendModal 中处理）
  function circulationReceiver(data) {
    console.log('传阅数据:', data);
  }
  // 归档
  function handleArchive() {
    const formData = state.config?.formData || {};
    openArchiveModal(true, {
      isArchive: formData.bakStatus === 1 || formData.hasArchived === 1,
      archiveDirectory: formData.categoryName || formData.docArchiveDirectory || '',
      archiveDirectoryId: formData.categoryId || formData.docArchiveDirectoryId || '',
      archiveYear: formData.archiveYear || '',
      docKeepperiod: formData.docKeepperiod || '',
      docCatagory: formData.docCatagory || '',
      fileNumber: formData.fileNo || formData.fileNumber || '',
      flowKey: state.config.flowKey || state.config.flowId || '',
    });
  }

  function resolveDocumentFlowType(): 'DISPATCH' | 'RECEIVE' | null {
    const candidates = [
      state.config?.flowKey,
      state.config?.flowId,
      state.flowTemplateInfo?.fullName,
      state.flowTemplateInfo?.enCode,
      state.flowFormInfo?.fullName,
      state.flowFormInfo?.enCode,
    ]
      .filter(Boolean)
      .map(item => String(item).toLowerCase());

    const includesAny = (keywords: string[]) => candidates.some(text => keywords.some(keyword => text.includes(keyword)));

    if (includesAny(['receipt', 'receive', 'docreceive', '收文'])) {
      return 'RECEIVE';
    }

    if (includesAny(['dispatch', 'issue', 'send', 'docdispatch', '发文'])) {
      return 'DISPATCH';
    }

    return null;
  }
  // 归档弹窗确认
  async function archiveReceiver(data) {
    setArchiveModalProps({ confirmLoading: true });

    const docId = state.config?.formData?.id || state.config?.formData?.docId || state.config?.id || state.config?.taskId || '';

    if (!docId) {
      createMessage.error('未获取到文档ID，无法归档');
      setArchiveModalProps({ confirmLoading: false });
      return;
    }

    const bakStatus = data.isArchive ? 1 : 2;
    const archivePayload = {
      docId,
      directoryName: data.archiveDirectory || '',
      docArchiveDirectory: data.archiveDirectoryId || '',
      docKeepperiod: data.docKeepperiod || '',
      bakStatus,
      archiveYear: data.archiveYear || '',
      docCatagory: data.docCatagory || '',
      fileNumber: data.fileNumber || '',
    };

    const archiveResult = {
      bakStatus,
      archiveDirectory: data.archiveDirectory || '',
      archiveDirectoryId: data.archiveDirectoryId || '',
      archiveDirectoryParentId: data.archiveDirectoryParentId || '',
      archiveYear: data.archiveYear || '',
      archiveYearLabel: data.archiveYearLabel || '',
      docKeepperiod: data.docKeepperiod || '',
      docKeepperiodLabel: data.docKeepperiodLabel || '',
      docCatagory: data.docCatagory || '',
      docCatagoryLabel: data.docCatagoryLabel || '',
      fileNumber: data.fileNumber || '',
    };

    const docType = resolveDocumentFlowType();

    try {
      if (docType === 'RECEIVE') {
        await archiveReceiptApi(archivePayload);
      } else if (docType === 'DISPATCH') {
        await archiveDispatchApi(archivePayload);
      } else {
        throw new Error('未能识别当前流程类型，无法归档');
      }

      // 同步归档结果到当前表单数据，便于立刻回显
      if (state.config.formData) {
        const target = state.config.formData;
        target.bakStatus = archiveResult.bakStatus;
        target.docArchiveDirectory = archiveResult.archiveDirectory;
        target.docArchiveDirectoryId = archiveResult.archiveDirectoryId;
        target.docKeepperiod = archiveResult.docKeepperiod;
        target.archiveYear = archiveResult.archiveYear;
        target.docCatagory = archiveResult.docCatagory;
        target.fileNumber = archiveResult.fileNumber;
        target.archiveYearLabel = archiveResult.archiveYearLabel;
        target.docKeepperiodLabel = archiveResult.docKeepperiodLabel;
        target.docCatagoryLabel = archiveResult.docCatagoryLabel;

        // 兼容发文/收文不同字段命名
        target.categoryName = archiveResult.archiveDirectory;
        target.categoryId = archiveResult.archiveDirectoryId;
        target.archiveCategoryText = archiveResult.docCatagoryLabel || archiveResult.docCatagory;
        target.archivePeriodText = archiveResult.docKeepperiodLabel || archiveResult.docKeepperiod;
        target.fileNo = archiveResult.fileNumber;
      }

      // 通知子表单组件更新显示
      if (getFormRef()?.dataForm) {
        Object.assign(getFormRef().dataForm, {
          bakStatus: archiveResult.bakStatus,
          docArchiveDirectory: archiveResult.archiveDirectory,
          docKeepperiod: archiveResult.docKeepperiod,
          archiveYear: archiveResult.archiveYear,
          docCatagory: archiveResult.docCatagory,
          fileNo: archiveResult.fileNumber,
          fileNumber: archiveResult.fileNumber,
          categoryName: archiveResult.archiveDirectory,
          categoryId: archiveResult.archiveDirectoryId,
          archiveCategoryText: archiveResult.docCatagoryLabel || archiveResult.docCatagory,
          archivePeriodText: archiveResult.docKeepperiodLabel || archiveResult.docKeepperiod,
        });
      }

      createMessage.success('归档成功');
      closeArchiveModal();
      emit('reload');
    } catch (error: any) {
      console.error('[FlowParser] 归档失败:', error);
      createMessage.error(error?.message || '归档失败，请稍后重试');
    } finally {
      setArchiveModalProps({ confirmLoading: false });
    }
  }
  // 流程监控查看各节点表单详情
  function viewNodeDetail(data) {
    openNodeFormParserPopup(true, { ...data, flowId: state.config.flowId });
  }
  function viewNodeLog(data) {
    openNodeLogPopup(true, { ...data, flowId: state.config.flowId });
  }
  // 查看子流程
  function viewSubFlow(nodeCode) {
    let flowTaskNodeList = state.flowTaskNodeList.filter(o => o.nodeCode == nodeCode);
    if (!flowTaskNodeList.length) return;
    const data = {
      opType: state.config.opType,
      nodeId: flowTaskNodeList[0].id,
    };
    openSubFlowParserPopup(true, data);
  }
  function setPageLoad(val: any = false) {
    state.loading = !!val;

    // 如果表单加载完成且有OCR数据，则自动填充表单
    const formInstance = getFormRef();
    if (!val && state.config.ocrData && formInstance && typeof formInstance.fillFormWithOcrData === 'function') {
      // 使用 nextTick 确保表单已完全渲染
      setTimeout(() => {
        try {
          formInstance.fillFormWithOcrData(state.config.ocrData, state.config.uploadedFile);
          // 清空OCR数据，避免重复填充
          state.config.ocrData = null;
          state.config.uploadedFile = null;
        } catch (error) {
          console.error('填充OCR数据失败:', error);
        }
      }, 300);
    }
  }
  function handleClose(reload = false) {
    state.currentView = null;
    closePopup();
    if (reload) emit('reload');
  }
  function onClose() {
    state.currentView = null;
    return true;
  }

  // 注册右侧编辑器事件总线
  onMounted(() => {
    registerSideEditor(handleOpenSideEditor, handleCloseSideEditor);
  });

  onUnmounted(() => {
    unregisterSideEditor();
  });
</script>
<style lang="less">
  @import './style/index.less';
</style>
