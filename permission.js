import { getToken } from '@/utils/auth'

// 登录页面
const loginPage = "/pages/login"
  
// 页面白名单
const whiteList = [
  '/pages/login', 
  '/pages/register', 
  '/pages/common/webview/index',
  '/pages/index',        // 首页放行
  '/pages/me/index',     // 我的页面 放行（关键！）
  '/pages/watermark/index',  // 图片去水印
  '/pages/parse/index',    // 视频解析
  '/pages/me/disclaimer/disclaimer',    // 隐私政策
  '/pages/me/privacy/privacy'    // 用户协议
]

// 检查地址白名单
function checkWhite(url) {
  const path = url.split('?')[0]
  return whiteList.indexOf(path) !== -1
}

// 页面跳转验证拦截器
let list = ["navigateTo", "redirectTo", "reLaunch", "switchTab"]
list.forEach(item => {
  uni.addInterceptor(item, {
    invoke(to) {
      const token = getToken();
      if (token) {
        if (to.url === loginPage) {
          uni.reLaunch({ url: "/pages/index" })
        }
        return true
      } else {
        // 白名单页面直接放行，不跳登录
        if (checkWhite(to.url)) {
          return true
        }
        uni.reLaunch({ url: loginPage })
        return false
      }
    }
  })
})