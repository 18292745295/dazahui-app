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
          <text class="nav-title">开通VIP会员</text>
        </view>
      </view>

      <!-- 顶部宣传卡片 -->
      <view class="vip-banner">
        <text class="banner-title">解锁全部工具箱功能</text>
        <text class="banner-desc">开通VIP，高阶版功能无限使用，高清原图无损保存；客服24小时在线，1对1解决问题</text>
      </view>

      <!-- VIP权益 -->
      <view class="benefit-card">
        <view class="benefit-item" v-for="(item, idx) in benefitList" :key="idx">
          <u-icon name="checkmark-circle-fill" size="32" color="#00b42a"></u-icon>
          <text class="benefit-text">{{ item }}</text>
        </view>
      </view>

      <!-- 套餐列表 -->
      <view class="package-wrap" v-if="packageList.length">
        <text class="package-title">选择开通时长</text>
        <view class="package-list">
          <view
            class="package-item"
            :class="{ active: selectIndex === index }"
            v-for="(item, index) in packageList"
            :key="item.id"
            @click="selectIndex = index"
          >
            <view v-if="item.tag" class="hot-tag">{{ item.tag }}</view>
            <text class="package-name">{{ item.goodsName }}</text>
            <view class="price-row">
              <text class="now-price">¥{{ item.price }}</text>
              <text class="old-price">¥{{ item.oldPrice }}</text>
            </view>
            <text class="tip-text">{{ item.tip }}</text>
          </view>
        </view>
      </view>

      <!-- 支付按钮 -->
      <button class="pay-btn" @click="handlePay" :disabled="payLoading || !packageList.length">
        <text v-if="!payLoading">立即开通 ¥{{ currentPackage.price || '' }}</text>
        <text v-else>支付中...</text>
      </button>

      <!-- 底部协议 -->
      <view class="desc-wrap">
        <text class="desc-text" @click="openAgree">《会员服务协议》《隐私政策》</text>
        <text class="desc-text">虚拟会员商品，开通后不支持无理由退款</text>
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
	      selectIndex: 0,
	      payLoading: false,
	      pollTimer: null, // 新增：定时器标识，防止并发轮询
	      benefitList: [
	        '高阶版功能更加方便、效果更好',
	        'AI处理优先通道，无需排队等待',
	        '后续全部新增高阶版功能免费解锁',
	        '客服24小时在线，1对1解决问题'
	      ],
	      packageList: [],
	      currentOrderNo: '',
	    }
	  },
	  computed: {
	    currentPackage() {
	      return this.packageList[this.selectIndex] || {}
	    }
	  },
	  onShow() {
	    // 切回页面自动查询订单状态，增加定时器判断，避免并发
	    if (this.payLoading && this.currentOrderNo && !this.pollTimer) {
	      this.pollOrderStatus(this.currentOrderNo, 0)
	    }
	  },
	  onLoad() {
	    this.getNavSize()
	    const token = getToken()
	    if (!token) {
	      uni.showModal({
	        title: '登录提示',
	        content: '请先登录账号后开通会员',
	        success: (res) => {
	          if (res.confirm) {
	            uni.navigateTo({ url: '/pages/login' })
	          } else {
	            uni.navigateBack()
	          }
	        }
	      })
	      return
	    }
	    this.getPackageList()
	  },
	  onUnload() {
	    // 页面销毁清空定时器，杜绝后台持续请求
	    if (this.pollTimer) {
	      clearTimeout(this.pollTimer)
	      this.pollTimer = null
	    }
	  },
	  methods: {
	    // 获取VIP套餐列表
	    getPackageList() {
	      uni.request({
	        url: config.baseUrl + '/api/pay/goods/list',
	        method: 'GET',
	        header: {
	          Authorization: 'Bearer ' + getToken(),
	          'Content-Type': 'application/json'
	        },
	        success: (res) => {
	          if (res.data.code === 200) {
	            this.packageList = res.data.data
	            this.selectIndex = 0
	            // 自动选中带推荐标签套餐
	            const hotIdx = this.packageList.findIndex(item => item.tag)
	            if (hotIdx !== -1) this.selectIndex = hotIdx
	          } else {
	            uni.showToast({ title: res.data.msg || '套餐加载失败', icon: 'none' })
	          }
	        },
	        fail: () => {
	          uni.showToast({ title: '网络异常，套餐加载失败', icon: 'none' })
	        }
	      })
	    },
	    // 获取导航栏适配高度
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
	    goBack() {
	      uni.navigateBack()
	    },
	    // 发起支付主逻辑（已修复env、轮询触发时机）
	    handlePay() {
	      const token = getToken()
	      if (!token) {
	        uni.showToast({ title: '请先登录', icon: 'none' })
	        return
	      }
	      if (!this.packageList.length) {
	        uni.showToast({ title: '套餐数据尚未加载完成', icon: 'none' })
	        return
	      }
	      if (this.payLoading) return
	
	      const curPackage = this.currentPackage
	      if (!curPackage.id) {
	        uni.showToast({ title: '请选择有效VIP套餐', icon: 'none' })
	        return
	      }
	
	      this.payLoading = true
	      const userId = uni.getStorageSync('userId')
	
	      uni.request({
	        url: config.baseUrl + '/api/pay/createOrder',
	        method: 'POST',
	        header: { Authorization: 'Bearer ' + token },
	        data: {
	          goodsId: curPackage.id,
	          userId: userId
	        },
	        success: (res) => {
	          console.log('创建VIP订单返回:', JSON.stringify(res.data))
	          if (res.data.code === 200) {
	            const payInfo = res.data.data
	            this.currentOrderNo = payInfo.orderNo
	
	            console.log('=== 拉起VIP支付参数 ===');
	            console.log('signData完整字符串：', payInfo.signDataStr)
	            console.log('paySig：', payInfo.paySig)
	            console.log('signature：', payInfo.signature)
	            console.log('前端mode：', 'short_series_goods')
	
	            // 仅微信小程序执行虚拟支付
	            // #ifdef MP-WEIXIN
	            wx.requestVirtualPayment({
	              env: 0, // 沙箱测试固定1，上线发布时改为0
	              signData: payInfo.signDataStr,
	              paySig: payInfo.paySig,
	              signature: payInfo.signature,
	              mode: "short_series_goods",
	              success: () => {
	                // 唤起支付弹窗成功，立刻启动订单轮询（解决支付后卡死）
	                this.pollOrderStatus(this.currentOrderNo, 0)
	              },
	              fail: (err) => {
	                console.error('支付弹窗关闭(手动取消)', err);
	                // 弹窗手动关闭，终止轮询、释放加载状态
	                this.payLoading = false
	                if (this.pollTimer) {
	                  clearTimeout(this.pollTimer)
	                  this.pollTimer = null
	                }
	              }
	            });
	            // #endif
	            // #ifndef MP-WEIXIN
	            uni.showToast({ title: '请在微信小程序内开通VIP', icon: 'none' })
	            this.payLoading = false
	            // #endif
	
	          } else {
	            uni.showToast({ title: res.data.msg || 'VIP订单创建失败', icon: 'none' })
	            this.payLoading = false
	          }
	        },
	        fail: () => {
	          uni.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
	          this.payLoading = false
	        }
	      })
	    },
	    // 订单轮询方法（增加定时器锁，防止并发递归）
	    // 轮询订单状态，查询是否支付成功
	    pollOrderStatus(orderNo, count) {
	      // 最多轮询30次，防止死循环
	      if (count > 30) {
	        this.payLoading = false
	        uni.showToast({ title: '支付结果查询超时，请稍后查看会员', icon: 'none' })
	        return
	      }
	      uni.request({
	        url: config.baseUrl + '/api/pay/getOrderStatus',
	        method: 'GET',
	        data: { orderNo: orderNo },
	        header: { Authorization: 'Bearer ' + getToken() },
	        success: (res) => {
	          if (res.data.code === 200) {
	            const info = res.data.data
	            // payStatus=1 已支付，权益发放完成
	            if (info.payStatus === 1) {
	              this.payLoading = false
	              clearTimeout(this.pollTimer)
	              uni.showModal({
	                title: '开通成功',
	                content: 'VIP权益已到账，快去体验吧',
	                showCancel: false,
	                success: () => {
	                  // 刷新页面/重新拉取用户VIP信息
	                  this.getUserVipInfo()
	                }
	              })
	              return
	            }
	          }
	          // 未支付，延迟2秒继续轮询
	          this.pollTimer = setTimeout(() => {
	            this.pollOrderStatus(orderNo, count + 1)
	          }, 2000)
	        },
	        fail: () => {
	          this.pollTimer = setTimeout(() => {
	            this.pollOrderStatus(orderNo, count + 1)
	          }, 2000)
	        }
	      })
	    },
	    // 协议弹窗
	    openAgree() {
	      uni.showModal({
	        title: '服务协议说明',
	        content: '本会员为虚拟线上服务，开通后有效期内解锁全部VIP工具；自动续费可随时在微信扣费管理关闭，虚拟商品不支持无理由退款。',
	        confirmText: '我已知晓'
	      })
	    }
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
  gap: 0;
}
.back-btn { margin-right: 0; }
.nav-title {
  font-size: 52rpx;
  font-weight: bold;
  color: #111;
  line-height: 1;
  margin-left: 0;
}
.page-wrap {
  padding: 30rpx;
  min-height: 100vh;
  box-sizing: border-box;
}
.vip-banner {
  background: linear-gradient(135deg, #2979FF, #63a0ff);
  border-radius: 24rpx;
  padding: 60rpx 40rpx;
  margin-top: 40rpx;
}
.banner-title {
  font-size: 40rpx;
  color: #fff;
  font-weight: 600;
  display: block;
  margin-bottom: 16rpx;
}
.banner-desc {
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.85);
}
.benefit-card {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 40rpx;
  margin: 30rpx 0;
}
.benefit-item {
  display: flex;
  align-items: center;
  margin-bottom: 24rpx;
}
.benefit-item:last-child { margin-bottom: 0; }
.benefit-text {
  font-size: 30rpx;
  color: #333;
  margin-left: 20rpx;
}
.package-wrap {
  background: #fff;
  border-radius: 20rpx;
  padding: 40rpx;
}
.package-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #111;
  margin-bottom: 30rpx;
  display: block;
}
.package-list {
  display: flex;
  gap: 20rpx;
}
.package-item {
  flex: 1;
  border: 2rpx solid #eee;
  border-radius: 16rpx;
  padding: 44rpx 16rpx 30rpx;
  text-align: center;
  position: relative;
}
.package-item.active {
  border-color: #2979FF;
  background: #F0F7FF;
}
.hot-tag {
  position: absolute;
  top: -16rpx;
  left: 50%;
  transform: translateX(-50%);
  background: #FF5050;
  color: #fff;
  font-size: 20rpx;
  padding: 4rpx 22rpx;
  border-radius: 30rpx;
  z-index: 2;
  white-space: nowrap;
}
.package-name {
  font-size: 30rpx;
  color: #333;
  font-weight: 500;
  display: block;
  margin-bottom: 16rpx;
}
.price-row {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 12rpx;
  margin-bottom: 10rpx;
}
.now-price {
  font-size: 44rpx;
  color: #2979FF;
  font-weight: bold;
}
.old-price {
  font-size: 24rpx;
  color: #999;
  text-decoration: line-through;
}
.tip-text {
  font-size: 22rpx;
  color: #666;
}
.pay-btn {
  width: 100%;
  height: 90rpx;
  line-height: 90rpx;
  background: linear-gradient(90deg, #2979FF, #63a0ff);
  color: #fff;
  font-size: 36rpx;
  font-weight: 500;
  border-radius: 45rpx;
  margin-top: 40rpx;
  border: none;
}
.pay-btn[disabled] { opacity: 0.7; }
.desc-wrap {
  margin-top: 40rpx;
  text-align: center;
}
.desc-text {
  font-size: 24rpx;
  color: #999;
  display: block;
  margin-bottom: 12rpx;
  line-height: 1.6;
}
</style>