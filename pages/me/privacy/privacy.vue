<template>
  <view class="page-wrap">
    <view class="card">
      <view class="title">隐私政策</view>
      <view class="content">
        <text class="paragraph">版本生效日期：2026年6月6日</text>

        <text class="paragraph">
          大杂烩去水印（以下简称"本平台"）承诺保护您的隐私安全。请您在使用本平台服务前，仔细阅读本隐私政策。
        </text>

        <text class="paragraph">一、信息收集与使用</text>
        <text class="paragraph">
          • 微信OpenID：用于登录验证、识别用户身份。
        </text>
        <text class="paragraph">
          • 用户上传图片：仅用于AI去水印处理，处理完成后立即删除，不做存储。
        </text>
        <text class="paragraph">
          • 支付信息：用于订单确认和VIP权益开通。
        </text>

        <text class="paragraph">二、信息存储与保护</text>
        <text class="paragraph">
          用户信息存储于中国大陆境内云服务器，采用HTTPS加密传输。我们采取必要措施防止信息泄露、篡改或丢失。
        </text>

        <text class="paragraph">三、信息共享</text>
        <text class="paragraph">
          我们不会向第三方共享您的个人信息，以下情况除外：
        </text>
        <text class="paragraph">
          • 与微信支付等合作方共享必要的订单信息；
        </text>
        <text class="paragraph">
          • 法律法规要求或司法行政机关强制要求披露。
        </text>

        <text class="paragraph">四、您的权利</text>
        <text class="paragraph">
          您可随时联系我们查询、更正个人信息或注销账号，注销后所有数据将被清除。
        </text>

        <text class="paragraph">五、联系我们</text>
        <text class="paragraph">
          如有疑问，请联系客服微信：dzhubcn（备注"隐私咨询"）
        </text>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {}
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

.card {
  background: #fff;
  border-radius: 24rpx;
  padding: 40rpx;
  margin-top: 30rpx;
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  text-align: center;
  margin-bottom: 30rpx;
  color: #222;
}

.content {
  line-height: 1.7;
}

.paragraph {
  font-size: 28rpx;
  color: #333;
  display: block;
  margin-bottom: 20rpx;
}
</style>