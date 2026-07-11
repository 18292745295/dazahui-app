<template>
  <view class="login-container">
    <!-- 背景装饰 -->
    <view class="bg-decoration">
      <view class="circle circle-1"></view>
      <view class="circle circle-2"></view>
    </view>

    <!-- 顶部品牌区 -->
    <view class="brand-section">
      <view class="logo-wrapper">
        <image 
          class="logo-icon" 
          src="https://api.dzhub.cn/img/login.png" 
          mode="aspectFit"
        ></image>
      </view>
      <text class="brand-name">大杂烩去水印</text>
      <text class="brand-slogan">多功能实用工具箱 · 一键去水印</text>
    </view>

    <!-- 登录卡片 -->
    <view class="login-card">
      <view class="divider">
        <view class="divider-line"></view>
        <text class="divider-text">快速登录</text>
        <view class="divider-line"></view>
      </view>

      <button 
        class="login-btn" 
        open-type="getUserInfo"
        @getuserinfo="wxLogin"
      >
        <view class="btn-content">
          <text class="btn-icon">💬</text>
          <text>微信一键登录</text>
        </view>
      </button>

      <view class="footer-tips">
        <text>登录即代表同意</text>
        <text class="link" @click="showAgreement">《用户协议》</text>
        <text>和</text>
        <text class="link" @click="showPrivacy">《隐私政策》</text>
      </view>
    </view>

    <view class="version-info">
      <text>v1.2.1</text>
    </view>
  </view>
</template>

<script>
import { setToken } from '@/utils/auth'
import config from '@/config'
export default {
  onLoad() {
    const token = uni.getStorageSync('token')
    if (token) {
      uni.switchTab({ url: '/pages/index' })
    }
  },
  methods: {
    async wxLogin(e) {
      if (e && e.detail && e.detail.userInfo) {
        this.doLogin()
      } else {
        uni.showModal({
          title: '温馨提示',
          content: '需要获取您的微信信息用于登录',
          success: (res) => {
            if (res.confirm) {
              this.doLogin()
            }
          }
        })
      }
    },

    async doLogin() {
      try {
        uni.showLoading({ title: '登录中...' })
        const loginResult = await uni.login({ provider: 'weixin' })
        const [err, res] = Array.isArray(loginResult) ? loginResult : [null, loginResult]

        if (err || !res.code) {
          uni.hideLoading()
          uni.showToast({ title: '获取Code失败', icon: 'none' })
          return
        }

        uni.request({
          url: config.baseUrl + "/wx/login",
          method: "POST",
          data: { code: res.code },
          header: { "Content-Type": "application/json" },
          success: (result) => {
            uni.hideLoading()
            const data = result.data
            if (data.code != 200) {
              uni.showToast({ title: data.msg || "登录失败", icon: 'none' })
              return
            }
            setToken(data.data.token);
            uni.showToast({ title: "登录成功", icon: "success" })
            setTimeout(() => {
              uni.switchTab({ url: "/pages/index" })
            }, 1500)
          },
          fail: () => {
            uni.hideLoading()
            uni.showToast({ title: "网络异常", icon: 'none' })
          }
        })
      } catch (e) {
        uni.hideLoading()
        console.error("登录异常", e)
        uni.showToast({ title: "登录失败", icon: 'none' })
      }
    },



    showAgreement() {
		uni.navigateTo({ url: '/pages/me/disclaimer/disclaimer' });
      // uni.showModal({
      //   title: '用户协议',
      //   content: '请阅读完整用户协议内容...',
      //   confirmText: '我知道了'
      // })
    },

    showPrivacy() {
		uni.navigateTo({ url: '/pages/me/privacy/privacy' });
      // uni.showModal({
      //   title: '隐私政策',
      //   content: '请阅读完整隐私政策内容...',
      //   confirmText: '我知道了'
      // })
    }
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  background: linear-gradient(145deg, #E8F4FD 0%, #D4E8FF 100%);
  padding: 120rpx 40rpx 60rpx;
  box-sizing: border-box;
  /* 取消垂直居中，内容靠上排布，底部留白充足 */
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  overflow: hidden;
}

/* ========== 背景装饰 ========== */
.bg-decoration {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}
.circle {
  position: absolute;
  border-radius: 50%;
}
.circle-1 {
  width: 500rpx;
  height: 500rpx;
  top: -160rpx;
  right: -100rpx;
  background: rgba(41, 121, 255, 0.06);
}
.circle-2 {
  width: 400rpx;
  height: 400rpx;
  bottom: -120rpx;
  left: -150rpx;
  background: rgba(41, 121, 255, 0.04);
}

/* ========== 顶部品牌区（上移，减少挤压） ========== */
.brand-section {
  text-align: center;
  width: 100%;
  position: relative;
  z-index: 1;
  /* 品牌和卡片间距大幅放大，拉开距离 */
  margin-bottom: 120rpx;
}
.logo-wrapper {
  width: 140rpx;
  height: 140rpx;
  margin: 0 auto 28rpx;
  border-radius: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 16rpx 48rpx rgba(41, 121, 255, 0.20);
  overflow: hidden;
}
.logo-icon {
  width: 100%;
  height: 100%;
  display: block;
}
.brand-name {
  display: block;
  font-size: 48rpx;
  font-weight: 700;
  color: #1A1A2E;
  letter-spacing: 2rpx;
  margin-bottom: 8rpx;
}
.brand-slogan {
  display: block;
  font-size: 24rpx;
  color: #999;
  letter-spacing: 2rpx;
}

/* ========== 登录卡片（内边距微调，宽松不挤） ========== */
.login-card {
  width: 100%;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(20rpx);
  border-radius: 28rpx;
  /* 上下内边距加大，卡片内部更宽松 */
  padding: 60rpx 44rpx 48rpx;
  position: relative;
  z-index: 1;
  box-shadow: 0 16rpx 60rpx rgba(41, 121, 255, 0.08);
  border: 1rpx solid rgba(255, 255, 255, 0.3);
}

.divider {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 48rpx;
}
.divider-line {
  flex: 1;
  height: 1rpx;
  background: linear-gradient(90deg, transparent, #E0E0E0, transparent);
}
.divider-text {
  font-size: 24rpx;
  color: #999;
  padding: 0 24rpx;
  flex-shrink: 0;
}

.login-btn {
  width: 100%;
  height: 96rpx;
  background: linear-gradient(135deg, #07C160, #06AD56);
  border-radius: 48rpx;
  border: none;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 28rpx rgba(7, 193, 96, 0.30);
  transition: all 0.2s ease;
}
.login-btn:active {
  transform: scale(0.97);
}
.login-btn::after {
  border: none;
}
.btn-content {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 32rpx;
  font-weight: 500;
}
.btn-icon {
  font-size: 36rpx;
  margin-right: 16rpx;
}

.footer-tips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  /* 按钮和协议文字间距放大 */
  margin-top: 40rpx;
}
.footer-tips text {
  font-size: 22rpx;
  color: #999;
}
.footer-tips .link {
  color: #2979FF;
}
.footer-tips .link:active {
  opacity: 0.6;
}

/* ========== 版本信息（和卡片拉开超大间距，底部留白充足） ========== */
.version-info {
  text-align: center;
  width: 100%;
  margin-top: 140rpx;
  position: relative;
  z-index: 1;
}
.version-info text {
  font-size: 20rpx;
  color: #C0C0C0;
  letter-spacing: 2rpx;
}
</style>