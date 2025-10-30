/**
 * 测试 SSH 连接脚本
 * 用于排查部署连接问题
 */

import SftpClient from 'ssh2-sftp-client';
import picocolors from 'picocolors';

const { green, red, yellow, cyan } = picocolors;

const config = {
  host: '172.16.0.238',
  port: 22,
  username: 'administrator',
  password: 'FjETong008',
};

function log(message: string, color: 'green' | 'red' | 'yellow' | 'cyan' = 'cyan') {
  const colors = { green, red, yellow, cyan };
  console.log(colors[color](`[${new Date().toLocaleTimeString()}] ${message}`));
}

async function testConnection() {
  const sftp = new SftpClient();

  console.log('\n');
  log('========================================', 'cyan');
  log('开始测试 SSH 连接', 'cyan');
  log('========================================', 'cyan');
  console.log('\n');

  try {
    log(`服务器地址: ${config.host}:${config.port}`, 'cyan');
    log(`用户名: ${config.username}`, 'cyan');
    console.log('\n');

    log('步骤 1: 尝试连接到服务器...', 'cyan');
    
    const connectConfig = {
      host: config.host,
      port: config.port,
      username: config.username,
      password: config.password,
      readyTimeout: 20000,
      retries: 2,
      retry_factor: 2,
      retry_minTimeout: 2000,
      debug: (msg: string) => {
        console.log(cyan(`[SSH Debug] ${msg}`));
      },
    };

    await sftp.connect(connectConfig);
    log('✔ 连接成功！', 'green');
    console.log('\n');

    log('步骤 2: 测试列出根目录...', 'cyan');
    const rootList = await sftp.list('/');
    log(`✔ 成功，找到 ${rootList.length} 个文件/目录`, 'green');
    console.log('\n');

    log('步骤 3: 测试访问目标路径...', 'cyan');
    const targetPath = 'E:/server/zhpt/front/dist';
    log(`目标路径: ${targetPath}`, 'cyan');
    
    try {
      const exists = await sftp.exists(targetPath);
      if (exists) {
        log('✔ 目标路径存在', 'green');
        const files = await sftp.list(targetPath);
        log(`✔ 找到 ${files.length} 个文件/目录`, 'green');
        
        if (files.length > 0) {
          log('目录内容:', 'cyan');
          files.slice(0, 10).forEach(file => {
            console.log(`  - ${file.name} (${file.type})`);
          });
          if (files.length > 10) {
            console.log(`  ... 还有 ${files.length - 10} 个文件`);
          }
        }
      } else {
        log('⚠ 目标路径不存在', 'yellow');
        log('需要创建目标目录', 'yellow');
      }
    } catch (err: any) {
      log(`✖ 访问目标路径失败: ${err.message}`, 'red');
    }

    console.log('\n');
    log('步骤 4: 测试写入权限...', 'cyan');
    const testFile = `${targetPath}/.deploy_test_${Date.now()}.txt`;
    
    try {
      await sftp.put(Buffer.from('test'), testFile);
      log('✔ 写入测试文件成功', 'green');
      
      await sftp.delete(testFile);
      log('✔ 删除测试文件成功', 'green');
      log('✔ 具有写入权限！', 'green');
    } catch (err: any) {
      log(`✖ 写入测试失败: ${err.message}`, 'red');
      log('⚠ 可能没有写入权限或目录不存在', 'yellow');
    }

    console.log('\n');
    log('========================================', 'cyan');
    log('✔ 所有测试通过！连接正常', 'green');
    log('========================================', 'cyan');
    console.log('\n');

  } catch (error: any) {
    console.log('\n');
    log('========================================', 'cyan');
    log('✖ 连接测试失败', 'red');
    log('========================================', 'cyan');
    console.log('\n');

    log(`错误代码: ${error.code || 'UNKNOWN'}`, 'red');
    log(`错误信息: ${error.message}`, 'red');
    console.log('\n');

    log('可能的问题:', 'yellow');
    if (error.code === 'ECONNRESET') {
      log('1. SSH 服务未启动 (在服务器上运行: net start sshd)', 'yellow');
      log('2. 用户名或密码错误', 'yellow');
      log('3. 服务器拒绝密码登录 (检查 sshd_config 配置)', 'yellow');
      log('4. 网络连接不稳定', 'yellow');
    } else if (error.code === 'ECONNREFUSED') {
      log('1. SSH 服务未启动', 'yellow');
      log('2. 端口号错误 (默认应该是 22)', 'yellow');
      log('3. 防火墙阻止了连接', 'yellow');
    } else if (error.code === 'ETIMEDOUT') {
      log('1. 服务器地址错误', 'yellow');
      log('2. 网络无法访问服务器', 'yellow');
      log('3. 防火墙阻止了连接', 'yellow');
    } else if (error.code === 'ENOTFOUND') {
      log('1. 服务器地址错误', 'yellow');
      log('2. DNS 解析失败', 'yellow');
    }

    console.log('\n');
    log('建议操作:', 'cyan');
    log('1. 检查服务器 SSH 服务是否启动', 'cyan');
    log('2. 使用 SSH 客户端 (如 PuTTY) 手动测试连接', 'cyan');
    log('3. 检查防火墙设置', 'cyan');
    log('4. 确认用户名和密码正确', 'cyan');
    console.log('\n');

    process.exit(1);
  } finally {
    try {
      await sftp.end();
      log('已断开连接', 'cyan');
    } catch (err) {
      // 忽略
    }
  }
}

testConnection();

