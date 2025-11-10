<template>
  <div class="quick-questions">
    <div class="questions-list" :class="{ 'with-arrows': showArrows }">
      <div v-for="(question, index) in currentQuestions" :key="index" class="question-item" @click="handleQuestionClick(question)">
        <img v-if="question.emoji === 'fire'" :src="getFireIcon(index)" class="question-icon-img" alt="" />
        <span v-else-if="question.emoji" class="question-emoji">{{ question.emoji }}</span>
        <span class="question-text">{{ question.text }}</span>
        <span v-if="showArrows" class="question-arrow">›</span>
      </div>
    </div>

    <button v-if="showRefresh" class="refresh-btn" @click="handleRefresh">
      <img src="/@/assets/AI-icons/change_green.png" class="refresh-icon-img" style="width: 14.5px; height: 14.5px" alt="换一批" />
      <span class="refresh-text">换一批</span>
    </button>
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import fire1 from '/@/assets/AI-icons/fire1.png';
  import fire2 from '/@/assets/AI-icons/fire2.png';
  import fire3 from '/@/assets/AI-icons/fire3.png';

  interface Question {
    text: string;
    emoji?: string;
  }

  interface Props {
    showArrows?: boolean;
    showRefresh?: boolean;
    count?: number;
  }

  const props = withDefaults(defineProps<Props>(), {
    showArrows: false,
    showRefresh: true,
    count: 5,
  });

  const emit = defineEmits<{
    questionClick: [question: Question];
    refresh: [];
  }>();

  // 预设问题库
  const questionBank: Question[] = [
    { text: '我要签到', emoji: 'fire' },
    { text: '查询所有的邮件收件', emoji: 'fire' },
    { text: '我的待处理文档', emoji: 'fire' },
    { text: '我要出差', emoji: 'fire' },
    { text: '请帮我发起请假流程', emoji: 'fire' },
    { text: '明天家中有事请假一天', emoji: 'fire' },
    { text: '帮我查看本月考勤', emoji: 'fire' },
    { text: '我的会议安排', emoji: 'fire' },
    { text: '本周工作总结', emoji: 'fire' },
    { text: '申请加班', emoji: 'fire' },
    { text: '报销申请流程', emoji: 'fire' },
    { text: '查看公告通知', emoji: 'fire' },
  ];

  const currentQuestions = ref<Question[]>([]);

  // 随机获取问题
  function getRandomQuestions(count: number): Question[] {
    const shuffled = [...questionBank].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  function handleQuestionClick(question: Question) {
    emit('questionClick', question);
  }

  // 获取火焰图标（循环使用1-3）
  function getFireIcon(index: number): string {
    const icons = [fire1, fire2, fire3];
    return icons[index % 3];
  }

  function handleRefresh() {
    currentQuestions.value = getRandomQuestions(props.count);
    emit('refresh');
  }

  onMounted(() => {
    currentQuestions.value = getRandomQuestions(props.count);
  });

  defineExpose({
    refresh: handleRefresh,
  });
</script>

<style lang="less" scoped>
  .quick-questions {
    width: 100%;

    .questions-list {
      display: flex;
      flex-direction: column;
    }

    .question-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 15px 0;
      background: transparent;
      color: #cccccc;
      font-size: 15px;
      cursor: pointer;
      transition: all 0.3s ease;
      text-align: center;
      justify-content: center;

      &:hover {
        color: #999999;
      }

      .question-emoji {
        font-size: 18px;
        flex-shrink: 0;
      }

      .question-icon-img {
        display: none; // 引导页不显示图标
      }

      .question-text {
        flex: 1;
        text-align: center;
      }

      .question-arrow {
        font-size: 20px;
        color: #d0d0d0;
        flex-shrink: 0;
      }
    }

    .with-arrows .question-item {
      background: transparent;
      color: #1a1a1a;
      padding: 12px 0;
      box-shadow: none;
      justify-content: flex-start;
      border-bottom: 1px solid rgba(240, 240, 240, 0.5);

      &:last-child {
        border-bottom: none;
      }

      &:hover {
        background: transparent;

        .question-text {
          color: #3d7aff;
        }
      }

      .question-icon-img {
        display: block;
        width: 20px;
        height: 20px;
        object-fit: contain;
        flex-shrink: 0;
      }

      .question-text {
        flex: 1;
        text-align: left;
        font-size: 14px;
        color: #1a1a1a;
        transition: color 0.3s ease;
      }

      .question-arrow {
        font-size: 16px;
        color: #cccccc;
      }
    }

    .refresh-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 0;
      cursor: pointer;
      transition: all 0.3s ease;
      background: transparent;
      border: none;
      margin: 0 auto;
      margin-top: 32px;

      .refresh-icon {
        font-size: 14.5px;
        color: #00c853;
        transition: transform 0.3s ease;

        &-img {
          width: 20px;
          height: 20px;
          object-fit: contain;
          transition: transform 0.3s ease;
        }
      }

      .refresh-text {
        font-size: 15px;
        color: #00c853;
        font-weight: 500;
      }

      &:hover {
        .refresh-icon,
        .refresh-icon-img {
          transform: rotate(180deg);
        }
      }
    }
  }
</style>
