// 全局接口配置
const config = {
  // 开发环境（本地调试）
  dev: {
    baseUrl: 'http://192.168.0.180:8081'
  },
  // 测试环境
  test: {
    baseUrl: 'http://192.168.0.180:8081'
  },
  // 生产环境（上线）
  prod: {
    baseUrl: 'https://api.dzhub.cn'
  }
}

// 当前使用的环境 【在这里切换！】
const currentEnv = 'prod' // 可切换 dev / test / prod

export default config[currentEnv]