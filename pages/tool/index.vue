<template>
  <view class="page-wrap" :style="{ paddingTop: navAllHeight + 'px' }">
    <!-- 顶部导航栏 -->
    <view class="top-nav" :style="{ height: navAllHeight + 'px' }">
      <view :style="{ height: statusBarHeight + 'px' }"></view>
      <view class="nav-bar" :style="{ paddingRight: safeSpace + 'px', height: menuH + 'px' }">
        <text class="nav-title">工具箱</text>
      </view>
    </view>

    <!-- 动态占位 -->
    <view :style="{ height: topSpace + 'rpx' }"></view>

    <!-- 两列卡片式功能菜单（无重复Word转PDF） -->
    <view class="menu-wrap">
      <!-- 图片去水印（高阶VIP） -->
      <view class="menu-item" @click="handleWatermarkClick">
        <view class="vip-tag">VIP</view>
        <view class="item-icon">
          <u-icon name="lock" size="48" color="#999"></u-icon>
        </view>
        <view class="item-text-wrap">
          <text class="item-text main-text">图片去水印</text>
          <text class="item-text sub-text">高阶版</text>
        </view>
        <view class="arrow-icon">
          <u-icon name="arrow-right" size="18" color="#999"></u-icon>
        </view>
      </view>

      <!-- PDF转Word（VIP特权） -->
      <!-- <view class="menu-item" @click="handlePdfConvertClick">
        <view class="vip-tag">VIP</view>
        <view class="item-icon">
          <u-icon name="file-text" size="48" color="#999"></u-icon>
        </view>
        <view class="item-text-wrap">
          <text class="item-text main-text">PDF转Word</text>
          <text class="item-text sub-text">VIP特权</text>
        </view>
        <view class="arrow-icon">
          <u-icon name="arrow-right" size="18" color="#999"></u-icon>
        </view>
      </view> -->

      <!-- 图片加水印（免费） -->
      <view class="menu-item" @click="goAddWatermark">
        <view class="item-icon">
          <u-icon name="edit-pen" size="48" color="#07C160"></u-icon>
        </view>
        <view class="item-text-wrap">
          <text class="item-text main-text">图片加水印</text>
          <text class="item-text sub-text">免费工具</text>
        </view>
        <view class="arrow-icon">
          <u-icon name="arrow-right" size="18" color="#999"></u-icon>
        </view>
      </view>

      <!-- 更多功能 -->
      <view class="menu-item" @click="goCompress">
        <view class="item-icon">
          <u-icon name="grid" size="48" color="#2979FF"></u-icon>
        </view>
        <text class="item-text normal-text">更多功能</text>
        <view class="arrow-icon">
          <u-icon name="arrow-right" size="18" color="#999"></u-icon>
        </view>
      </view>
    </view>

    <!-- ========== 自定义VIP弹窗 ========== -->
    <view class="custom-modal" v-if="showModal" @touchmove.stop.prevent>
      <view class="modal-mask" @click="showModal = false"></view>
      <view class="modal-box">
        <view class="modal-header-gradient">
          <view class="modal-title">{{ modalTitle }}</view>
        </view>

        <view class="modal-content">
          <view class="plan-card free-card">
            <view class="plan-icon free-icon">
              <u-icon name="checkmark" size="36" color="#fff"></u-icon>
            </view>
            <view class="plan-text">
              <text class="plan-title">{{ modalFreeTitle }}</text>
              <!-- 单独换行 -->
              <text class="plan-desc block-desc">{{ advancedText }}</text>
            </view>
          </view>

          <view class="plan-card vip-card">
            <view class="plan-icon vip-icon">
              <text class="vip-text">VIP</text>
            </view>
            <view class="plan-text">
              <text class="plan-title">VIP无限畅用</text>
              <!-- 单独换行 -->
              <text class="plan-desc block-desc">{{ vipPriceText }}</text>
            </view>
          </view>
        </view>

        <!-- 底部操作按钮 -->
        <view class="modal-btns" :class="{ 'three-btns': hasRemainTimes }">
          <view v-if="hasRemainTimes" class="modal-btn btn-use" @click="handleUseNow">
            立即使用
          </view>
          <view class="modal-btn btn-cancel" @click="handleInviteFriend">邀请好友</view>
          <view class="modal-btn btn-confirm" @click="handleOpenVip">开通VIP</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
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
      vipLevel: 0,
      advancedNum: 0,
      showModal: false,
      advancedText: '邀请1位新用户，得5次额度',
      vipPriceText: '3.9元单日 / 12.9元月卡 / 69元年卡',
      hasRemainTimes: false,
      // 标记当前点击的工具，用于弹窗「立即使用」区分跳转
      currentToolType: ''
    }
  },

  computed: {
    modalTitle() {
      return this.hasRemainTimes ? `剩余 ${this.advancedNum} 次免费机会` : '次数已耗尽'
    },
    modalFreeTitle() {
      return this.hasRemainTimes ? '免费剩余次数' : '免费领取次数'
    }
  },

  onShow() {
    const token = getToken()
    if (!token) {
      setTimeout(() => {
        uni.showModal({
          title: '温馨提示',
          content: '查看功能菜单需要登录',
          confirmText: '去登录',
          cancelText: '返回首页',
          success: (res) => {
            if (res.confirm) uni.reLaunch({ url: '/pages/login' })
            else uni.switchTab({ url: '/pages/index' })
          }
        })
      }, 200)
      return
    }
    this.getUserVipStatus();
    this.fetchVipPrice();
  },

  onLoad() {
    this.getNavSize()
  },
  
  onHide() {
    this.showModal = false;
    this.currentToolType = '';
  },

  methods: {
    // 顶部导航适配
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

    // 获取用户VIP、免费次数
    getUserVipStatus() {
      const token = uni.getStorageSync('token')
      if (!token) return
      uni.request({
        url: config.baseUrl + '/api/user/getUserInfo',
        method: 'GET',
        header: { Authorization: 'Bearer ' + token },
        success: (res) => {
          if (res.data.code === 200) {
            this.vipLevel = res.data.data.vipLevel
            this.advancedNum = res.data.data.advancedNum || 0
          }
        }
      })
    },
    
    // 获取套餐文案
    fetchVipPrice() {
      const token = getToken()
      return new Promise((resolve) => {
        uni.request({
          url: config.baseUrl + '/api/pay/getPrice',
          method: 'GET',
          header: { Authorization: 'Bearer ' + token },
          success: (res) => {
            if (res.data.code === 200) {
              this.advancedText = res.data.data.advancedText || '邀请1位新用户，得3次额度'
              this.vipPriceText = res.data.data.vipPriceText || '3.9元单日 / 12.9元月卡 / 69元年卡'
            } else {
              this.advancedText = '邀请1位新用户，得3次额度'
              this.vipPriceText = '3.9元单日 / 12.9元月卡 / 69元年卡'
            }
            resolve()
          },
          fail: () => {
            this.advancedText = '邀请1位新用户，得3次额度'
            this.vipPriceText = '3.9元单日 / 12.9元月卡 / 69元年卡'
            resolve()
          }
        })
      })
    },

    // 图片去水印点击
    handleWatermarkClick() {
      const token = getToken();
      if (!token) {
        setTimeout(() => {
          uni.showModal({
            title: '温馨提示',
            content: '查看功能菜单需要登录',
            confirmText: '去登录',
            cancelText: '返回首页',
            success: (res) => {
              if (res.confirm) uni.reLaunch({ url: '/pages/login' })
              else uni.switchTab({ url: '/pages/index' })
            }
          })
        }, 200)
        return;
      }
    
      uni.request({
        url: config.baseUrl + '/api/user/getUserInfo',
        method: 'GET',
        header: { Authorization: 'Bearer ' + token },
        success: (res) => {
          if (res.data.code !== 200) {
            uni.showToast({ title: res.data.msg || '获取信息失败', icon: 'none' });
            return;
          }
          const userInfo = res.data.data;
          const advancedNum = userInfo.advancedNum || 0;
          const vipLevel = userInfo.vipLevel || 0;
          this.vipLevel = vipLevel;
          this.advancedNum = advancedNum;
    
          // VIP直接进入
          if ([1, 2, 3].includes(vipLevel)) {
            setTimeout(() => uni.navigateTo({ url: '/pages/watermark/index' }), 200)
            return;
          }
          // 标记当前工具
          this.currentToolType = 'watermark';
          this.hasRemainTimes = advancedNum > 0;
          this.showModal = true;
        },
        fail: () => uni.showToast({ title: '网络异常，请重试', icon: 'none' })
      });
    },

    // PDF转Word点击
    handlePdfConvertClick() {
      const token = getToken();
      if (!token) {
        setTimeout(() => {
          uni.showModal({
            title: '温馨提示',
            content: '使用功能需要登录',
            confirmText: '去登录',
            cancelText: '返回首页',
            success: (res) => {
              if (res.confirm) uni.reLaunch({ url: '/pages/login' })
            }
          })
        }, 200)
        return;
      }
    
      uni.request({
        url: config.baseUrl + '/api/user/getUserInfo',
        method: 'GET',
        header: { Authorization: 'Bearer ' + token },
        success: (res) => {
          if (res.data.code !== 200) {
            uni.showToast({ title: res.data.msg || '获取信息失败', icon: 'none' });
            return;
          }
          const userInfo = res.data.data;
          const advancedNum = userInfo.advancedNum || 0;
          const vipLevel = userInfo.vipLevel || 0;
          this.vipLevel = vipLevel;
          this.advancedNum = advancedNum;
    
          if ([1, 2, 3].includes(vipLevel)) {
            setTimeout(() => uni.navigateTo({ url: '/pages/tool/pdf-to-word' }), 200)
            return;
          }
          this.currentToolType = 'pdf2word';
          this.hasRemainTimes = advancedNum > 0;
          this.showModal = true;
        },
        fail: () => uni.showToast({ title: '网络异常，请重试', icon: 'none' })
      });
    },

    // 弹窗「立即使用」根据标记跳转对应页面
    handleUseNow() {
      this.showModal = false;
      setTimeout(() => {
        switch(this.currentToolType) {
          case 'watermark':
            this.consumeWatermarkTime();
            break;
          case 'pdf2word':
            uni.navigateTo({ url: '/pages/tool/pdf-to-word' });
            break;
        }
      }, 200);
    },

    // 邀请好友
    handleInviteFriend() {
      this.showModal = false;
      setTimeout(() => uni.navigateTo({ url: '/pages/tool/invite' }), 200);
    },

    // 开通VIP
    handleOpenVip() {
      this.showModal = false;
      setTimeout(() => uni.navigateTo({ url: '/pages/tool/vip' }), 200);
    },

    // 图片去水印消耗免费次数
    consumeWatermarkTime() {
      const token = getToken();
      const userId = uni.getStorageSync('userId');
      const uuid = this.generateUUID();
      uni.request({
        url: config.baseUrl + '/api/user/getUserInfo',
        method: 'GET',
        header: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json'
        },
        data: { userId, uniqueId: uuid },
        success: (res) => {
          if (res.data.code === 200 && res.data.data.advancedNum > 0) {
            setTimeout(() => uni.navigateTo({ url: '/pages/watermark/index' }), 200)
          } else {
            uni.showToast({ title: '免费次数已耗尽', icon: 'none' })
          }
        },
        fail: () => uni.showToast({ title: '请求失败', icon: 'none' })
      })
    },

    // 免费工具：图片加水印
    goAddWatermark() {
      const token = getToken();
      if (!token) {
        setTimeout(() => {
          uni.showModal({
            title: '温馨提示',
            content: '使用功能需要登录',
            confirmText: '去登录',
            cancelText: '返回首页',
            success: (res) => {
              if (res.confirm) uni.reLaunch({ url: '/pages/login' })
            }
          })
        }, 200)
        return;
      }
      uni.navigateTo({ url: '/pages/tool/img-add-watermark' })
    },

    goCompress() {
      uni.showToast({ title: '更多功能开发中', icon: 'none' })
    },
    
    generateUUID() {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0
        const v = c === 'x' ? r : (r & 0x3 | 0x8)
        return v.toString(16)
      })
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
  z-index: 99;
}
.nav-bar {
  width: 100%;
  display: flex;
  align-items: center;
  padding-left: 32rpx;
  padding-right: 32rpx;
  box-sizing: border-box;
  position: relative;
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

.menu-wrap {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  margin-top: 30rpx;
  row-gap: 24rpx;
}

.menu-item {
  width: 48%;
  background: #ffffff;
  border-radius: 16rpx;
  padding: 40rpx 20rpx;
  box-sizing: border-box;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  cursor: pointer;
}

.vip-tag {
  position: absolute;
  top: 0;
  right: 0;
  background: #FF8A00;
  color: #fff;
  font-size: 24rpx;
  font-weight: bold;
  padding: 8rpx 16rpx;
  border-top-right-radius: 16rpx;
}

.item-icon {
  width: 120rpx;
  height: 120rpx;
  background: #E8F3FF;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24rpx;
}

.item-text-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-bottom: 0;
}
.main-text {
  font-size: 32rpx;
  font-weight: 500;
  color: #333;
  line-height: 1.4;
}
.sub-text {
  font-size: 24rpx;
  font-weight: 400;
  color: #999;
  margin-top: 4rpx;
}

.item-text {
  font-size: 32rpx;
  font-weight: 500;
}
.normal-text {
  color: #2979FF;
}

.arrow-icon {
  position: absolute;
  top: 50%;
  right: 20rpx;
  transform: translateY(-50%);
}

/* 弹窗全局样式 */
.custom-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.modal-mask {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
}
.modal-box {
  position: relative;
  width: 620rpx;
  max-width: 88%;
  background: #ffffff;
  border-radius: 28rpx;
  overflow: hidden;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.15);
}
.modal-header-gradient {
  width: 100%;
  background: linear-gradient(#d4e8ff, #ffffff);
  padding: 48rpx 40rpx 32rpx;
  border-top-left-radius: 28rpx;
  border-top-right-radius: 28rpx;
}
.modal-title {
  font-size: 38rpx;
  font-weight: 600;
  color: #1a1a1a;
  text-align: center;
}
.modal-content {
  padding: 0 40rpx 40rpx;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}
.plan-card {
  display: flex;
  align-items: center;
  border-radius: 20rpx;
  padding: 32rpx 28rpx;
}
.free-card { background: #f0fbf4; }
.vip-card { background: #fffbf0; }
.plan-icon {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 24rpx;
  flex-shrink: 0;
}
.free-icon { background: #36c862; }
.vip-icon { background: #ffc845; }
.vip-text {
  font-size: 28rpx;
  font-weight: bold;
  color: #995c00;
}
.plan-text {
  flex: 1;
}
.plan-title {
  font-size: 34rpx;
  font-weight: 600;
  color: #111;
  display: block;
  margin-bottom: 8rpx;
}
.plan-desc {
  font-size: 26rpx;
  color: #666;
  line-height: 1.5;
}
/* 强制单独换行 */
.block-desc {
  display: block;
  word-break: break-all;
}
.modal-btns {
  display: flex;
  gap: 16rpx;
  padding: 0 40rpx 32rpx;
}
.modal-btn {
  flex: 1;
  height: 72rpx;
  border-radius: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  font-weight: 500;
  padding: 0 12rpx;
}
.btn-cancel {
  border: 2rpx solid #2979FF;
  color: #2979FF;
  background: #fff;
}
.btn-confirm {
  background: #2979FF;
  color: #fff;
  font-weight: 600;
}
.btn-use {
  background: #07C160;
  color: #fff;
  font-weight: 600;
}
.modal-btns.three-btns .modal-btn {
  flex: 1;
  min-width: 0;
  font-size: 24rpx;
  height: 64rpx;
  border-radius: 32rpx;
  padding: 0 8rpx;
}
.modal-btns.three-btns .modal-btn:first-child {
  flex: 1.1;
}
</style>
