<template>
  <div class="comment-enhanced">
    <ScrollContainer v-loading="loading" ref="scrollRef" class="comment-enhanced-main">
      <div class="comment-list">
        <!-- 评论项 -->
        <div v-for="item in list" :key="item.id" class="comment-item">
          <!-- 主评论 -->
          <div class="comment-main">
            <a-avatar :size="32" :src="getAvatarUrl(item.creatorUserHeadIcon)" class="comment-avatar">
              {{ item.creatorUser?.charAt(0) }}
            </a-avatar>
            <div class="comment-body">
              <div class="comment-header">
                <span class="comment-user">{{ item.creatorUser }}</span>
                <span v-if="item.replyUser" class="comment-reply-info">
                  回复 <span class="reply-target">{{ item.replyUser }}</span>
                  <a-tooltip v-if="item.replyText">
                    <template #title>
                      <div v-html="item.replyText"></div>
                    </template>
                    <MessageOutlined class="reply-icon" />
                  </a-tooltip>
                </span>
                <span v-if="item.atUsers && item.atUsers.length" class="comment-at-info">
                  @ <span v-for="(u, ui) in item.atUsers" :key="ui" class="at-user">{{ u.fullName }}</span
                  >：
                </span>
                <span class="comment-time">{{ item.creatorTime }}</span>
              </div>
              <div class="comment-content" v-html="item.isDel == 2 ? '该评论已被删除' : item.text"></div>
              <!-- 图片附件 -->
              <div class="comment-attachments" v-if="item.isDel != 2 && (item.imageList?.length || item.fileList?.length)">
                <div class="comment-images" v-if="item.imageList?.length">
                  <img
                    v-for="(img, imgIdx) in item.imageList"
                    :key="imgIdx"
                    :src="apiUrl + img.url"
                    class="comment-image"
                    @click="handlePreview(item.imageList, imgIdx)" />
                </div>
                <div class="comment-files" v-if="item.fileList?.length">
                  <zhpt-upload-file v-model:value="item.fileList" detailed disabled />
                </div>
              </div>
              <!-- 操作按钮 -->
              <div class="comment-actions" v-if="item.isDel != 2">
                <a-popconfirm title="确定删除该评论？" @confirm="handleDel(item.id)" v-if="item.isDel == 1">
                  <a class="action-btn delete-btn">删除</a>
                </a-popconfirm>
                <a class="action-btn" @click="handleReply(item)">回复</a>
                <a class="action-btn" :class="{ liked: item.isLiked }" @click="handleLike(item)">
                  <LikeOutlined />
                  <span v-if="item.likeCount">{{ item.likeCount }}</span>
                </a>
              </div>
              <!-- 回复输入框 -->
              <div class="reply-input-wrapper" v-if="item.replyActive">
                <a-input v-model:value="replyContent" :placeholder="'回复' + item.creatorUser + '：'" @pressEnter="submitReply(item)">
                  <template #suffix>
                    <div class="reply-input-actions">
                      <a-popover placement="topLeft" trigger="click" overlayClassName="emoji-popover" v-model:visible="replyEmojiVisible">
                        <template #content>
                          <div class="emoji-picker" style="width: 300px; max-height: 200px; overflow-y: auto; display: grid; grid-template-columns: repeat(10, 1fr); gap: 4px">
                            <span v-for="(emoji, ei) in emojiList" :key="ei" class="emoji-item" @click="selectReplyEmoji(emoji)">
                              <img :src="'/resource/emoji/' + emoji.url" />
                            </span>
                          </div>
                        </template>
                        <SmileOutlined class="action-icon" />
                      </a-popover>
                      <a-upload
                        v-model:file-list="replyImgList"
                        accept="image/*"
                        :show-upload-list="false"
                        :max-count="9"
                        :action="getAction"
                        :headers="getHeaders"
                        :before-upload="beforeReplyUpload"
                        @change="handleReplyImgChange"
                      >
                        <PictureOutlined class="action-icon" />
                      </a-upload>
                      <a-button type="primary" size="small" @click="submitReply(item)" :loading="replyLoading"> 回复 </a-button>
                    </div>
                  </template>
                </a-input>
                <!-- 回复已上传的图片 -->
                <div class="reply-img-list" v-if="replyImageData.length">
                  <div class="img-item" v-for="(img, imgIdx) in replyImageData" :key="imgIdx">
                    <img :src="apiUrl + img.url" />
                    <div class="badge" @click.stop="handleReplyImgRemove(imgIdx)">
                      <CloseOutlined />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <!-- 右侧操作图标 -->
            <div class="comment-side-actions">
              <MessageOutlined class="side-icon" @click="handleReply(item)" />
              <LikeOutlined class="side-icon" :class="{ liked: item.isLiked }" @click="handleLike(item)" />
            </div>
          </div>
          <!-- 子回复列表 -->
          <div class="comment-replies" v-if="item.children && item.children.length">
            <div v-for="reply in item.children" :key="reply.id" class="reply-item">
              <a-avatar :size="24" :src="getAvatarUrl(reply.creatorUserHeadIcon)" class="reply-avatar">
                {{ reply.creatorUser?.charAt(0) }}
              </a-avatar>
              <div class="reply-body">
                <div class="reply-header">
                  <span class="reply-user">{{ reply.creatorUser }}</span>
                  <span v-if="reply.replyUser" class="reply-to">
                    回复 <span class="reply-target">{{ reply.replyUser }}</span>
                  </span>
                  <span class="reply-time">{{ reply.creatorTime }}</span>
                </div>
                <div class="reply-content" v-html="reply.text"></div>
                <div class="reply-actions">
                  <a-popconfirm title="确定删除该回复？" @confirm="handleDel(reply.id)" v-if="reply.isDel == 1">
                    <a class="action-btn delete-btn">删除</a>
                  </a-popconfirm>
                  <a class="action-btn" @click="handleReply(reply, item)">回复</a>
                </div>
                <!-- 子回复输入框 -->
                <div class="reply-input-wrapper" v-if="reply.replyActive">
                  <a-input v-model:value="replyContent" :placeholder="'回复' + reply.creatorUser + '：'" @pressEnter="submitReply(reply, item)">
                    <template #suffix>
                      <a-button type="primary" size="small" @click="submitReply(reply, item)" :loading="replyLoading"> 回复 </a-button>
                    </template>
                  </a-input>
                </div>
              </div>
              <div class="reply-side-actions">
                <MessageOutlined class="side-icon" @click="handleReply(reply, item)" />
                <LikeOutlined class="side-icon" :class="{ liked: reply.isLiked }" @click="handleLike(reply)" />
              </div>
            </div>
          </div>
        </div>
        <zhpt-empty v-if="!list.length && !loading" description="暂无评论" />
      </div>
    </ScrollContainer>
    <!-- 底部输入区 -->
    <div class="comment-footer">
      <a-textarea v-model:value="inputContent" placeholder="请输入" :autoSize="{ minRows: 2, maxRows: 4 }" :maxlength="500" showCount ref="inputRef" />
      <!-- 已上传的图片预览 -->
      <div class="comment-img-list" v-if="imageData.length">
        <div class="img-item" v-for="(item, i) in imageData" :key="i">
          <img :src="apiUrl + item.url" @click="handlePreviewUpload(i)" />
          <div class="badge" @click.stop="handleImgRemove(i)">
            <CloseOutlined />
          </div>
        </div>
      </div>
      <!-- 已上传的附件 -->
      <zhpt-upload-file ref="uploadFileRef" v-model:value="fileData" :limit="9" detailed class="comment-upload-file" />
      <div class="footer-actions">
        <div class="footer-left">
          <a-tooltip title="@某人">
            <span class="footer-icon at-icon" @click="openSelectUser">@</span>
          </a-tooltip>
          <a-upload
            v-model:file-list="imgList"
            accept="image/*"
            :show-upload-list="false"
            multiple
            :max-count="9"
            :action="getAction"
            :headers="getHeaders"
            :before-upload="beforeUpload"
            @change="handleImgChange">
            <a-tooltip title="上传图片">
              <PictureOutlined class="footer-icon" />
            </a-tooltip>
          </a-upload>
          <a-tooltip title="上传附件">
            <PaperClipOutlined class="footer-icon" @click="uploadFile" />
          </a-tooltip>
          <a-popover placement="topLeft" trigger="click" overlayClassName="emoji-popover" v-model:visible="emojiVisible">
            <template #content>
              <div
                class="emoji-picker"
                style="width: 300px; max-height: 200px; overflow-y: auto; display: grid; grid-template-columns: repeat(10, 1fr); gap: 4px">
                <span v-for="(emoji, i) in emojiList" :key="i" class="emoji-item" @click="selectEmoji(emoji)">
                  <img :src="'/resource/emoji/' + emoji.url" />
                </span>
              </div>
            </template>
            <a-tooltip title="表情">
              <SmileOutlined class="footer-icon" />
            </a-tooltip>
          </a-popover>
        </div>
        <div class="footer-right">
          <a-button @click="handleCancel">取消</a-button>
          <a-button type="primary" @click="handleSend" :loading="sendLoading" :disabled="!inputContent.trim() && !imageData.length && !fileData.length">
            发送
          </a-button>
        </div>
      </div>
    </div>
    <!-- @用户选择弹窗 -->
    <FlowUserModal :taskId="taskId" @register="registerUserModal" @confirm="handleSelectUser" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';
  import { ScrollContainer, ScrollActionType } from '/@/components/Container';
  import { useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useGlobSetting } from '/@/hooks/setting';
  import { createImgPreview } from '/@/components/Preview/index';
  import { getCommentList, createComment, delComment } from '/@/api/workFlow/flowEngine';
  import { formatToDateTime } from '/@/utils/dateUtil';
  import { getToken } from '/@/utils/auth';
  import { MessageOutlined, LikeOutlined, SmileOutlined, PictureOutlined, PaperClipOutlined, CloseOutlined } from '@ant-design/icons-vue';
  import { Upload as AUpload } from 'ant-design-vue';
  import type { UploadChangeParam, UploadFile } from 'ant-design-vue';
  import FlowUserModal from './modal/FlowUserModal.vue';
  import emojiJson from '/@/layouts/default/header/components/chat/emoji.json';

  const props = defineProps({
    taskId: { type: String, default: '' },
  });

  const emit = defineEmits(['close']);

  const { createMessage } = useMessage();
  const globSetting = useGlobSetting();
  const apiUrl = ref(globSetting.apiUrl);

  const scrollRef = ref<Nullable<ScrollActionType>>(null);
  const inputRef = ref<any>(null);
  const uploadFileRef = ref<any>(null);
  const [registerUserModal, { openModal: openUserModal }] = useModal();

  const loading = ref(false);
  const sendLoading = ref(false);
  const replyLoading = ref(false);
  const list = ref<any[]>([]);
  const inputContent = ref('');
  const replyContent = ref('');
  const emojiVisible = ref(false);
  const emojiList = emojiJson;
  const currentReplyTarget = ref<any>(null);

  // 图片和附件上传相关
  const imgList = ref<UploadFile[]>([]);
  const imgUploading = ref(false);
  const imageData = ref<any[]>([]);
  const fileData = ref<any[]>([]);

  // 回复框的图片和表情
  const replyEmojiVisible = ref(false);
  const replyImgList = ref<UploadFile[]>([]);
  const replyImageData = ref<any[]>([]);

  // 上传配置
  const getAction = computed(() => globSetting.uploadUrl + '/annexpic');
  const getHeaders = computed(() => ({ Authorization: getToken() as string }));

  function getAvatarUrl(icon: string) {
    if (!icon) return '';
    return apiUrl.value + icon;
  }

  function replaceEmoji(str: string) {
    if (!str) return '';
    return str.replace(/\[([^(\]|\[)]*)\]/g, item => {
      for (const row of emojiJson) {
        if (row.alt === item) {
          return `<img src="/resource/emoji/${row.url}" class="comment-emoji" />`;
        }
      }
      return item;
    });
  }

  async function loadList() {
    if (!props.taskId) return;
    loading.value = true;
    try {
      const res = await getCommentList({ taskId: props.taskId, currentPage: 1, pageSize: 100000, sort: 'desc' });
      const rawList = res.data?.list || [];
      // 处理数据，构建树形结构
      list.value = rawList.map((item: any) => ({
        ...item,
        text: replaceEmoji(item.text),
        replyText: replaceEmoji(item.replyText),
        fileList: item.file ? JSON.parse(item.file) : [],
        imageList: item.image ? JSON.parse(item.image) : [],
        creatorTime: formatToDateTime(item.creatorTime),
        replyActive: false,
        children: [], // 子回复
      }));
    } catch (error) {
      console.error('加载评论失败:', error);
    } finally {
      loading.value = false;
    }
  }

  function handleReply(item: any, parent?: any) {
    // 关闭其他回复框
    list.value.forEach(c => {
      c.replyActive = false;
      c.children?.forEach((r: any) => (r.replyActive = false));
    });
    item.replyActive = true;
    replyContent.value = '';
    currentReplyTarget.value = { item, parent };
  }

  async function submitReply(item: any, _parent?: any) {
    if (!replyContent.value.trim() && !replyImageData.value.length) return;
    replyLoading.value = true;
    try {
      await createComment({
        text: replyContent.value,
        taskId: props.taskId,
        replyId: item.id,
        file: '[]',
        image: JSON.stringify(replyImageData.value),
      });
      createMessage.success('回复成功');
      item.replyActive = false;
      replyContent.value = '';
      clearReplyUploadData();
      loadList();
    } catch (error) {
      console.error('回复失败:', error);
    } finally {
      replyLoading.value = false;
    }
  }

  async function handleDel(id: string) {
    try {
      await delComment(id);
      createMessage.success('删除成功');
      loadList();
    } catch (error) {
      console.error('删除失败:', error);
    }
  }

  function handleLike(item: any) {
    // TODO: 调用点赞接口
    item.isLiked = !item.isLiked;
    item.likeCount = (item.likeCount || 0) + (item.isLiked ? 1 : -1);
    createMessage.info('点赞功能接口待实现');
  }

  function handlePreview(imageList: any[], index: number) {
    const urls = imageList.map(img => apiUrl.value + img.url);
    createImgPreview({ imageList: urls, index });
  }

  function openSelectUser() {
    openUserModal(true, {});
  }

  function handleSelectUser(users: any[]) {
    if (!users?.length) return;
    const atStr = users.map(u => `@{${u.fullName}}`).join('');
    inputContent.value += atStr;
    inputRef.value?.focus();
  }

  function selectEmoji(emoji: any) {
    inputContent.value += emoji.alt;
    emojiVisible.value = false;
    inputRef.value?.focus();
  }

  // 回复框选择表情
  function selectReplyEmoji(emoji: any) {
    replyContent.value += emoji.alt;
    replyEmojiVisible.value = false;
  }

  // 回复框图片上传前校验
  function beforeReplyUpload(file: any) {
    const isTopLimit = replyImageData.value.length >= 9;
    if (isTopLimit) {
      createMessage.error('最多可以上传9张图片');
      return AUpload.LIST_IGNORE;
    }
    const isRightSize = file.size < 10 * 1024 * 1024;
    if (!isRightSize) {
      createMessage.error('图片大小超过10MB');
      return AUpload.LIST_IGNORE;
    }
    return isRightSize;
  }

  // 回复框图片上传状态变化
  function handleReplyImgChange({ file }: UploadChangeParam) {
    if (file.status === 'done' && file.response?.code === 200) {
      replyImageData.value.push({
        name: file.name,
        fileId: file.response.data.name,
        url: file.response.data.url,
      });
    } else if (file.status === 'error') {
      replyImgList.value = replyImgList.value.filter((o) => o.uid !== file.uid);
      createMessage.error('上传失败');
    }
  }

  // 移除回复框已上传的图片
  function handleReplyImgRemove(index: number) {
    replyImageData.value.splice(index, 1);
    replyImgList.value.splice(index, 1);
  }

  // 清空回复框上传数据
  function clearReplyUploadData() {
    replyImgList.value = [];
    replyImageData.value = [];
  }

  // 图片上传前校验
  function beforeUpload(file: any) {
    const isTopLimit = imageData.value.length >= 9;
    if (isTopLimit) {
      createMessage.error('最多可以上传9张图片');
      return AUpload.LIST_IGNORE;
    }
    const isRightSize = file.size < 10 * 1024 * 1024;
    if (!isRightSize) {
      createMessage.error('图片大小超过10MB');
      return AUpload.LIST_IGNORE;
    }
    const isAccept = new RegExp('image/*').test(file.type);
    if (!isAccept) {
      createMessage.error('请上传图片');
      return AUpload.LIST_IGNORE;
    }
    return isRightSize && isAccept;
  }

  // 图片上传状态变化
  function handleImgChange({ file }: UploadChangeParam) {
    if (file.status === 'uploading') {
      imgUploading.value = true;
      return;
    }
    if (file.status === 'error') {
      imgUploading.value = false;
      imgList.value = imgList.value.filter(o => o.uid !== file.uid);
      createMessage.error('上传失败');
      return;
    }
    if (file.status === 'done') {
      imgUploading.value = false;
      if (file.response.code === 200) {
        const isTopLimit = imageData.value.length >= 9;
        if (isTopLimit) {
          createMessage.error('最多可以上传9张图片');
          return;
        }
        imageData.value.push({
          name: file.name,
          fileId: file.response.data.name,
          url: file.response.data.url,
        });
      } else {
        imgList.value = imgList.value.filter(o => o.uid !== file.uid);
        createMessage.error(file.response.msg);
      }
    }
  }

  // 移除已上传的图片
  function handleImgRemove(index: number) {
    imageData.value.splice(index, 1);
    imgList.value.splice(index, 1);
  }

  // 预览已上传的图片
  function handlePreviewUpload(index: number) {
    const urls = imageData.value.map(o => apiUrl.value + o.url);
    createImgPreview({ imageList: urls, index });
  }

  // 上传附件
  function uploadFile() {
    if (fileData.value.length >= 9) {
      createMessage.error('最多可以上传9个文件');
      return;
    }
    uploadFileRef.value?.uploadFile();
  }

  // 清空上传数据
  function clearUploadData() {
    imgList.value = [];
    imageData.value = [];
    fileData.value = [];
  }

  function handleCancel() {
    inputContent.value = '';
    emit('close');
  }

  async function handleSend() {
    if (!inputContent.value.trim() && !imageData.value.length && !fileData.value.length) return;
    sendLoading.value = true;
    try {
      await createComment({
        text: inputContent.value,
        taskId: props.taskId,
        replyId: '',
        file: JSON.stringify(fileData.value),
        image: JSON.stringify(imageData.value),
      });
      createMessage.success('发送成功');
      inputContent.value = '';
      clearUploadData();
      loadList();
    } catch (error) {
      console.error('发送失败:', error);
    } finally {
      sendLoading.value = false;
    }
  }

  onMounted(() => {
    loadList();
  });
</script>

<style lang="less" scoped>
  .comment-enhanced {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: #fff;

    .comment-enhanced-main {
      flex: 1;
      overflow: auto;
      padding: 16px;
    }

    .comment-list {
      .comment-item {
        margin-bottom: 16px;

        .comment-main {
          display: flex;
          gap: 12px;

          .comment-avatar {
            flex-shrink: 0;
          }

          .comment-body {
            flex: 1;
            min-width: 0;

            .comment-header {
              display: flex;
              align-items: center;
              flex-wrap: wrap;
              gap: 8px;
              margin-bottom: 4px;

              .comment-user {
                font-weight: 500;
                color: #333;
              }

              .comment-reply-info {
                color: #999;

                .reply-target {
                  color: #1890ff;
                }

                .reply-icon {
                  margin-left: 4px;
                  cursor: pointer;
                }
              }

              .comment-at-info {
                color: #999;

                .at-user {
                  color: #1890ff;
                }
              }

              .comment-time {
                color: #999;
                font-size: 12px;
              }
            }

            .comment-content {
              color: #333;
              line-height: 1.6;
              word-break: break-word;

              :deep(.comment-emoji) {
                width: 20px;
                height: 20px;
                vertical-align: middle;
              }
            }

            .comment-attachments {
              margin-top: 8px;

              .comment-images {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;

                .comment-image {
                  width: 80px;
                  height: 80px;
                  object-fit: cover;
                  border-radius: 4px;
                  cursor: pointer;

                  &:hover {
                    opacity: 0.8;
                  }
                }
              }
            }

            .comment-actions {
              margin-top: 8px;
              display: flex;
              gap: 16px;

              .action-btn {
                color: #999;
                font-size: 12px;
                cursor: pointer;

                &:hover {
                  color: #1890ff;
                }

                &.delete-btn:hover {
                  color: #ff4d4f;
                }

                &.liked {
                  color: #1890ff;
                }
              }
            }

            .reply-input-wrapper {
              margin-top: 8px;
              background: #f6ffed;
              border: 1px solid #b7eb8f;
              border-radius: 4px;
              padding: 8px;

              :deep(.ant-input) {
                background: transparent;
                border: none;
                box-shadow: none;

                &:focus {
                  box-shadow: none;
                }
              }

              .reply-input-actions {
                display: flex;
                align-items: center;
                gap: 8px;

                .action-icon {
                  cursor: pointer;
                  color: #999;

                  &:hover {
                    color: #1890ff;
                  }
                }
              }

              .reply-img-list {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                margin-top: 8px;

                .img-item {
                  position: relative;
                  width: 50px;
                  height: 50px;

                  img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    border-radius: 4px;
                  }

                  .badge {
                    position: absolute;
                    top: -6px;
                    right: -6px;
                    width: 14px;
                    height: 14px;
                    background: #ff4d4f;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    color: #fff;
                    font-size: 8px;

                    &:hover {
                      background: #ff7875;
                    }
                  }
                }
              }
            }
          }

          .comment-side-actions {
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding-top: 4px;

            .side-icon {
              color: #ccc;
              cursor: pointer;

              &:hover {
                color: #1890ff;
              }

              &.liked {
                color: #1890ff;
              }
            }
          }
        }

        .comment-replies {
          margin-left: 44px;
          margin-top: 12px;
          padding-left: 12px;
          border-left: 2px solid #f0f0f0;

          .reply-item {
            display: flex;
            gap: 8px;
            margin-bottom: 12px;

            &:last-child {
              margin-bottom: 0;
            }

            .reply-avatar {
              flex-shrink: 0;
            }

            .reply-body {
              flex: 1;
              min-width: 0;

              .reply-header {
                display: flex;
                align-items: center;
                gap: 8px;
                margin-bottom: 4px;

                .reply-user {
                  font-weight: 500;
                  color: #333;
                  font-size: 13px;
                }

                .reply-to {
                  color: #999;
                  font-size: 13px;

                  .reply-target {
                    color: #1890ff;
                  }
                }

                .reply-time {
                  color: #999;
                  font-size: 12px;
                }
              }

              .reply-content {
                color: #333;
                font-size: 13px;
                line-height: 1.5;
              }

              .reply-actions {
                margin-top: 4px;
                display: flex;
                gap: 12px;

                .action-btn {
                  color: #999;
                  font-size: 12px;
                  cursor: pointer;

                  &:hover {
                    color: #1890ff;
                  }

                  &.delete-btn:hover {
                    color: #ff4d4f;
                  }
                }
              }

              .reply-input-wrapper {
                margin-top: 8px;
                background: #f6ffed;
                border: 1px solid #b7eb8f;
                border-radius: 4px;
                padding: 8px;
              }
            }

            .reply-side-actions {
              display: flex;
              gap: 8px;
              padding-top: 4px;

              .side-icon {
                color: #ccc;
                font-size: 12px;
                cursor: pointer;

                &:hover {
                  color: #1890ff;
                }

                &.liked {
                  color: #1890ff;
                }
              }
            }
          }
        }
      }
    }

    .comment-footer {
      border-top: 1px solid #e8e8e8;
      padding: 12px 16px;
      background: #fff;

      :deep(.ant-input-textarea-show-count::after) {
        position: absolute;
        right: 8px;
        bottom: 4px;
      }

      .comment-img-list {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;

        .img-item {
          position: relative;
          width: 60px;
          height: 60px;

          img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: 4px;
            cursor: pointer;
          }

          .badge {
            position: absolute;
            top: -6px;
            right: -6px;
            width: 16px;
            height: 16px;
            background: #ff4d4f;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            color: #fff;
            font-size: 10px;

            &:hover {
              background: #ff7875;
            }
          }
        }
      }

      .comment-upload-file {
        margin-top: 8px;
      }

      .footer-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 8px;

        .footer-left {
          display: flex;
          align-items: center;
          gap: 16px;

          .footer-icon {
            font-size: 18px;
            color: #999;
            cursor: pointer;

            &:hover {
              color: #1890ff;
            }
          }

          .at-icon {
            font-size: 16px;
            font-weight: bold;
          }
        }

        .footer-right {
          display: flex;
          gap: 8px;
        }
      }
    }

    .emoji-picker {
      width: 300px;
      max-height: 200px;
      overflow-y: auto;
      display: grid;
      grid-template-columns: repeat(10, 1fr);
      gap: 4px;

      .emoji-item {
        width: 28px;
        height: 28px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;

        &:hover {
          background: #f0f0f0;
        }

        img {
          width: 20px;
          height: 20px;
        }
      }
    }
  }
</style>
