<template>
  <view class="page-wrap">
    <view class="form-card">
      <view class="form-item">
        <text class="label">反馈内容</text>
        <textarea
          class="textarea"
          placeholder="请描述你遇到的问题或建议（10-300字）"
          v-model="content"
          maxlength="300"
        />
      </view>

      <view class="form-item">
        <text class="label">联系方式（选填）</text>
        <input
          class="input"
          placeholder="请留下微信/手机号，方便我们回复"
          v-model="tel"
        />
      </view>

      <view class="submit-btn" @click="submitFeedback">
        <text class="btn-text">提交反馈</text>
      </view>
    </view>
  </view>
</template>

<script>
import config from '@/config'
export default {
  data() {
    return {
      content: "",
      tel: ""
    };
  },
  methods: {
    async submitFeedback() {
      if (!this.content.trim()) {
        uni.showToast({ title: "请输入反馈内容", icon: "none" });
        return;
      }
      if (this.content.length < 10) {
        uni.showToast({ title: "内容不能少于10个字", icon: "none" });
        return;
      }

      const token = uni.getStorageSync("token");
      if (!token) {
        uni.showToast({ title: "请先登录", icon: "none" });
        return;
      }
	  
      uni.request({
        url: config.baseUrl + "/api/feedback/save",
        method: "POST",
        header: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        data: {
          content: this.content,
          tel: this.tel
        },
        success: (res) => {
          console.log("返回结果:", res.data);
          if (res.data.code === 200) {
            uni.showModal({
              title: "提交成功",
              content: "感谢你的反馈",
              showCancel: false,
              success: () => uni.navigateBack()
            });
          } else if(res.data.code == 401){
            uni.showToast({ title: res.data.msg, icon: "none" });
          } else {
            uni.showToast({ title: res.data.msg, icon: "none" });
          }
        },
        fail: () => {
          uni.showToast({ title: "网络异常", icon: "none" });
        }
      });
    }
  }
};
</script>

<style scoped>
/* 全局渐变色背景（和你的项目完全统一） */
.page-wrap {
  background: linear-gradient(90deg, #F0F7FF 0%, #E1F0FF 100%);
  padding: 30rpx;
  min-height: 100vh;
  box-sizing: border-box;
}

.form-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 40rpx;
  margin-top: 20rpx;
}

.form-item {
  margin-bottom: 40rpx !important;
  display: block !important;
}

.label {
  font-size: 30rpx;
  color: #333;
  margin-bottom: 16rpx;
  display: block;
  font-weight: 500;
}

.input, .textarea {
  width: 100%;
  box-sizing: border-box;
  background: #f7f8fa;
  border: none;
  border-radius: 12rpx;
  font-size: 28rpx;
  display: block;
  line-height: 1.4 !important;
}

.input {
  height: 80rpx;
  padding: 0 24rpx;
}

.textarea {
  height: 260rpx;
  padding: 24rpx;
  line-height: 1.6 !important;
}

/* 点击输入框 placeholder 直接消失 */
input::placeholder, textarea::placeholder {
  color: #999;
  opacity: 1;
}
input:focus::placeholder, textarea:focus::placeholder {
  opacity: 0;
}

/* 缩小后的提交按钮样式 */
.submit-btn {
  background: linear-gradient(90deg, #4F9DFF, #6FB9FF);
  border-radius: 100rpx;
  text-align: center;
  padding: 20rpx 0; /* 原28rpx，减小垂直高度 */
  margin-top: 24rpx; /* 原30rpx，微调上边距 */
}

.btn-text {
  color: #fff;
  font-size: 30rpx; /* 原32rpx，缩小文字 */
  font-weight: bold;
}
</style>