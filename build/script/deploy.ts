/**
 * 自动化部署脚本
 * 用于将打包后的文件通过 SFTP 上传到远程服务器
 */

import path from 'path';
import fs from 'fs-extra';
import SftpClient from 'ssh2-sftp-client';
import picocolors from 'picocolors';

const { green, blue, red, yellow, cyan } = picocolors;

// 部署配置
interface DeployConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  remotePath: string;
  localPath: string;
}

// 238测试环境
const config: DeployConfig = {
  host: '172.16.0.238',
  port: 22,
  username: 'administrator',
  password: 'FjETong008',
  remotePath: 'E:\\server\\zhpt\\front\\dist',
  localPath: path.resolve(process.cwd(), 'dist'),
};

// 244测试环境
// const config: DeployConfig = {
//   host: '172.16.2.244',
//   port: 22,
//   username: 'administrator',
//   password: 'ETong008',
//   remotePath: 'D:\\server\\zhpt\\front\\dist',
//   localPath: path.resolve(process.cwd(), 'dist'),
// };

/**
 * 打印带颜色的日志
 */
function log(message: string, type: 'info' | 'success' | 'error' | 'warn' = 'info') {
  const timestamp = new Date().toLocaleTimeString();
  const prefix = `[${timestamp}]`;

  switch (type) {
    case 'success':
      console.log(green(`${prefix} ✔ ${message}`));
      break;
    case 'error':
      console.log(red(`${prefix} ✖ ${message}`));
      break;
    case 'warn':
      console.log(yellow(`${prefix} ⚠ ${message}`));
      break;
    default:
      console.log(cyan(`${prefix} ℹ ${message}`));
  }
}

/**
 * 检查本地打包文件是否存在
 */
async function checkLocalFiles(): Promise<boolean> {
  const exists = await fs.pathExists(config.localPath);
  if (!exists) {
    log('本地 dist 目录不存在，请先执行打包命令', 'error');
    return false;
  }

  const files = await fs.readdir(config.localPath);
  if (files.length === 0) {
    log('dist 目录为空，请先执行打包命令', 'error');
    return false;
  }

  log(`找到本地打包文件: ${files.length} 个文件/目录`, 'info');
  return true;
}

/**
 * 上传文件到服务器
 */
async function uploadFiles() {
  const sftp = new SftpClient();

  try {
    log('正在连接到服务器...', 'info');
    log(`服务器地址: ${config.host}:${config.port}`, 'info');
    log(`用户名: ${config.username}`, 'info');

    // 连接配置
    const connectConfig = {
      host: config.host,
      port: config.port,
      username: config.username,
      password: config.password,
      readyTimeout: 20000, // 20秒超时
      retries: 3, // 重试3次
      retry_factor: 2,
      retry_minTimeout: 2000,
    };

    await sftp.connect(connectConfig);
    log(`成功连接到服务器: ${config.host}`, 'success');

    // 将 Windows 路径转换为 POSIX 路径格式
    const remotePath = config.remotePath.replace(/\\/g, '/');
    log(`转换后的远程路径: ${remotePath}`, 'info');

    // 检查远程目录是否存在
    try {
      const remoteDirExists = await sftp.exists(remotePath);
      if (!remoteDirExists) {
        log(`远程目录不存在，正在创建: ${remotePath}`, 'warn');
        await sftp.mkdir(remotePath, true);
      } else {
        log('远程目录已存在', 'success');
      }
    } catch (err: any) {
      log(`检查/创建远程目录失败: ${err.message}`, 'error');
      log('尝试直接上传...', 'warn');
    }

    log('开始上传文件...', 'info');
    log(`本地路径: ${config.localPath}`, 'info');
    log(`远程路径: ${remotePath}`, 'info');

    // 上传整个目录（覆盖模式）
    await sftp.uploadDir(config.localPath, remotePath);

    log('文件上传完成！', 'success');
  } catch (error: any) {
    log(`部署失败: ${error.message}`, 'error');
    
    // 提供更详细的错误信息
    if (error.code === 'ECONNRESET') {
      log('连接被重置，可能的原因:', 'error');
      log('1. SSH 服务未启动或配置错误', 'warn');
      log('2. 用户名或密码错误', 'warn');
      log('3. 网络连接不稳定', 'warn');
      log('4. 服务器防火墙阻止连接', 'warn');
    } else if (error.code === 'ECONNREFUSED') {
      log('连接被拒绝，请检查:', 'error');
      log('1. 服务器地址和端口是否正确', 'warn');
      log('2. SSH 服务是否启动', 'warn');
    } else if (error.code === 'ETIMEDOUT') {
      log('连接超时，请检查网络连接', 'error');
    }
    
    throw error;
  } finally {
    try {
      await sftp.end();
      log('已断开服务器连接', 'info');
    } catch (err) {
      // 忽略断开连接时的错误
    }
  }
}

/**
 * 主函数
 */
async function deploy() {
  console.log('\n');
  log('========================================', 'info');
  log('开始执行自动化部署', 'info');
  log('========================================', 'info');
  console.log('\n');

  try {
    // 1. 检查本地文件
    log('步骤 1/2: 检查本地打包文件', 'info');
    const filesExist = await checkLocalFiles();
    if (!filesExist) {
      process.exit(1);
    }
    console.log('\n');

    // 2. 上传文件
    log('步骤 2/2: 上传文件到服务器', 'info');
    await uploadFiles();
    console.log('\n');

    log('========================================', 'info');
    log('部署完成！🎉', 'success');
    log(`访问地址: http://${config.host}`, 'info');
    log('========================================', 'info');
    console.log('\n');
  } catch (error: any) {
    console.log('\n');
    log('========================================', 'info');
    log('部署失败 ❌', 'error');
    log(`错误信息: ${error.message}`, 'error');
    log('========================================', 'info');
    console.log('\n');
    process.exit(1);
  }
}

// 执行部署
deploy();

