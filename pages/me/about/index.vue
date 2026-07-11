<template>
  <view class="page-wrap">
    <!-- ========== Logo 品牌区 ========== -->
    <view class="brand-card">
      <image class="logo" src="https://api.dzhub.cn/img/logo200.png" mode="aspectFit"></image>
      <text class="app-name">大杂烩工具箱</text>
      <text class="app-slogan">让去水印更简单 · AI智能处理</text>
    </view>

    <!-- ========== 核心数据统计 ========== -->
    <view class="stats-wrap">
      <view class="stats-item">
        <text class="stats-num">10+</text>
        <text class="stats-label">实用工具</text>
      </view>
      <view class="stats-item">
        <text class="stats-num">100%</text>
        <text class="stats-label">用户隐私保护</text>
      </view>
      <view class="stats-item">
        <text class="stats-num">24×7</text>
        <text class="stats-label">客服在线</text>
      </view>
    </view>

    <!-- ========== 关于我们描述 ========== -->
    <view class="desc-card">
      <text class="desc-title">🛠️ 关于我们</text>
      <text class="desc-text">
        大杂烩工具箱是一款专注图片去水印、视频去水印的多功能实用工具。我们致力于为用户提供高效、便捷、安全的去水印解决方案。
      </text>
      <text class="desc-text">
        高阶版功能通过 AI 智能识别技术，可精准去除复杂水印，效果更优。同时支持邀请好友免费获得使用次数，让更多人享受便捷工具服务。
      </text>
    </view>

    <!-- ========== 信息列表 ========== -->
    <view class="menu-wrap">
      <!-- <view class="menu-item" @click="openUrl">
        <text class="label">官方网站</text>
        <view class="right-wrap">
          <text class="value">dztool.cn</text>
          <u-icon name="arrow-right" size="16" color="#ccc"></u-icon>
        </view>
      </view> -->
      <view class="menu-item">
        <text class="label">当前版本</text>
        <text class="value">v1.2.0</text>
      </view>
      <view class="menu-item">
        <text class="label">技术支持</text>
        <text class="value">开发团队</text>
      </view>
      <view class="menu-item">
        <text class="label">运营主体</text>
        <text class="value">大杂烩软件开发工作室</text>
      </view>
      <view class="menu-item" @click="copyEmail">
        <text class="label">联系邮箱</text>
        <view class="right-wrap">
          <text class="value">1104845216@qq.com</text>
        </view>
      </view>
      <view class="menu-item" @click="contactService">
        <text class="label">联系客服</text>
        <view class="right-wrap">
          <text class="value">点击联系</text>
          <u-icon name="arrow-right" size="16" color="#ccc"></u-icon>
        </view>
      </view>
    </view>

    <!-- ========== 协议入口 ========== -->
    <view class="agreement-wrap">
      <text class="agreement-link" @click="viewAgreement">《用户协议》</text>
      <text class="agreement-link" @click="viewPrivacy">《隐私政策》</text>
    </view>

    <!-- ========== 版权信息 ========== -->
    <view class="copyright">
      本工具仅提供技术服务，用户使用时需遵守版权法规<br>
      Copyright © 2026 大杂烩工具箱 版权所有
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      myUrl: "",
      myVersion: ""
    }
  },
  onLoad() {
    // this.myUrl = getApp().globalData.config.appInfo.site_url
    // this.myVersion = getApp().globalData.config.appInfo.version
  },
  methods: {
    openUrl() {
      // 复制网站地址
      uni.setClipboardData({
        data: 'https://dztool.cn',
        success: () => {
          uni.showToast({ title: '网址已复制' })
        }
      })
    },
    copyEmail() {
      uni.setClipboardData({
        data: '1104845216@qq.com',
        success: () => {
          uni.showToast({ title: '邮箱已复制' })
        }
      })
    },
    contactService() {
      // 联系客服：可改为跳转客服页面或复制微信号
      uni.setClipboardData({
        data: 'dzhubcn',
        success: () => {
          uni.showToast({ title: '客服微信号已复制，请添加微信' })
        }
      })
    },
	
	//隐私政策
    viewAgreement() {
      uni.navigateTo({ url: '/pages/me/disclaimer/disclaimer' })
    },
	
	//版权免责声明 改成 用户协议
    viewPrivacy() {
      uni.navigateTo({ url: '/pages/me/privacy/privacy' })
    }
  }
}
</script>

<style scoped>
.page-wrap {
  background: linear-gradient(90deg, #F0F7FF 0%, #E1F0FF 100%);
  padding: 30rpx;
  min-height: 100vh;
  box-sizing: border-box;
}

/* ========== 品牌卡片 ========== */
.brand-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 48rpx 40rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 24rpx;
}
.logo {
  width: 140rpx;
  height: 140rpx;
  border-radius: 28rpx;
  margin-bottom: 20rpx;
}
.app-name {
  font-size: 44rpx;
  font-weight: 700;
  color: #1A1A2E;
}
.app-slogan {
  font-size: 26rpx;
  color: #999;
  margin-top: 10rpx;
  letter-spacing: 2rpx;
}

/* ========== 数据统计 ========== */
.stats-wrap {
  display: flex;
  justify-content: space-around;
  background: #ffffff;
  border-radius: 24rpx;
  padding: 32rpx 20rpx;
  margin-bottom: 24rpx;
}
.stats-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.stats-num {
  font-size: 40rpx;
  font-weight: 700;
  color: #2979FF;
}
.stats-label {
  font-size: 22rpx;
  color: #999;
  margin-top: 8rpx;
}

/* ========== 描述卡片 ========== */
.desc-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 32rpx 32rpx 36rpx;
  margin-bottom: 24rpx;
}
.desc-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1A1A2E;
  display: block;
  margin-bottom: 16rpx;
}
.desc-text {
  font-size: 26rpx;
  color: #666;
  line-height: 1.8;
  display: block;
}
.desc-text:last-child {
  margin-top: 12rpx;
}

/* ========== 信息列表 ========== */
.menu-wrap {
  background: #ffffff;
  border-radius: 24rpx;
  overflow: hidden;
}
.menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 32rpx;
  border-bottom: 1rpx solid #f5f5f5;
}
.menu-item:last-child {
  border-bottom: none;
}
.label {
  font-size: 28rpx;
  color: #333;
}
.value {
  font-size: 26rpx;
  color: #999;
}
.right-wrap {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

/* ========== 协议入口 ========== */
.agreement-wrap {
  display: flex;
  justify-content: center;
  gap: 32rpx;
  margin-top: 28rpx;
}
.agreement-link {
  font-size: 26rpx;
  color: #999;
}
.agreement-link:active {
  opacity: 0.6;
}

/* ========== 版权信息 ========== */
.copyright {
  text-align: center;
  margin-top: 40rpx;
  font-size: 22rpx;
  color: #b0b0b0;
  line-height: 1.8;
}

</style>