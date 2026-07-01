<template>
  <view class="page-wrap">
    <view class="card">
      <view class="title">用户协议</view>
      <view class="content">
        <text class="paragraph">版本生效日期：2026年6月6日</text>

        <text class="paragraph">
          欢迎使用"大杂烩去水印"（以下简称"本平台"）。您点击"登录"或使用本平台服务，即表示已阅读并同意本协议。
        </text>

        <text class="paragraph">一、服务内容</text>
        <text class="paragraph">
          本平台提供图片去水印、AI智能处理、VIP会员服务等功能。用户上传的图片仅用于功能处理，处理完成后即删除，不做保留。
        </text>

        <text class="paragraph">二、用户账号</text>
        <text class="paragraph">
          1. 使用微信授权登录，OpenID作为唯一身份标识。
        </text>
        <text class="paragraph">
          2. 请妥善保管微信账号，因账号泄露导致的损失由用户自行承担。
        </text>
        <text class="paragraph">
          3. 不得利用本平台从事违法、违规或侵害他人权益的行为。
        </text>

        <text class="paragraph">三、付费与退款</text>
        <text class="paragraph">
          1. VIP会员及高阶版按次付费，价格以页面展示为准。
        </text>
        <text class="paragraph">
          2. 虚拟商品一经开通不支持无理由退款。因技术原因权益未到账，请联系客服处理。
        </text>

        <text class="paragraph">四、免责声明</text>
        <text class="paragraph">
          1. 用户上传图片的版权归用户所有。因用户上传图片引发的侵权纠纷，由用户自行承担法律责任。
        </text>
        <text class="paragraph">
          2. AI去水印效果受图片质量、水印类型等因素影响，不保证100%达到预期，您理解并接受其局限性。
        </text>
        <text class="paragraph">
          3. 因网络故障、系统维护等不可抗力导致的服务中断，本平台不承担责任。
        </text>

        <text class="paragraph">五、协议终止</text>
        <text class="paragraph">
          用户可随时联系客服注销账号。若用户违反本协议，本平台有权终止服务。
        </text>

        <text class="paragraph">六、法律适用</text>
        <text class="paragraph">
          本协议适用中华人民共和国法律。因本协议产生的争议，双方应协商解决；协商不成的，可向本平台所在地人民法院提起诉讼。
        </text>

        <text class="paragraph">七、联系我们</text>
        <text class="paragraph">
          如有疑问，请联系客服微信：dzhubcn（备注"协议咨询"）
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