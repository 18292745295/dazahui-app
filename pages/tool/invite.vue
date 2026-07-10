<template>
  <view class="page-root">
    <view class="page-wrap" :style="{ paddingTop: navAllHeight + 'px' }">
      <!-- 顶部导航 -->
      <view class="top-nav" :style="{ height: navAllHeight + 'px' }">
        <view :style="{ height: statusBarHeight + 'px' }"></view>
        <view class="nav-bar" :style="{ paddingRight: safeSpace + 'px', height: menuH + 'px' }">
          <view class="back-btn" @click="goBack">
            <u-icon name="arrow-left" size="36" color="#111"></u-icon>
          </view>
          <text class="nav-title">邀请好友领次数</text>
        </view>
      </view>

      <!-- 剩余次数卡片 -->
      <view class="count-card">
        <text class="count-desc">当前高阶去水印剩余次数</text>
        <text class="count-num">{{ advancedNum }}</text>
      </view>

      <!-- 活动规则 -->
      <view class="rule-card">
        <text class="rule-title">活动规则</text>
        <view class="rule-item">
          <text class="dot">•</text>
          <text class="rule-text">成功邀请1位从未登录小程序的新用户，立即奖励3次使用次数</text>
        </view>
        <view class="rule-item">
          <text class="dot">•</text>
          <text class="rule-text">每日邀请奖励上限20次，防止恶意刷号，次数永久不清零</text>
        </view>
        <view class="rule-item">
          <text class="dot">•</text>
          <text class="rule-text">不想分享可开通VIP，全年不限次使用高阶功能</text>
        </view>
		<view class="rule-item">
		  <text class="dot">•</text>
		  <text class="rule-text">VIP用户，客服提供24小时，1对1在线解答</text>
		</view>
      </view>

      <!-- 分享主按钮 -->
      <button class="share-btn" open-type="share">
        立即分享邀请好友
      </button>

      <!-- 跳转VIP入口 -->
      <view class="vip-tip" @click="goVip">
        <text>不想分享？点击开通VIP无限使用</text>
      </view>
    </view>
  </view>
</template>

<script>
import { getToken } from '@/utils/auth'
import config from '@/config';
export default {
  data() {
    return {
      statusBarHeight: 0,
      navAllHeight: 0,
      safeSpace: 0,
      menuH: 0,
      advancedNum: 0
    }
  },
  onLoad() {
    this.getNavSize()
    this.getUserTimeInfo()
  },
  // 分享配置
  onShareAppMessage(res) {
    // 当前登录用户id（存储在storage）
    const myUid = uni.getStorageSync('userId')
    return {
      title: '免费领取高阶工具次数，邀好友一起用！',
      path: `/pages/index?inviteUid=${myUid}`, // 首页携带邀请人参数
      imageUrl: "https://api.dzhub.cn/img/fenxiang.png" // 分享海报图
    }
  },
  methods: {
    // 适配导航高度
    getNavSize() {
      const sys = uni.getSystemInfoSync()
      this.statusBarHeight = sys.statusBarHeight
      // #ifdef MP-WEIXIN
      const menu = uni.getMenuButtonBoundingClientRect()
      this.menuH = menu.height
      this.safeSpace = sys.windowWidth - menu.left + 20
      const gap = menu.top - this.statusBarHeight
      this.navAllHeight = this.statusBarHeight + gap * 2 + menu.height
      // #endif
      // #ifndef MP-WEIXIN
      this.navAllHeight = this.statusBarHeight + 44
      this.safeSpace = 30
      this.menuH = 32
      // #endif
    },
    // 获取用户剩余次数
    getUserTimeInfo() {
      const token = getToken()
      uni.request({
        url: config.baseUrl + '/api/user/getUserInfo',
        method: 'GET',
        header: { Authorization: 'Bearer ' + token },
        success: res => {
          if (res.data.code === 200) {
            this.advancedNum = res.data.data.advancedNum || 0
          }
        }
      })
    },
    goBack() {
      uni.navigateBack()
    },
    // 跳转VIP付费页面
    goVip() {
      uni.navigateTo({ url: '/pages/tool/vip' })
    },
	
	onShareAppMessage() {
	  const myUid = uni.getStorageSync('userId') || '';
	  return {
	    title: '大杂烩去水印，邀好友免费领3次高阶额度',
	    path: `/pages/index?inviteUid=${myUid}`,
	    imageUrl: "https://api.dzhub.cn/img/fenxiang.png"
	  }
	},
  }
}
</script>

<style scoped>
.page-root {
  width: 100%;
  min-height: 100vh;
  background: linear-gradient(90deg, #F0F7FF 0%, #E1F0FF 100%);
}
.top-nav {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  background: linear-gradient(#92CCFF, #D1E7FF);
  z-index: 999;
}
.nav-bar {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 0;
  padding-right: 32rpx;
  box-sizing: border-box;
  position: static;
  gap: 0;                     /* 关键修改：移除箭头和文字之间的间隙 */
}
.back-btn {
  margin-right: 0;            /* 移除多余的右边距 */
}
.nav-title {
  font-size: 52rpx;
  font-weight: bold;
  color: #111;
  line-height: 1;
  margin-left: 0;
}
.page-wrap {
  padding: 30rpx;
  padding-top: calc(var(--navAllHeight) + 30rpx);
  min-height: 100vh;
  box-sizing: border-box;
}
.count-card {
  background: linear-gradient(135deg,#2979FF,#63a0ff);
  border-radius: 24rpx;
  padding: 60rpx 40rpx;
  text-align: center;
  margin-top: 40rpx;
}
.count-desc {
  font-size: 28rpx;
  color: rgba(255,255,255,0.85);
  display: block;
  margin-bottom: 16rpx;
}
.count-num {
  font-size: 80rpx;
  color: #fff;
  font-weight: bold;
}
.rule-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 40rpx;
  margin: 30rpx 0;
}
.rule-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #111;
  margin-bottom: 30rpx;
  display: block;
}
.rule-item {
  display: flex;
  margin-bottom: 24rpx;
}
.rule-item:last-child {
  margin-bottom: 0;
}
.dot {
  color: #2979FF;
  font-size: 30rpx;
  margin-right: 16rpx;
}
.rule-text {
  font-size: 30rpx;
  color: #333;
  line-height: 1.5;
}
.share-btn {
  width: 100%;
  height: 90rpx;
  line-height: 90rpx;
  background: linear-gradient(90deg,#2979FF,#63a0ff);
  color: #fff;
  font-size: 36rpx;
  font-weight: 500;
  border-radius: 45rpx;
  border: none;
}
.vip-tip {
  text-align: center;
  margin-top: 30rpx;
  font-size: 28rpx;
  color: #2979FF;
}
</style>