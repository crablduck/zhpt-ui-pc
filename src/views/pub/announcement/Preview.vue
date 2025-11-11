<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="公告详情"
    :width="1000"
    :minHeight="500"
    :showOkBtn="false"
    :showCancelBtn="false"
    :canFullscreen="true"
    :closeFunc="handleBeforeClose"
    wrapClassName="announcement-preview-modal">
    <div class="announcement-preview">
      <!-- 固定头部区域 -->
      <div class="fixed-header">
        <!-- 红头标题 -->
        <h1 class="announcement-title">{{ state.title }}</h1>

        <!-- 元数据信息 -->
        <div class="meta-info">
          <div class="meta-item">
            <span class="meta-label">发布人：</span>
            <span class="meta-value">{{ state.publisher }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">发布处室：</span>
            <span class="meta-value">{{ state.department }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">浏览次数：</span>
            <span class="meta-value">{{ state.viewCount }} 次</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">发布时间：</span>
            <span class="meta-value">{{ state.publishTime }}</span>
          </div>
        </div>
      </div>

      <!-- 可滚动内容区域 -->
      <div
        class="scrollable-content"
        :class="{ 'has-watermark': state.isWatermark }"
        :style="
          state.isWatermark
            ? {
                '--watermark-pattern': `url('data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'400\\' height=\\'400\\'><text x=\\'50%\\' y=\\'50%\\' transform=\\'rotate(-45 200 200)\\' text-anchor=\\'middle\\' dominant-baseline=\\'middle\\' font-size=\\'18\\' fill=\\'rgba(0,0,0,0.12)\\' font-weight=\\'500\\'>${encodeURIComponent(
                  watermarkText,
                )}</text></svg>')`,
              }
            : {}
        ">
        <!-- 公告内容 -->
        <div class="announcement-content" v-html="state.content"></div>

        <!-- 附件区域 -->
        <div class="attachment-section" v-if="attachmentFileList.length">
          <div class="attachment-title">
            <Icon icon="ant-design:paper-clip-outlined" />
            <span>附件</span>
          </div>
          <FileManager
            v-model:value="attachmentFileList"
            type="annex"
            :showUploadButton="false"
            :showDelete="false"
            :showDownload="state.attachmentDownload"
            :showFileSize="true"
            :enableOfficePreview="true"
            :simple="true" />
        </div>
      </div>

      <!-- 固定底部操作栏 -->
      <div class="fixed-footer">
        <div class="footer-actions">
          <div class="left-actions">
            <div v-if="state.hasPrev" class="nav-item">
              <a-button type="link" style="padding: 0" @click="handlePrev">
                <span style="color: #ff0000">上一篇：</span>
                <span style="color: #1890ff">{{ state.prevTitle || '加载中...' }}</span>
              </a-button>
            </div>
            <div v-if="state.hasNext" class="nav-item">
              <a-button type="link" style="padding: 0" @click="handleNext">
                <span style="color: #ff0000">下一篇：</span>
                <span style="color: #1890ff">{{ state.nextTitle || '加载中...' }}</span>
              </a-button>
            </div>
          </div>
          <div class="right-actions">
            <a-button v-if="showFeedbackButton" @click="handleFeedback" type="primary" style="margin-right: 10px">
              {{ feedbackButtonText }}
            </a-button>
            <a-button @click="handlePrint" style="margin-right: 10px">打印</a-button>
          </div>
        </div>
      </div>
    </div>
    <FeedbackModal @register="registerFeedback" @confirm="handleFeedbackConfirm" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref, computed } from 'vue';
  import { BasicModal, useModalInner, useModal } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import {
    getAnnouncementInfoApi,
    recordViewLogApi,
    getCurrentUserFeedbackApi,
    submitFeedbackApi,
    type BulletinFeedbackForm,
  } from '../../../api/pub/announcement/announcement';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useUserStore } from '/@/store/modules/user';
  import { FeedbackModal } from '/@/components/CommonModal';
  import { FileManager, type FileItem } from '/@/components/FileManager';
  defineOptions({ name: 'AnnouncementPreview' });
  const emit = defineEmits(['register', 'prev', 'next']);

  const { createMessage } = useMessage();
  const userStore = useUserStore();
  const [registerFeedback, { openModal: openFeedbackModal }] = useModal();

  // 附件列表
  const attachmentFileList = ref<FileItem[]>([]);

  interface State {
    id: string;
    title: string;
    publisher: string;
    department: string;
    viewCount: number;
    publishTime: string;
    deadline: string;
    content: string;
    hasPrev: boolean;
    prevTitle: string;
    prevId: string;
    hasNext: boolean;
    nextTitle: string;
    nextId: string;
    isRequireFeedback: boolean; // 当前公告是否需要反馈
    userNeedFeedback: boolean; // 当前用户是否需要反馈
    hasFeedback: boolean; // 当前用户是否已反馈（0-否，1-是）
    type: string; // 公告类型
    scope: string; // 公告范围
    isTop: boolean; // 是否置顶
    attachment: string; // 附件fileId
    userId: string; // 发布人ID
    draftUser: string; // 发布人姓名
    attachmentName: string; // 附件名称
    attachmentDownload: boolean; // 是否允许下载
    attachmentUrl: any; // 附件对象
    isWatermark: boolean; // 是否显示水印
  }

  const state = reactive<State>({
    id: '',
    title: '',
    publisher: '',
    department: '',
    viewCount: 0,
    publishTime: '',
    deadline: '',
    content: '',
    hasPrev: false,
    prevTitle: '',
    prevId: '',
    hasNext: false,
    nextTitle: '',
    nextId: '',
    isRequireFeedback: false, // 当前公告是否需要反馈
    userNeedFeedback: false, // 当前用户是否需要反馈
    hasFeedback: false, // 当前用户是否已反馈（0-否，1-是）
    type: '', // 公告类型
    scope: '', // 公告范围
    isTop: false, // 是否置顶
    attachment: '', // 附件fileId
    userId: '', // 发布人ID
    draftUser: '', // 发布人姓名
    attachmentName: '', // 附件名称
    attachmentDownload: false, // 是否允许下载
    attachmentUrl: {}, //附件对象
    isWatermark: false, // 是否显示水印
  });

  function buildFileItem(file: any, fallbackId?: string): FileItem | null {
    if (!file) return null;
    const name = file.originalFilename || file.name || file.fileName || '未命名文件';
    const extension = file.ext || (file.fileName || file.name || '').split('.').pop() || '';
    const fileId = fallbackId || file.fileId || file.id || '';
    if (!fileId) return null;
    const size = Number(file.size || file.fileSize || 0);
    const filePath = file.filePath || (file.path && file.fileName ? `${file.path}${file.fileName}` : '');

    return {
      fileId,
      name,
      fileName: name,
      fileExtension: extension,
      fileSize: size,
      filePath,
      url: file.url || filePath,
    } as FileItem;
  }

  function updateAttachmentFileList(source?: any) {
    const files: FileItem[] = [];

    if (source) {
      // 优先处理 attachmentUrl 数组（多文件）
      if (Array.isArray(source.attachmentUrl) && source.attachmentUrl.length > 0) {
        source.attachmentUrl.forEach((item: any) => {
          const fileItem = buildFileItem(item, item.id);
          if (fileItem) files.push(fileItem);
        });
      } else if (source.attachment && source.attachmentUrl && !Array.isArray(source.attachmentUrl)) {
        // 兼容单个附件对象（attachmentUrl 是对象而非数组）
        const fileItem = buildFileItem(source.attachmentUrl, source.attachment);
        if (fileItem) files.push(fileItem);
      } else if (Array.isArray(source.attachmentList)) {
        // 兼容旧版本的 attachmentList 字段
        source.attachmentList.forEach((item: any) => {
          const fileItem = buildFileItem(item, item.fileId || item.id || source.attachment);
          if (fileItem) files.push(fileItem);
        });
      }
    }

    attachmentFileList.value = files;
  }

  // 标记是否已经提示过反馈，避免重复弹出
  let hasFeedbackPrompted = false;

  // 计算属性：是否显示反馈按钮
  const showFeedbackButton = computed(() => {
    // 公告需要反馈 且 当前用户需要反馈 时显示
    return state.isRequireFeedback && state.userNeedFeedback;
  });

  // 计算属性：反馈按钮文字
  const feedbackButtonText = computed(() => {
    return state.hasFeedback ? '修改反馈' : '反馈';
  });

  // 计算属性：水印文字内容
  const watermarkText = computed(() => {
    if (!state.isWatermark) return '';

    const userInfo = userStore.getUserInfo;
    const userName = userInfo?.userName || '未知用户';
    const userDept = userInfo?.organizeName || '未知部门';
    const viewTime = new Date().toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    return `${userName} ${userDept} ${viewTime}`;
  });

  const [registerModal, { setModalProps }] = useModalInner(async data => {
    setModalProps({ loading: true });

    // 重置反馈提示标记
    hasFeedbackPrompted = false;
    attachmentFileList.value = [];

    try {
      console.log('Preview组件接收到的数据:', data);

      // 保存上下篇导航信息
      let navigationInfo = {
        hasPrev: false,
        hasNext: false,
        prevId: '',
        prevTitle: '',
        nextId: '',
        nextTitle: '',
      };

      // 如果传入了列表数据，设置上一篇下一篇信息
      if (data.listData && data.currentIndex !== undefined) {
        const { listData, currentIndex } = data;
        console.log('处理列表数据:', {
          listDataLength: listData.length,
          currentIndex,
          listData: listData.map(item => ({ id: item.id, subject: item.subject })),
        });

        // 设置上一篇下一篇信息
        const hasPrev = currentIndex > 0;
        const hasNext = currentIndex < listData.length - 1;

        navigationInfo = {
          hasPrev,
          hasNext,
          prevId: hasPrev ? listData[currentIndex - 1].id : '',
          prevTitle: hasPrev ? listData[currentIndex - 1].subject : '',
          nextId: hasNext ? listData[currentIndex + 1].id : '',
          nextTitle: hasNext ? listData[currentIndex + 1].subject : '',
        };

        console.log('计算导航信息:', {
          currentIndex,
          listLength: listData.length,
          navigationInfo,
        });
      } else {
        console.log('没有传入列表数据或索引:', {
          hasListData: !!data.listData,
          currentIndex: data.currentIndex,
        });
      }

      // 如果传入了完整的预览数据，直接使用
      if (data.previewData) {
        const previewData = data.previewData;
        console.log('使用预览数据模式:', previewData);
        Object.assign(state, {
          id: previewData.id || 'preview',
          title: previewData.subject || previewData.title || '未设置标题', // 兼容subject和title
          publisher: previewData.draftUser || previewData.publisher || '未设置发布人', // 兼容draftUser和publisher
          department: previewData.draftDept || getDepartmentName(previewData.department) || '未设置处室', // 兼容draftDept和department
          viewCount: previewData.scanTotal || 0, // 接口文档中是scanTotal
          publishTime: previewData.draftTime
            ? formatDateTime(previewData.draftTime)
            : previewData.publishTime
            ? formatDateTime(previewData.publishTime)
            : '未设置发布时间', // 兼容draftTime和publishTime
          deadline: previewData.deadTime ? formatDateTime(previewData.deadTime) : previewData.deadline ? formatDateTime(previewData.deadline) : '无', // 兼容deadTime和deadline
          content: previewData.content || '<p style="color: #999;">暂无内容</p>',
          hasPrev: false, // 预览模式下不显示上下篇
          prevTitle: '',
          prevId: '',
          hasNext: false,
          nextTitle: '',
          nextId: '',
          isRequireFeedback: previewData.isRequireFeedback === 1 || previewData.isRequireFeedback === '1' || previewData.isRequireFeedback === true,
          userNeedFeedback: previewData.userNeedFeedback === 1 || previewData.userNeedFeedback === '1' || previewData.userNeedFeedback === true,
          hasFeedback: previewData.hasFeedback === 1 || previewData.hasFeedback === '1' || previewData.hasFeedback === true,
          type: previewData.bulletinType?.toString() || previewData.type || '', // 兼容bulletinType和type
          scope: getRangeScope(previewData.range) || previewData.scope || '', // 将数字range转换为scope
          isTop: previewData.isTop === 1 || previewData.isTop === '1' || previewData.isTop === true,
          attachment: previewData.attachment || '', // 附件fileId
          attachmentName: previewData.attachmentUrl?.fileName || '附件', // 附件名称
          attachmentDownload: previewData.isAttachmentDownload === 1 || previewData.isAttachmentDownload === '1' || previewData.isAttachmentDownload === true,
          attachmentUrl: previewData.attachmentUrl || {},
          userId: previewData.userId || '', // 发布人ID
          draftUser: previewData.draftUser || '', // 发布人姓名
          isWatermark: previewData.isWatermark === 1 || previewData.isWatermark === '1' || previewData.isWatermark === true,
        });
        updateAttachmentFileList(previewData);
        setModalProps({ loading: false });
        return;
      }

      // 如果只传入了ID，从API获取数据
      if (data.id) {
        const res = await getAnnouncementInfoApi({ id: data.id });

        if (res.code === 200) {
          const resData = res.data as any;

          // 获取用户真实姓名
          let publisherName = resData.draftUser;
          // if (resData.userId) {
          //   try {
          //     // 处理用户ID，去掉可能的--user后缀
          //     const realUserId = resData.userId.includes && resData.userId.includes('--user') ? resData.userId.replace('--user', '') : resData.userId;

          //     const userRes = await getSelectedList([realUserId]);
          //     if (userRes && userRes.data && userRes.data.list && userRes.data.list.length > 0) {
          //       publisherName = userRes.data.list[0].fullName || resData.draftUser;
          //     }
          //   } catch (error) {
          //     console.error('获取用户信息失败:', error);
          //     // 失败时使用原始值
          //   }
          // }

          Object.assign(state, {
            id: resData.id,
            title: resData.subject, // 接口文档中是subject
            publisher: publisherName, // 使用获取到的用户真实姓名
            department: resData.draftDept, // 接口文档中是draftDept
            viewCount: resData.scanTotal || 0, // 接口文档中是scanTotal
            publishTime: resData.draftTime ? formatDateTime(resData.draftTime) : resData.creatorTime ? formatDateTime(resData.creatorTime) : '', // 优先使用draftTime，其次creatorTime
            deadline: resData.deadTime ? formatDateTime(resData.deadTime) : '无', // 接口文档中是deadTime
            content: resData.content || '<p style="color: #999;">暂无内容</p>',
            // 使用计算出的导航信息，如果没有则使用API返回的信息
            hasPrev: navigationInfo.hasPrev || resData.hasPrev || false,
            prevTitle: navigationInfo.prevTitle || resData.prevTitle || '',
            prevId: navigationInfo.prevId || resData.prevId || '',
            hasNext: navigationInfo.hasNext || resData.hasNext || false,
            nextTitle: navigationInfo.nextTitle || resData.nextTitle || '',
            nextId: navigationInfo.nextId || resData.nextId || '',
            isRequireFeedback: resData.isRequireFeedback === 1 || resData.isRequireFeedback === '1' || resData.isRequireFeedback === true,
            userNeedFeedback: resData.userNeedFeedback === 1 || resData.userNeedFeedback === '1' || resData.userNeedFeedback === true,
            hasFeedback: resData.hasFeedback === 1 || resData.hasFeedback === '1' || resData.hasFeedback === true,
            type: resData.bulletinTypeName || '', // 公告类型名称
            scope: getRangeScope(resData.range), // 将数字range转换为scope
            isTop: resData.isTop === 1, // 是否置顶
            attachment: resData.attachment || '', // 附件fileId
            attachmentName: resData.attachmentUrl?.fileName || resData.attachmentFileName || '附件', // 附件名称
            attachmentDownload: resData.isAttachmentDownload === 1, // 是否允许下载
            attachmentUrl: resData.attachmentUrl || {},
            userId: resData.userId || '', // 发布人ID
            draftUser: resData.draftUser || '', // 发布人姓名
            isWatermark: resData.isWatermark === 1 || resData.isWatermark === '1' || resData.isWatermark === true,
          });

          updateAttachmentFileList(resData);

          console.log('最终设置的导航状态:', {
            hasPrev: state.hasPrev,
            hasNext: state.hasNext,
            prevTitle: state.prevTitle,
            nextTitle: state.nextTitle,
          });

          // 记录用户浏览行为
          try {
            await recordViewLogApi(resData.id);
            console.log('浏览记录已记录');
          } catch (error) {
            console.error('记录浏览行为失败:', error);
            // 记录失败不影响正常显示
          }
        } else {
          createMessage.error('获取公告详情失败');
          return;
        }
      }
    } catch (error) {
      console.error('获取公告详情失败:', error);
      createMessage.error('获取公告详情失败');
    } finally {
      setModalProps({ loading: false });
    }
  });

  // 格式化日期时间
  function formatDateTime(dateTime: any): string {
    if (!dateTime) return '';

    try {
      const date = new Date(dateTime);
      if (isNaN(date.getTime())) return dateTime.toString();

      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return dateTime.toString();
    }
  }

  // 获取部门名称
  function getDepartmentName(department: string): string {
    const departmentMap: Record<string, string> = {
      '1': '信息部',
      '2': '人事部',
      '3': '财务部',
      '4': '技术部',
    };
    return departmentMap[department] || department;
  }

  // 将数字range转换为scope字符串（根据接口文档）
  function getRangeScope(range: number | string): string {
    const rangeNum = typeof range === 'string' ? parseInt(range) : range;
    const rangeMap: Record<number, string> = {
      0: 'all', // 所有人
      1: 'department', // 本科室
      2: 'specific', // 特定人员
    };
    return rangeMap[rangeNum] || '';
  }

  // 查看上一篇
  function handlePrev() {
    if (!state.prevId) {
      createMessage.warning('没有上一篇公告了');
      return;
    }
    // 触发父组件处理上一篇逻辑
    emit('prev', state.prevId);
  }

  // 查看下一篇
  function handleNext() {
    if (!state.nextId) {
      createMessage.warning('没有下一篇公告了');
      return;
    }
    // 触发父组件处理下一篇逻辑
    emit('next', state.nextId);
  }

  // 反馈
  async function handleFeedback() {
    try {
      const currentUser = userStore.getUserInfo;
      const currentUserId = currentUser.userId;

      // 查询当前用户是否已有反馈记录
      const feedbackRes = await getCurrentUserFeedbackApi(state.id, currentUserId);

      let feedbackData: any = {
        bizId: state.id,
        bizTitle: state.title,
        userId: state.userId,
        draftUser: state.draftUser,
        receiverId: state.userId,
        receiverName: state.draftUser,
      };

      // 如果有反馈记录，则回填数据
      if (feedbackRes && feedbackRes.data) {
        const existingFeedback = feedbackRes.data;

        // 处理多附件回显
        const attachments: any[] = [];

        if (existingFeedback.attachmentInfo) {
          // 判断 attachmentInfo 是数组还是单个对象
          const attachmentInfoArray = Array.isArray(existingFeedback.attachmentInfo) ? existingFeedback.attachmentInfo : [existingFeedback.attachmentInfo];

          // 获取 attachment（可能是逗号分隔的字符串）
          const attachmentIds = existingFeedback.attachment
            ? existingFeedback.attachment
                .split(',')
                .map((id: string) => id.trim())
                .filter(Boolean)
            : [];

          // 遍历 attachmentInfo 数组，构建附件对象
          attachmentInfoArray.forEach((info: any, index: number) => {
            if (info) {
              attachments.push({
                fileId: attachmentIds[index] || info.fileId || info.id,
                name: info.originalFilename || info.fileName || info.name || '附件',
                fileName: info.originalFilename || info.fileName || info.name || '附件',
                fileExtension: info.ext || info.fileExtension || '',
                fileSize: info.size || info.fileSize || 0,
                filePath: info.filePath || (info.path && info.fileName ? `${info.path}${info.fileName}` : ''),
              });
            }
          });
        }

        feedbackData = {
          ...feedbackData,
          feedbackId: existingFeedback.id,
          feedbackContent: existingFeedback.feedbackContent || '',
          attachments: attachments,
        };
      }

      openFeedbackModal(true, feedbackData);
    } catch (error) {
      console.error('获取反馈信息失败:', error);
      openFeedbackModal(true, {
        bizId: state.id,
        bizTitle: state.title,
        userId: state.userId,
        draftUser: state.draftUser,
        receiverId: state.userId,
        receiverName: state.draftUser,
      });
    }
  }

  // 反馈确认回调
  async function handleFeedbackConfirm(data: any) {
    try {
      const userInfo = userStore.getUserInfo;

      // 构造反馈数据
      const feedbackData: BulletinFeedbackForm = {
        bulletinId: data.bizId,
        receiverId: data.receiverId,
        receiverName: data.receiverName,
        feedbackUserId: userInfo.userId || '',
        feedbackUserName: userInfo.userName || '',
        feedbackContent: data.feedbackContent,
        feedbackMaterials: '',
        feedbackSource: 'manual',
        attachment: data.attachment || '',
        attachmentInfo: data.attachmentInfo || '',
      };

      // 如果有反馈ID，表示是更新已有反馈
      if (data.feedbackId) {
        feedbackData.id = data.feedbackId;
      }

      await submitFeedbackApi(feedbackData);
      createMessage.success('反馈提交成功');

      // 更新反馈状态
      state.hasFeedback = true;
      // 重置提示标记
      hasFeedbackPrompted = false;
    } catch (error) {
      createMessage.error('反馈提交失败');
    }
  }

  // 关闭前判断是否需要反馈
  async function handleBeforeClose() {
    // 公告需要反馈 且 当前用户需要反馈 且 用户未反馈，并且还没有提示过，则弹出反馈弹窗
    if (state.isRequireFeedback && state.userNeedFeedback && !state.hasFeedback && !hasFeedbackPrompted) {
      // 标记已经提示过
      hasFeedbackPrompted = true;

      // 使用setTimeout确保弹窗能正常显示
      setTimeout(async () => {
        handleFeedback();
      }, 100);
      return false; // 阻止关闭
    }
    return true; // 允许关闭
  }

  // 打印
  function handlePrint() {
    // 创建打印窗口
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      createMessage.error('无法打开打印窗口，请检查浏览器设置');
      return;
    }

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${state.title}</title>
        <style>
          body {
            font-family: "Microsoft YaHei", Arial, sans-serif;
            padding: 20px;
            line-height: 1.6;
          }
          h1 {
            text-align: center;
            color: #333;
            font-size: 24px;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #3772FF;
          }
          .meta-info {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
            margin-bottom: 20px;
            padding: 10px 0;
            font-size: 14px;
            color: #666;
            border-bottom: 1px solid #e8e8e8;
          }
          .meta-item {
            display: inline-flex;
            white-space: nowrap;
          }
          .meta-label {
            color: #666;
          }
          .meta-value {
            color: #666;
          }
          .content {
            margin-top: 20px;
            font-size: 14px;
            color: #333;
          }
          .content img {
            max-width: 100%;
            height: auto;
          }
          .content table {
            width: 100%;
            border-collapse: collapse;
            margin: 10px 0;
          }
          .content table td,
          .content table th {
            border: 1px solid #ddd;
            padding: 8px;
          }
          .content table th {
            background-color: #f5f5f5;
            font-weight: bold;
          }
          @media print {
            body {
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        <h1>${state.title}</h1>
        <div class="meta-info">
          <div class="meta-item">
            <span class="meta-label">发布人：</span>
            <span class="meta-value">${state.publisher}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">发布处室：</span>
            <span class="meta-value">${state.department}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">浏览次数：</span>
            <span class="meta-value">${state.viewCount} 次</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">发布时间：</span>
            <span class="meta-value">${state.publishTime}</span>
          </div>
        </div>
        <div class="content">
          ${state.content}
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();

    // 等待内容加载完成后打印
    printWindow.onload = function () {
      printWindow.print();
      // 打印完成后关闭窗口
      printWindow.onafterprint = function () {
        printWindow.close();
      };
    };
  }
</script>

<style lang="less" scoped>
  // 全局样式：移除模态框内容区域的默认 padding
  :deep(.announcement-preview-modal) {
    .ant-modal-body {
      padding: 0 !important;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      height: 100%;
    }
  }

  :deep(.announcement-preview-modal:not(.fullscreen-modal)) {
    .ant-modal-body {
      max-height: calc(100vh - 250px);
    }

    .announcement-preview {
      max-height: calc(100vh - 250px);
      min-height: 500px;
    }
  }

  :deep(.fullscreen-modal.announcement-preview-modal) {
    .ant-modal-body {
      max-height: none;
    }

    .announcement-preview {
      max-height: none;
      min-height: 0;
      height: 100%;
    }

    .fixed-header {
      padding: 20px 32px 0;

      .meta-info {
        padding: 12px 0 16px;
        gap: 20px;
      }
    }

    .scrollable-content {
      padding: 20px 32px 16px;
    }

    .fixed-footer {
      padding: 16px 32px;
    }
  }

  .announcement-preview {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;

    // 固定头部区域
    .fixed-header {
      flex-shrink: 0;
      padding: 30px 40px 0;
      background: #fff;
      border-bottom: 1px solid #f0f0f0;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
      z-index: 1;

      .announcement-title {
        text-align: center;
        color: #ff0000;
        font-size: 26px;
        font-weight: bold;
        line-height: 1.6;
        margin-bottom: 0;
        padding-bottom: 20px;
        border-bottom: 3px solid #ff0000;
      }

      .meta-info {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 30px;
        padding: 15px 0 20px;
        font-size: 14px;
        color: #333;

        .meta-item {
          display: inline-flex;
          white-space: nowrap;

          .meta-label {
            color: #333;
          }

          .meta-value {
            color: #333;
          }
        }
      }
    }

    // 可滚动内容区域
    .scrollable-content {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 30px 40px;
      position: relative;

      // 自定义滚动条样式
      &::-webkit-scrollbar {
        width: 8px;
      }

      &::-webkit-scrollbar-track {
        background: #f1f1f1;
        border-radius: 4px;
      }

      &::-webkit-scrollbar-thumb {
        background: #888;
        border-radius: 4px;

        &:hover {
          background: #555;
        }
      }

      // 水印样式
      &.has-watermark {
        position: relative;

        // 使用伪元素创建重复水印背景
        &::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: none;
          z-index: 1;
          background-image: var(--watermark-pattern);
          background-repeat: repeat;
          background-size: 400px 400px;
        }
      }
    }

    // 固定底部操作栏
    .fixed-footer {
      flex-shrink: 0;
      padding: 20px 40px;
      background: #fff;
      border-top: 1px solid #f0f0f0;
      box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.06);
      z-index: 1;
    }

    .announcement-content {
      min-height: 300px;
      padding: 0;
      font-size: 14px;
      line-height: 1.8;
      color: #333;
      position: relative;
      z-index: 3; // 确保内容在水印之上

      :deep(img) {
        max-width: 100%;
        height: auto;
        display: block;
        margin: 10px auto;
      }

      :deep(table) {
        width: 100%;
        border-collapse: collapse;
        margin: 10px 0;

        td,
        th {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: left;
        }

        th {
          background-color: #f5f5f5;
          font-weight: bold;
        }
      }

      :deep(p) {
        margin-bottom: 12px;
      }

      :deep(h1),
      :deep(h2),
      :deep(h3),
      :deep(h4),
      :deep(h5),
      :deep(h6) {
        margin-top: 20px;
        margin-bottom: 12px;
        font-weight: 600;
        line-height: 1.4;
      }

      :deep(ul),
      :deep(ol) {
        padding-left: 30px;
        margin-bottom: 12px;
      }
    }

    .attachment-section {
      margin-top: 30px;
      padding: 20px;
      background-color: #f8f9fa;
      border: 1px solid #e8e8e8;
      border-radius: 6px;

      .attachment-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 16px;
        font-weight: 600;
        color: #333;
        margin-bottom: 15px;
        padding-bottom: 10px;
        border-bottom: 1px solid #e8e8e8;
      }

      .attachment-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        background-color: #fff;
        border: 1px solid #d9d9d9;
        border-radius: 4px;

        .attachment-info {
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;

          .file-icon {
            font-size: 20px;
            color: #1890ff;
          }

          .attachment-name {
            font-size: 14px;
            color: #333;
            font-weight: 500;
          }
        }
      }
    }

    .footer-actions {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;

      .left-actions {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 8px;

        .nav-item {
          line-height: 1.5;
        }
      }

      .right-actions {
        flex-shrink: 0;
      }
    }
  }
</style>
