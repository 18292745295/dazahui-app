export default {
  isLogin() {
    const token = uni.getStorageSync('token') || ''
    return token.length > 0
  },

  async wxLogin() {
    return new Promise((resolve) => {
      uni.login({
        success: async (res) => {
          try {
            const { data } = await uni.$api.post('/wx/login', {
              code: res.code
            })
            uni.setStorageSync('token', data.token)
            resolve(true)
          } catch (e) {
            uni.showToast({ title: '登录失败', icon: 'none' })
            resolve(false)
          }
        }
      })
    })
  },

  logout() {
    uni.removeStorageSync('token')
    uni.showToast({ title: '退出成功' })
  }
}