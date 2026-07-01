<template>
  <view class="page-wrap">
    <!-- Tab 切换（纯原生，无导航栏） -->
    <view class="tab-wrap">
      <view
        v-for="(tab, index) in tabList"
        :key="index"
        class="tab-item"
        :class="{ active: currentTab === index }"
        @click="onTabChange(index)"
      >
        <text class="tab-text">{{ tab.name }}</text>
      </view>
    </view>

    <!-- 订单列表 -->
    <scroll-view
      scroll-y
      class="order-list"
      :style="{ height: listHeight }"
      @scrolltolower="loadMore"
    >
      <!-- 加载中 -->
      <view v-if="loading && orderList.length === 0" class="loading-wrap">
        <text class="loading-text">加载中...</text>
      </view>

      <!-- 空状态 -->
      <view v-else-if="orderList.length === 0" class="empty-wrap">
        <text class="empty-text">暂无订单</text>
      </view>

      <!-- 订单卡片列表 -->
      <view
        v-for="item in orderList"
        :key="item.id"
        class="order-card"
        @click="goDetail(item)"
      >
        <!-- 头部：订单号 + 状态 -->
        <view class="card-header">
          <text class="order-no">{{ item.orderNo }}</text>
          <text
            class="status-tag"
            :class="item.payStatus === 0 ? 'status-pending' : 'status-paid'"
          >
            {{ item.payStatus === 0 ? '待支付' : '已支付' }}
          </text>
        </view>

        <!-- 主体：商品名 + 金额 -->
        <view class="card-body">
          <view class="product-info">
            <text class="product-name">{{ item.goodsName }}</text>
            <text class="product-time">{{ item.createTime }}</text>
          </view>
          <text class="product-price">¥{{ item.totalAmount }}</text>
        </view>

        <!-- 底部：查看详情按钮 -->
        <!-- <view class="card-footer">
          <view class="detail-btn" @click.stop="goDetail(item)">
            <text class="btn-text">查看详情</text>
          </view>
        </view> -->
      </view>

      <!-- 加载更多状态 -->
      <view v-if="orderList.length > 0" class="load-more">
        <text class="load-more-text">{{ loadStatusText }}</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import config from '@/config'

export default {
  data() {
    return {
      tabList: [
        { name: '全部', value: -1 },
        { name: '待支付', value: 0 },
        { name: '已支付', value: 1 }
      ],
      currentTab: 0,
      orderList: [],
      page: 1,
      pageSize: 10,
      total: 0,
      loading: false,
      noMore: false
    }
  },
  computed: {
    listHeight() {
      // 减去 Tab 高度（约 80rpx）
      return 'calc(100vh - 120rpx)'
    },
    loadStatusText() {
      if (this.loading) return '加载中...'
      if (this.noMore) return '没有更多了'
      return '上拉加载更多'
    }
  },
  onLoad() {
    this.fetchOrders()
  },
  methods: {
    onTabChange(index) {
      if (this.currentTab === index) return
      this.currentTab = index
      this.page = 1
      this.orderList = []
      this.noMore = false
      this.fetchOrders()
    },
    fetchOrders() {
      if (this.loading) return
      this.loading = true
      const token = uni.getStorageSync('token')
      const status = this.tabList[this.currentTab].value
      uni.request({
        url: config.baseUrl + '/api/pay/getMeOrderList',
        method: 'GET',
        header: {
          Authorization: 'Bearer ' + token
        },
        data: {
          page: this.page,
          pageSize: this.pageSize,
          status: status === -1 ? -1 : status
        },
        success: (res) => {
          const data = res.data
          if (data.code === 200) {
            const list = (data.data && data.data.list) || []
            const total = (data.data && data.data.total) || 0
            this.total = total
            if (this.page === 1) {
              this.orderList = list
            } else {
              this.orderList = this.orderList.concat(list)
            }
            if (this.orderList.length >= total) {
              this.noMore = true
            } else {
              this.noMore = false
            }
          } else {
            uni.showToast({ title: data.msg || '加载失败', icon: 'none' })
          }
        },
        fail: () => {
          uni.showToast({ title: '网络异常', icon: 'none' })
        },
        complete: () => {
          this.loading = false
        }
      })
    },
    loadMore() {
      if (this.loading || this.noMore) return
      this.page++
      this.fetchOrders()
    },
    goDetail(item) {
      uni.navigateTo({ url: `/pages/order/detail?id=${item.id}` })
    }
  }
}
</script>

<style scoped>
/* ========== 全局背景 ========== */
.page-wrap {
  background: linear-gradient(90deg, #F0F7FF 0%, #E1F0FF 100%);
  min-height: 100vh;
  box-sizing: border-box;
  padding: 30rpx 30rpx 0;
}

/* ========== Tab 切换 ========== */
.tab-wrap {
  display: flex;
  background: #ffffff;
  border-radius: 24rpx;
  padding: 8rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.04);
}
.tab-item {
  flex: 1;
  text-align: center;
  padding: 16rpx 0;
  border-radius: 20rpx;
  transition: all 0.3s;
}
.tab-item.active {
  background: linear-gradient(90deg, #4F9DFF, #6FB9FF);
  box-shadow: 0 4rpx 12rpx rgba(79, 157, 255, 0.3);
}
.tab-text {
  font-size: 28rpx;
  color: #666;
  font-weight: 500;
}
.tab-item.active .tab-text {
  color: #fff;
}

/* ========== 订单列表 ========== */
.order-list {
  padding-top: 20rpx;
  padding-bottom: 40rpx;
  box-sizing: border-box;
}

/* ========== 加载 & 空状态 ========== */
.loading-wrap,
.empty-wrap {
  display: flex;
  justify-content: center;
  padding-top: 120rpx;
}
.loading-text,
.empty-text {
  font-size: 28rpx;
  color: #999;
}

/* ========== 订单卡片 ========== */
.order-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 30rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.04);
}

/* 卡片头部 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}
.order-no {
  font-size: 24rpx;
  color: #999;
}
.status-tag {
  font-size: 22rpx;
  padding: 6rpx 18rpx;
  border-radius: 30rpx;
}
.status-pending {
  background: #fff3e0;
  color: #f57c00;
}
.status-paid {
  background: #e8f5e9;
  color: #388e3c;
}

/* 卡片主体 */
.card-body {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}
.product-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}
.product-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
}
.product-time {
  font-size: 24rpx;
  color: #999;
}
.product-price {
  font-size: 32rpx;
  font-weight: 700;
  color: #f56c6c;
}

/* 卡片底部（按钮） */
.card-footer {
  display: flex;
  justify-content: flex-end;
  border-top: 1rpx solid #f0f0f0;
  padding-top: 20rpx;
}
.detail-btn {
  background: linear-gradient(90deg, #4F9DFF, #6FB9FF);
  border-radius: 40rpx;
  padding: 12rpx 36rpx;
}
.detail-btn .btn-text {
  color: #fff;
  font-size: 24rpx;
  font-weight: 500;
}

/* ========== 加载更多 ========== */
.load-more {
  text-align: center;
  padding: 20rpx 0 40rpx;
}
.load-more-text {
  font-size: 24rpx;
  color: #bbb;
}
</style>