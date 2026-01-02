/**
 * 测试快捷消息 user_id 修复
 * 验证 SavedMessagesSync 能够正确获取当前 WhatsApp 账号的电话号码
 */

// 模拟 WhatsApp 全局变量
window.mEandMe = {
    user: '85251079158',
    pushname: 'Test User',
    _serialized: '85251079158@c.us'
};

// 测试 1: 验证构造函数能自动获取 userId
console.log('\n=== 测试 1: 构造函数自动获取 userId ===');
import { SavedMessagesSync } from '../modules/sync-manager/saved-messages-sync.js';

const sync1 = new SavedMessagesSync();
console.log('✅ 构造函数创建实例');
console.log('   userId:', sync1.userId);
console.log('   预期:', '85251079158');
console.log('   结果:', sync1.userId === '85251079158' ? '✅ 通过' : '❌ 失败');

// 测试 2: 验证 init 方法能自动获取 userId（异步等待）
console.log('\n=== 测试 2: init 方法自动获取 userId（异步等待）===');
const sync2 = new SavedMessagesSync();
console.log('⏳ 等待 init 完成...');
await sync2.init();
console.log('✅ init 方法调用完成');
console.log('   userId:', sync2.userId);
console.log('   预期:', '85251079158');
console.log('   结果:', sync2.userId === '85251079158' ? '✅ 通过' : '❌ 失败');

// 测试 3: 验证 setUserId 方法
console.log('\n=== 测试 3: setUserId 方法 ===');
const sync3 = new SavedMessagesSync();
sync3.setUserId(null); // 传入 null 应该自动获取
console.log('✅ setUserId(null) 调用完成');
console.log('   userId:', sync3.userId);
console.log('   预期:', '85251079158');
console.log('   结果:', sync3.userId === '85251079158' ? '✅ 通过' : '❌ 失败');

// 测试 4: 验证 API 端点包含正确的 user_id
console.log('\n=== 测试 4: API 端点包含正确的 user_id ===');
const sync4 = new SavedMessagesSync();
await sync4.init();
const endpoint = sync4._getEndpoint('list');
console.log('✅ 获取 API 端点');
console.log('   端点:', endpoint);
console.log('   预期包含:', 'user_id=85251079158');
console.log('   结果:', endpoint.includes('user_id=85251079158') ? '✅ 通过' : '❌ 失败');

// 测试 5: 验证缓存功能
console.log('\n=== 测试 5: 验证 userId 缓存 ===');
const sync5 = new SavedMessagesSync();
sync5.setUserId('85251079158');
const cachedUserId = localStorage.getItem('whatsup_current_user_id');
console.log('✅ setUserId 并检查缓存');
console.log('   缓存值:', cachedUserId);
console.log('   预期:', '85251079158');
console.log('   结果:', cachedUserId === '85251079158' ? '✅ 通过' : '❌ 失败');

// 测试 6: 验证降级策略（mEandMe22）
console.log('\n=== 测试 6: 降级策略 - mEandMe22 ===');
delete window.mEandMe;
window.mEandMe22 = {
    user: '85298765432',
    pushname: 'Test User 2',
    _serialized: '85298765432@c.us'
};
const sync6 = new SavedMessagesSync();
console.log('✅ 使用 mEandMe22');
console.log('   userId:', sync6.userId);
console.log('   预期:', '85298765432');
console.log('   结果:', sync6.userId === '85298765432' ? '✅ 通过' : '❌ 失败');

// 测试 7: 验证降级策略（localStorage 缓存）
console.log('\n=== 测试 7: 降级策略 - localStorage 缓存 ===');
delete window.mEandMe22;
localStorage.setItem('whatsup_current_user_id', '85212345678');
const sync7 = new SavedMessagesSync();
console.log('✅ 使用 localStorage 缓存');
console.log('   userId:', sync7.userId);
console.log('   预期:', '85212345678');
console.log('   结果:', sync7.userId === '85212345678' ? '✅ 通过' : '❌ 失败');

console.log('\n=== 所有测试完成 ===\n');
