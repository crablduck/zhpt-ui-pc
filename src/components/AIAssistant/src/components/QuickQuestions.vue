<template>
  <div class="quick-questions">
    <div class="questions-list" :class="{ 'with-arrows': showArrows }">
      <div v-for="(question, index) in currentQuestions" :key="index" class="question-item" @click="handleQuestionClick(question)">
        <img v-if="question.emoji === 'fire'" :src="`/@/assets/AI-icons/fire${getFireIcon(index)}.png`" class="question-icon-img" alt="" />
        <span v-else-if="question.emoji" class="question-emoji">{{ question.emoji }}</span>
        <span class="question-text">{{ question.text }}</span>
        <span v-if="showArrows" class="question-arrow">›</span>
      </div>
    </div>

    <button v-if="showRefresh" class="refresh-btn" @click="handleRefresh">
      <img src="/@/assets/AI-icons/change_green.png" class="refresh-icon-img" alt="换一批" />
      <span class="refresh-text">换一批</span>
    </button>
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';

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
    { text: '我的待查看邮件', emoji: 'fire' },
    { text: '我的待处理文档', emoji: 'fire' },
    { text: '我要出差', emoji: '' },
    { text: '请帮我发起请假流程', emoji: '' },
    { text: '明天家中有事请假一天', emoji: '' },
    { text: '帮我查看本月考勤', emoji: '' },
    { text: '我的会议安排', emoji: '' },
    { text: '本周工作总结', emoji: '' },
    { text: '申请加班', emoji: '' },
    { text: '报销申请流程', emoji: '' },
    { text: '查看公告通知', emoji: '' },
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

  // 获取火焰图标编号（循环使用1-3）
  function getFireIcon(index: number): number {
    return (index % 3) + 1;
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
      background: #ffffff;
      color: #1a1a1a;
      padding: 14px 16px;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);

      &:hover {
        background: #f8f9fb;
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
        font-size: 18px;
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
