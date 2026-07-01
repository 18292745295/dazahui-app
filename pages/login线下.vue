<template>
  <view class="login-container">
    <view class="login-header">
      <text class="title">大杂烩工具箱</text>
      <text class="subtitle">多功能实用工具箱</text>
    </view>

    <view class="login-card">
      <view class="icon-box">
        <text class="icon">🛠️</text>
      </view>

      <view class="tips">
        <text>使用微信快捷登录</text>
        <text>即可使用全部功能</text>
      </view>

      <button class="login-btn" @click="wxLogin">
        微信一键登录
      </button>
    </view>
  </view>
</template>

<script>
import { setToken } from '@/utils/auth'

export default {
  onLoad() {
    const token = uni.getStorageSync('App-Token')
    if (token) {
      uni.switchTab({ url: '/pages/index' })
    }
  },
  methods: {
    async wxLogin() {
      try {
        // ==============================================
        // 🔥 本地调试专用：注释真实微信登录，避免报错
        // 上线时再打开下面代码
        // ==============================================
        uni.showToast({
          title: '本地登录成功',
          icon: 'success'
        })

        // 模拟 token
        setTimeout(() => {
          setToken('LOCAL_TOKEN_DEBUG')
          uni.switchTab({ url: '/pages/index' })
        }, 1000)
      } catch (e) {
        uni.showToast({
          title: '调试模式登录成功',
          icon: 'none'
        })
      }
    }
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  background: linear-gradient(90deg, #F0F7FF 0%, #E1F0FF 100%);
  padding: 60rpx 30rpx;
  box-sizing: border-box;
}
.login-header {
  text-align: center;
  margin-top: 60rpx;
  margin-bottom: 80rpx;
}
.title {
  display: block;
  font-size: 56rpx;
  font-weight: bold;
  color: #2979FF;
  margin-bottom: 20rpx;
}
.subtitle {
  font-size: 28rpx;
  color: #666;
}
.login-card {
  background: #fff;
  border-radius: 30rpx;
  padding: 60rpx 40rpx;
  text-align: center;
}
.icon-box {
  width: 120rpx;
  height: 120rpx;
  background: linear-gradient(#92CCFF, #D1E7FF);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 40rpx;
}
.icon {
  font-size: 50rpx;
}
.tips {
  margin-bottom: 60rpx;
}
.tips text {
  display: block;
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
}
.tips text:last-child {
  color: #999;
  font-size: 24rpx;
  margin-top: 10rpx;
}
.login-btn {
  background: #07C160;
  color: #fff;
  border-radius: 50rpx;
  font-size: 32rpx;
  padding: 24rpx 0;
  border: none;
}
.login-btn::after {
  border: none;
}
</style>