<template>
  <view class="page-wrap" :style="{ paddingTop: navAllHeight + 'px' }">
    
    <!-- 顶部导航栏（和首页完全一致） -->
    <view class="top-nav" :style="{ height: navAllHeight + 'px' }">
      <view :style="{ height: statusBarHeight + 'px' }"></view>
      <view class="nav-bar" :style="{ paddingRight: safeSpace + 'px', height: menuH + 'px' }">
        <text class="nav-title">我的</text>
      </view>
    </view>
	
	<!-- 动态占位：小程序自动计算高度，H5固定间距 -->
	<view :style="{ height: topSpace + 'rpx' }"></view>

    <!-- 用户信息卡片 -->
    <view class="user-card">
        <view class="user-left">
          <!-- 动态头像 -->
          <image class="avatar" :src="userInfo.avatar || '/static/avatar.png'"></image>
          <view class="user-info">
            <!-- 动态用户名 -->
            <text class="username">{{ userInfo.nickName || '微信用户' }}</text>
            <!-- 动态会员等级 -->
            <text class="vip-level" @click="handleVipClick">{{ userInfo.vipLevelName || '未开通会员' }}</text>
          </view>
        </view>
      </view>
	
	<!-- <view class="user-card">
	  <view class="user-left">
	    <view class="data-item">
	      <text class="num">28</text>
	      <text class="label">今日处理</text>
	    </view>
	  </view>
	  <view class="user-right">
	    <view class="data-item">
	      <text class="num">28</text>
	      <text class="label">今日剩余次数</text>
	    </view>
	  </view>
	  <view class="user-right">
	    <view class="data-item">
	      <text class="num">24</text>
	      <text class="label">下载次数</text>
	    </view>
	  </view>
	</view> -->

    <!-- 功能菜单 -->
    <view class="menu-wrap">
		
	  <view class="menu-item" @click="goOrder">
	    <u-icon name="question-circle" size="22" color="#2979FF"></u-icon>
	    <text class="menu-text">我的订单</text>
	    <u-icon name="arrow-right" size="18" color="#999"></u-icon>
	  </view>
		
      <view class="menu-item" @click="goQuestion">
        <u-icon name="question-circle" size="22" color="#2979FF"></u-icon>
        <text class="menu-text">常见问题</text>
        <u-icon name="arrow-right" size="18" color="#999"></u-icon>
      </view>
      
      <view class="menu-item" @click="goFeedback">
        <u-icon name="info-circle" size="22" color="#2979FF"></u-icon>
        <text class="menu-text">意见反馈</text>
        <u-icon name="arrow-right" size="18" color="#999"></u-icon>
      </view>
      
      <view class="menu-item" @click="goAbout">
        <u-icon name="info-circle" size="22" color="#2979FF"></u-icon>
        <text class="menu-text">关于我们</text>
        <u-icon name="arrow-right" size="18" color="#999"></u-icon>
      </view>
	  
	  <view class="menu-item" @click="goDisclaimer">
	    <u-icon name="lock" size="22" color="#2979FF"></u-icon>
	    <text class="menu-text">用户协议</text>
	    <u-icon name="arrow-right" size="18" color="#999"></u-icon>
	  </view>
      
      <view class="menu-item" @click="goPrivacy">
        <u-icon name="lock" size="22" color="#2979FF"></u-icon>
        <text class="menu-text">隐私政策</text>
        <u-icon name="arrow-right" size="18" color="#999"></u-icon>
      </view>
      
      <!-- <view class="menu-item" @click="goDisclaimer">
        <u-icon name="info-circle" size="22" color="#2979FF"></u-icon>
        <text class="menu-text">版权免责声明</text>
        <u-icon name="arrow-right" size="18" color="#999"></u-icon>
      </view> -->
      
      <view class="menu-item" @click="logout">
        <u-icon name="close" size="22" color="#2979FF"></u-icon>
        <text class="menu-text">退出登录</text>
        <u-icon name="arrow-right" size="18" color="#999"></u-icon>
      </view>
	  
    </view>
	
	
	<!-- ====================== 这里是 Banner 广告 ====================== -->
	<!-- ====================== 广告区域（后端控制） ====================== -->
	<!-- <view v-if="adConfig.showAd" class="ad-banner-box">
	  <ad :unit-id="adConfig.bannerId" style="width:100%"></ad>
	</view>
	<view v-else class="ad-empty-placeholder">
	  <text class="ad-tips">广告功能即将上线，后续看广告领取去水印次数。</text>
	</view> -->

  </view>
</template>

<script>
// 顶部引入
import { getToken } from '@/utils/auth'
import config from '@/config'
export default {
	
  data() {
    return {
      statusBarHeight: 0,
      navAllHeight: 0,
      safeSpace: 0,
      menuH: 0,
      topSpace: 0,
	  userInfo:{},
	  // 广告配置（后端赋值）
	  adConfig: {
	    showAd: false,
	    bannerId: ""
	  }
    }
  },
  
  // 🔥 加在这里 —— 页面显示时校验登录
	onShow() {
	  const token = getToken()
	  if (!token) {
		uni.showModal({
		  title: '温馨提示',
		  content: '查看个人中心需要登录',
		  confirmText: '去登录',
		  cancelText: '返回首页',
		  success: (res) => {
			if (res.confirm) {
			  uni.navigateTo({ url: '/pages/login' })
			} else {
			  uni.switchTab({ url: '/pages/index' })
			}
		  }
		})
	  }
	},
  
  onLoad() {
    this.getNavSize();
  },
  
  onShow() {
  	this.getUserInfo();
	this.getAdConfig();
  },
  
  methods: {
    // 导航高度计算（和首页完全一样）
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
	
	// ================== 从后端获取广告配置 ==================
	getAdConfig() {
	  uni.request({
		data:{
			type: 1
		},
		url: config.baseUrl +"/api/advertisementConfig/getIsShow",
		data:{
			type:1
		},
		method: "GET",
		success: (res) => {
		  if (res.statusCode === 200) {
			this.adConfig = res.data
		  }
		}
	  })
	},
	
	// 获取当前登录用户信息
	getUserInfo() {
	  const token = uni.getStorageSync("token")
	  
	  if (!token) return

	  uni.request({
		url: config.baseUrl + "/api/user/getUserInfo", // 若依固定获取用户信息接口
		method: "GET",
		header: {
		  "Authorization": "Bearer " + token ,// 你后端规定的token格式
		},
		success: (res) => {
		  if (res.data.code === 200) {
			// 把用户信息存起来
			this.userInfo = res.data.data
		  }
		}
	  })
	},
	
	handleVipClick() {
	  // 判断是否已开通会员（根据实际字段调整）
	  const isVip = this.userInfo.vipLevel && this.userInfo.vipLevel > 0;
	  if (isVip) {
	    uni.showToast({ title: '您已是会员', icon: 'none' });
	  } else {
	    // 跳转到开通会员页面
	    uni.navigateTo({ url: '/pages/tool/vip' });
	  }
	},

	goOrder() {
      uni.navigateTo({
		  url: '/pages/me/order/order'
	  })
    },

    // 常见问题
    goQuestion() {
      uni.navigateTo({
		  url: '/pages/me/help/index'
	  })
    },
	
	//关于我们
	goAbout() {
	  uni.navigateTo({
		url: '/pages/me/about/index'
	  })
	},
	
	//隐私政策
	goPrivacy() {
	  uni.navigateTo({ url: '/pages/me/privacy/privacy' })
	},
	
	//版权免责声明 改成 用户协议
	goDisclaimer() {
	  uni.navigateTo({ url: '/pages/me/disclaimer/disclaimer' })
	},
	
	//意见反馈
	goFeedback() {
	  uni.navigateTo({
	    url: "/pages/me/feedback/feedback"
	  });
	},

    // 退出登录
    logout() {
      uni.showModal({
        title: "提示",
        content: "确定要退出登录吗？",
        success: (res) => {
          if (res.confirm) {
            uni.removeStorageSync("App-Token")
			uni.removeStorageSync("token")
            uni.reLaunch({
              url: "/pages/login"
            })
          }
        }
      })
    }
  }
}
</script>

<style scoped>
/* 顶部导航（和首页完全一致） */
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

/* 页面容器 */
.page-wrap {
  background: linear-gradient(90deg, #F0F7FF 0%, #E1F0FF 100%);
  padding: 30rpx;
  min-height: 100vh;
  box-sizing: border-box;
}

/* 用户信息卡片 */
.user-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 40rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 30rpx;
  margin-top: 30rpx;
}
.user-left {
  display: flex;
  align-items: center;
  gap: 24rpx;
  /* 关键：给左边容器最大宽度 */
  max-width: 70%;
}
.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  flex-shrink: 0; /* 头像不被压缩 */
}
.user-info {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  /* 关键：让名字区域自动占满剩余宽度 */
  flex: 1;
}
.username {
  font-size: 42rpx;
  font-weight: bold;
  color: #222;
  /* 昵称超长自动省略号，不会换行 */
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.vip-level {
  font-size: 28rpx;
  color: #2979FF;
  background: #E8F3FF;
  padding: 6rpx 16rpx;
  border-radius: 50rpx;
  /* 关键：标签宽度由内容决定，不会被撑宽 */
  align-self: flex-start;
  flex-shrink: 0;
}
.user-right {
  display: flex;
  gap: 40rpx;
}
.data-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.num {
  font-size: 44rpx;
  font-weight: bold;
  color: #2979FF;
}
.label {
  font-size: 26rpx;
  color: #666;
  margin-top: 6rpx;
}

/* 菜单列表 */
.menu-wrap {
  background: #ffffff;
  border-radius: 24rpx;
  overflow: hidden;
}
.menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 32rpx 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
}
.menu-item:last-child {
  border-bottom: none;
}
.menu-text {
  flex: 1;
  margin-left: 24rpx;
  font-size: 30rpx;
  color: #333;
}
.menu-text.red {
  color: #FF4444;
}

/* ====================== 广告样式（不遮挡、不报错） ====================== */
/* Banner广告容器 */
.ad-banner-box {
  width: 100%;
  margin-top: 30rpx;
}

/* 未开通广告占位框 */
.ad-empty-placeholder {
  width: 100%;
  height: 110rpx;
  margin-top: 30rpx;
  background-color: #f5f9ff;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ad-tips {
  font-size: 26rpx;
  color: #729fff;
}
</style>