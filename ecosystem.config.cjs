const path = require('node:path')

const deployPath = process.env.DEPLOY_PATH || '/var/www/speakup.minasforce.com.br'

module.exports = {
  apps: [{
    name: 'speakup-api',
    cwd: path.join(deployPath, 'current'),
    script: 'server/index.js',
    interpreter: 'node',
    instances: 1,
    autorestart: true,
    watch: false,
    time: true,
    max_memory_restart: '512M',
    kill_timeout: 10000,
    env: {
      NODE_ENV: 'production',
    },
  }],
}
