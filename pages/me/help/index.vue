<template>
  <view class="page-wrap">
    <!-- 如需开启和首页一致的自定义导航，取消下方注释即可 -->
    <!--
    <view class="top-nav" :style="{ height: navAllHeight + 'px' }">
      <view :style="{ height: statusBarHeight + 'px' }"></view>
      <view class="nav-bar" :style="{ paddingRight: safeSpace + 'px', height: menuH + 'px' }">
        <text class="nav-title">常见问题</text>
      </view>
    </view>
    <view :style="{ height: topSpace + 'rpx' }"></view>
    -->

    <!-- 问答列表 -->
    <view class="faq-list">
      <view class="faq-item" v-for="(item, index) in faqList" :key="index">
        <view class="faq-title" @click="toggle(index)">
          <text class="title-text">{{ item.question }}</text>
          <u-icon
            name="arrow-down"
            size="18"
            color="#999"
            :style="{ transform: expandedIndex === index ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s' }"
          ></u-icon>
        </view>
        <view class="faq-content" v-show="expandedIndex === index">
          <text class="content-text">{{ item.answer }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      // 导航相关变量，开启自定义导航时使用
      statusBarHeight: 0,
      navAllHeight: 0,
      safeSpace: 0,
      menuH: 0,
      topSpace: 0,
      expandedIndex: -1, // 默认全部收起
      // 去水印工具 专属问答列表
      faqList: [
		  {
			question: "遇到充值问题？",
			answer: "充值失败、充值后无法使用高阶版功能，请致电客服：13691405618，我们将协助您解决。"
		  },
		  {
			question: "不想充值，怎么使用高阶版功能？",
			answer: "支持邀请从未登录过本小程序的新用户，成功邀请一位即可免费获得 5 次高阶版使用额度。"
		  },
		  {
			question: "邀请好友获得次数的具体规则是什么？",
			answer: "邀请的好友需为从未登录过本小程序的用户，成功邀请一位得 5 次额度。每日奖励上限 20 次，邀请次数永久有效，不清零。"
		  },
		  {
			question: "高阶版按次收费的具体计费方式？",
			answer: "高阶版按次收费，单次价格以页面实际显示为准。高频用户可选择开通 VIP 会员，有效期内不限次数使用所有高阶功能。"
		  },
		  {
			question: "本工具支持哪些类型的图片去水印？",
			answer: "支持图片水印、文字水印、角落标识水印等常见水印类型，兼容 JPG、PNG、WebP 等主流图片格式。"
		  },
		  {
			question: "使用本工具需要付费吗？",
			answer: "基础去水印功能完全免费，无使用次数限制；高阶版因需调用第三方 AI 接口，会产生 API 调用成本，因此按次收费，其余功能长期免费开放。"
		  },
		  {
			question: "上传的图片会被保存吗？隐私安全如何保障？",
			answer: "请您放心，所有图片仅在本地临时处理，我们不会上传、存储或转发您的任何图片文件，严格保护用户隐私。"
		  },
		  {
			question: "为什么图片去水印效果不理想？",
			answer: "如果水印面积过大、覆盖主体画面或为多层叠加水印，可能会影响修复效果。建议选择水印区域较小、背景相对干净的图片尝试。"
		  },
		  {
			question: "高阶版和免费版有什么区别？",
			answer: "免费版适合去除简单、小面积水印；高阶版调用第三方 AI 接口，可智能识别并去除复杂、大面积或多层水印，效果更优。"
		  },
		  {
			question: "处理图片时一直失败是什么原因？",
			answer: "建议依次排查：1. 检查手机网络是否正常；2. 图片文件过大时，先压缩再重试；3. 图片格式异常时，更换图片再尝试。"
		  },
		  {
			question: "处理后的图片如何保存到手机？",
			answer: "图片处理完成后，点击页面上的「保存图片」按钮，即可直接保存至手机相册。"
		  },
		  {
			question: "遇到问题或有功能建议如何反馈？",
			answer: "您可以在「我的」页面中找到「意见反馈」入口，提交您的问题或建议，我会及时查看并跟进处理。"
		  },
		  {
			question: "视频水印怎么去除？",
			answer: "复制目标视频的链接地址，粘贴到工具箱的「视频解析」栏目中，点击解析即可完成视频去水印处理。"
		  },
		  {
			question: "登录遇到问题怎么办？",
			answer: "可尝试以下方式解决：1. 退出当前账号，重新使用微信一键登录；2. 在微信中清除小程序缓存后重试；3. 重启微信后再次尝试登录。如仍无法解决，请联系客服处理。"
		  }
		]
    }
  },
  onLoad() {
    // 开启自定义导航时取消注释
    // this.getNavSize()
  },
  methods: {
    // 导航高度计算（和项目统一）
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
    // 展开/收起切换
    toggle(index) {
      this.expandedIndex = this.expandedIndex === index ? -1 : index
    }
  }
}
</script>

<style scoped>
/* 导航样式（和项目全局统一） */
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

/* 页面背景 */
.page-wrap {
  background: linear-gradient(90deg, #F0F7FF 0%, #E1F0FF 100%);
  padding: 30rpx;
  min-height: 100vh;
  box-sizing: border-box;
}

/* 问答卡片容器 */
.faq-list {
  background: #ffffff;
  border-radius: 24rpx;
  overflow: hidden;
}

.faq-item {
  border-bottom: 1rpx solid #f0f0f0;
}
.faq-item:last-child {
  border-bottom: none;
}

/* 问题标题栏 */
.faq-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 32rpx 30rpx;
}
.title-text {
  flex: 1;
  font-size: 30rpx;
  color: #333;
}

/* 答案内容区 */
.faq-content {
  padding: 0 30rpx 32rpx;
  background: #f9f9f9;
}
.content-text {
  font-size: 28rpx;
  color: #666;
  line-height: 1.6;
}
</style>