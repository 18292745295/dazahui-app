<template>
  <view class="page-wrap" :style="{backgroundColor: '#f8fafe', paddingTop: navAllHeight + 'px'}">
    <!-- 自定义顶部导航栏 -->
    <view class="top-nav" :style="{height:navAllHeight+'px'}">
      <view :style="{height:statusBarHeight+'px'}"></view>
      <view class="nav-bar" :style="{paddingRight:safeSpace+'px',height:menuH+'px'}">
        <text class="nav-title">大杂烩去水印</text>
      </view>
    </view>

    <!-- 顶部标题栏 -->
    <view class="header-box">
      <text class="page-title"></text>
    </view>

	<!-- 自动轮播公告 -->
	<view class="banner-swiper">
	  <swiper class="swiper" autoplay circular indicator-dots indicator-color="#ddd" indicator-active-color="#2979FF">
	    <swiper-item>
	      <view class="banner-item">
	        <view class="banner-left">
	          <text class="banner-tit">🎉 功能上新</text>
	          <text class="banner-desc">当前上线：图片去水印，视频去水印</text>
	        </view>
	        <view class="banner-icon">
	          <u-icon name="photo" size="36" color="#2979ff"></u-icon>
	        </view>
	      </view>
	    </swiper-item>
	    <swiper-item>
	      <view class="banner-item">
	        <view class="banner-left">
	          <text class="banner-tit">💡 图片用法</text>
	          <text class="banner-desc">选图 → 涂抹 → 去除 → 保存</text>
	        </view>
	        <view class="banner-icon">
	          <u-icon name="info" size="36" color="#2979ff"></u-icon>
	        </view>
	      </view>
	    </swiper-item>
		<swiper-item>
		  <view class="banner-item">
		    <view class="banner-left">
		      <text class="banner-tit">💡 视频用法</text>
		      <text class="banner-desc">复制/粘贴链接 → 视频解析 → 保存</text>
		    </view>
		    <view class="banner-icon">
		      <u-icon name="info" size="36" color="#2979ff"></u-icon>
		    </view>
		  </view>
		</swiper-item>
		<swiper-item>
		  <view class="banner-item">
		    <view class="banner-left">
		      <text class="banner-tit">🌟 敬请期待</text>
		      <text class="banner-desc">更多实用工具，正在全力开发中</text>
		    </view>
		    <view class="banner-icon">
		      <u-icon name="gift" size="36" color="#2979ff"></u-icon>
		    </view>
		  </view>
		</swiper-item>
	  </swiper>
	</view>
	
	<!-- 滚动喇叭公告 -->
	<view class="notice-wrap">
	  <u-icon name="volume" size="22" color="#2979ff" class="ico-laba"></u-icon>
	  <view class="scroll-text">
		<text class="marquee" style="color: #4c90ff;">欢迎使用大杂烩去水印小程序，如果使用期间失败，请多次重试，如果有问题请及时联系客服处理～</text>
	  </view>
	</view>

    <!-- 功能卡片区域 -->
    <view class="func-wrap">
      <view class="func-grid">
        <view class="func-item active" @click="goIOPaint">
          <u-icon name="photo" size="66rpx" color="#fff"></u-icon>
          <text class="func-text">图片去水印</text>
        </view>
		<view class="func-item active" @click="goVides">
		  <u-icon name="movie" size="66rpx" color="#fff"></u-icon>
		  <text class="func-text">视频去水印</text>
		</view>
        <view class="func-item disable" @click="showTip">
          <u-icon name="file-text" size="66rpx" color="#666"></u-icon>
          <text class="func-text">更多功能敬请期待中...</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import config from '@/config';
export default {
	
  onShareAppMessage() {
    return {
      title: '大杂烩去水印首页',
      path: '/pages/index' // 分享后打开的页面路径
    }
  },
  onShareTimeline() {
    return {
      title: '大杂烩去水印小程序'
    }
  },
	
  data() {
    return {
      statusBarHeight: 0,
      navAllHeight: 0,
      safeSpace: 0,
      menuH: 0,
	  adConfig: {
	    showAd: false,
	    bannerId: ""
	  }
    }
  },
  
  onLoad(options) {
    this.getNavSize();
    if (options.inviteUid) {
      uni.setStorageSync('inviteUid', options.inviteUid);
      // 如果已登录，立即处理邀请
      const token = uni.getStorageSync('token');
      const userId = uni.getStorageSync('userId');
      if (token && userId) {
        const inviteUid = options.inviteUid;
        if (inviteUid != userId) {
          // 调用邀请接口（同上）
          this.inviteUser(inviteUid, token, userId);
        }
        // 清除（避免重复）
        uni.removeStorageSync('inviteUid');
      }
    }
  },
  
  onShow(){
	  
  },
  
  methods: {
    // 导航栏高度计算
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

	goIOPaint() {
	  uni.navigateTo({ url: '/pages/ai/iopaint' })
	},
	
	goVides() {
		uni.navigateTo({ url: '/pages/parse/index' })
	},

    showTip() {
      uni.showToast({ title: '功能正在开发，敬请期待', icon: 'none' })
    }
  }
}
</script>

<style scoped>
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
  padding-left: 32rpx;
  box-sizing: border-box;
}
.nav-title {
  font-size: 52rpx;
  font-weight: bold;
  color: #111;
  line-height: 1;
}

.page-wrap {
  background: linear-gradient(90deg, #F0F7FF 0%, #E1F0FF 100%);
  padding: 30rpx;
  min-height: 100vh;
  box-sizing: border-box;
}

.banner-swiper {
  width: 100%;
  height: 220rpx;
  border-radius: 24rpx;
  overflow: hidden;
  margin-bottom: 30rpx;
  margin-top: 30rpx;
}
.swiper {
  width: 100%;
  height: 100%;
}
.banner-item {
  width: 100%;
  height: 100%;
  background: #c8e2ff;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 30rpx;
  box-sizing: border-box;
}
.banner-left {
  flex: 1;
}
.banner-tit {
  font-size: 42rpx;
  font-weight: 500;
  display: block;
  margin-bottom: 16rpx;
  color: #222;
}
.banner-desc {
  font-size: 30rpx;
  color: #444;
}
.banner-icon {
  width: 88rpx;
  height: 88rpx;
  background: #ffffff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.notice-wrap{
  display:flex;
  align-items:center;
  background:#fff;
  border-radius:16rpx;
  padding:16rpx 24rpx;
  margin-bottom:28rpx;
  overflow:hidden;
  gap:14rpx;
}
.ico-laba{
  flex-shrink:0;
}
.scroll-text{
  flex:1;
  overflow:hidden;
}
.marquee{
  font-size:28rpx;
  color:#444;
  white-space:nowrap;
  display:inline-block;
  animation:moveTxt 10s linear infinite;
}
@keyframes moveTxt{
  0%{transform: translateX(20%);}
  100%{transform: translateX(-100%);}
}

.func-wrap {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 25rpx;
}
.func-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20rpx;
  margin-bottom: 20rpx;
}
.func-item {
  height: 100rpx;
  border-radius: 20rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 0 28rpx;
  gap: 20rpx;
}
.func-text {
  font-size: 28rpx;
  color: #fff;
}
.func-item.disable .func-text {
  color: #333;
}
.func-item.active {
  background: linear-gradient(to right, #52a0ff, #2576f5);
}
.func-item.disable {
  background: linear-gradient(to right, #f7f8fa, #eef0f3);
}
</style>