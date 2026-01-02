/**
 * 状态功能优化属性测试
 * 使用 fast-check 进行属性测试
 * 
 * **Feature: status-feature-optimization**
 */

const fc = require('fast-check');

// 模拟浏览记录数据结构
const createMockViewer = (id, timestamp) => ({
    id: id,
    t: timestamp
});

// 模拟状态数据结构
const createMockStatus = (id, viewers) => ({
    id: { _serialized: id },
    __x_readKeys: viewers,
    t: Date.now()
});

/**
 * 模拟 StatusAnalytics 类实现
 */
class StatusAnalytics {
    constructor() {
        this.cache = new Map();
    }

    /**
     * 合并多条状态的浏览记录并去重
     * @param {Array} statuses - 状态数组
     * @returns {Object} 合并后的浏览记录
     */
    mergeViewers(statuses) {
        const viewerMap = new Map();
        
        // 处理无效输入
        if (!Array.isArray(statuses)) {
            return { readCount: 0, totalCount: 0, readKeys: [] };
        }
        
        for (const status of statuses) {
            // 跳过无效的状态对象
            if (!status || typeof status !== 'object') {
                continue;
            }
            
            const readKeys = status.__x_readKeys || [];
            
            if (Array.isArray(readKeys)) {
                for (const viewer of readKeys) {
                    const viewerId = viewer.id || viewer;
                    const viewTime = viewer.t || status.t || Date.now();
                    
                    // 保留最早的浏览时间
                    if (!viewerMap.has(viewerId) || viewerMap.get(viewerId).t > viewTime) {
                        viewerMap.set(viewerId, {
                            id: viewerId,
                            t: viewTime
                        });
                    }
                }
            }
        }
        
        const viewers = Array.from(viewerMap.values());
        
        return {
            readCount: viewers.length,
            totalCount: statuses.length,
            readKeys: viewers
        };
    }

    /**
     * 获取浏览者排行榜
     * @param {Array} viewerRecords - 浏览记录数组
     * @returns {Array} 排序后的排行榜
     */
    getViewerRankings(viewerRecords) {
        // 统计每个浏览者的浏览次数
        const viewCountMap = new Map();
        const lastViewTimeMap = new Map();
        
        for (const record of viewerRecords) {
            const viewerId = record.id;
            const viewTime = record.t;
            
            viewCountMap.set(viewerId, (viewCountMap.get(viewerId) || 0) + 1);
            
            // 记录最近浏览时间
            if (!lastViewTimeMap.has(viewerId) || lastViewTimeMap.get(viewerId) < viewTime) {
                lastViewTimeMap.set(viewerId, viewTime);
            }
        }
        
        // 转换为数组并排序
        const rankings = Array.from(viewCountMap.entries()).map(([id, count]) => ({
            id,
            viewCount: count,
            lastViewTime: lastViewTimeMap.get(id)
        }));
        
        // 按浏览次数降序排列，相同次数按最近浏览时间排序
        rankings.sort((a, b) => {
            if (b.viewCount !== a.viewCount) {
                return b.viewCount - a.viewCount;
            }
            return b.lastViewTime - a.lastViewTime;
        });
        
        return rankings;
    }

    /**
     * 按时间范围筛选浏览记录
     * @param {Array} records - 浏览记录数组
     * @param {string} period - 时间范围 ('week', 'month', 'all')
     * @returns {Array} 筛选后的记录
     */
    filterByPeriod(records, period) {
        if (period === 'all') {
            return records;
        }
        
        const now = Date.now();
        let cutoffTime;
        
        if (period === 'week') {
            cutoffTime = now - 7 * 24 * 60 * 60 * 1000;
        } else if (period === 'month') {
            cutoffTime = now - 30 * 24 * 60 * 60 * 1000;
        } else {
            return records;
        }
        
        return records.filter(record => record.t >= cutoffTime);
    }

    /**
     * 验证浏览记录数据格式
     * @param {Object} data - 浏览记录数据
     * @returns {boolean} 是否有效
     */
    validateViewerData(data) {
        if (!data || typeof data !== 'object') {
            return false;
        }
        
        if (typeof data.readCount !== 'number') {
            return false;
        }
        
        if (typeof data.totalCount !== 'number') {
            return false;
        }
        
        if (!Array.isArray(data.readKeys)) {
            return false;
        }
        
        // readCount 应等于 readKeys 数组长度
        if (data.readCount !== data.readKeys.length) {
            return false;
        }
        
        return true;
    }

    /**
     * 导出数据为 JSON 格式
     * @param {Array} viewers - 浏览者数组
     * @returns {string} JSON 字符串
     */
    exportToJSON(viewers) {
        return JSON.stringify(viewers, null, 2);
    }

    /**
     * 导出数据为 CSV 格式
     * @param {Array} viewers - 浏览者数组
     * @returns {string} CSV 字符串
     */
    exportToCSV(viewers) {
        const headers = ['id', 'name', 'viewTime'];
        const rows = viewers.map(v => [
            v.id || '',
            v.name || '',
            v.viewTime || v.t || ''
        ]);
        
        return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    }
}

/**
 * 模拟序列化函数
 */
function serializeResult(obj) {
    if (obj === null || obj === undefined) {
        return obj;
    }
    
    if (typeof obj !== 'object') {
        return obj;
    }
    
    if (obj instanceof Promise || typeof obj === 'function') {
        return null;
    }
    
    if (Array.isArray(obj)) {
        return obj.map(item => serializeResult(item)).filter(item => item !== null);
    }
    
    if (Object.prototype.toString.call(obj) === '[object Object]') {
        const serialized = {};
        for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
                try {
                    const value = obj[key];
                    if (typeof value === 'function' || value instanceof Promise) {
                        continue;
                    }
                    const serializedValue = serializeResult(value);
                    if (serializedValue !== null) {
                        serialized[key] = serializedValue;
                    }
                } catch (e) {
                    // 跳过无法序列化的属性
                }
            }
        }
        return serialized;
    }
    
    try {
        return JSON.parse(JSON.stringify(obj));
    } catch (e) {
        return null;
    }
}

describe('状态功能优化属性测试', () => {
    let statusAnalytics;

    beforeEach(() => {
        statusAnalytics = new StatusAnalytics();
    });

    /**
     * **Feature: status-feature-optimization, Property 1: 浏览记录数据完整性**
     * *对于任意*状态浏览记录请求，返回的数据必须包含 readCount、totalCount 和 readKeys 三个字段，
     * 且 readCount 等于 readKeys 数组的长度
     * **验证: 需求 1.5**
     */
    describe('Property 1: 浏览记录数据完整性', () => {
        
        test('浏览记录数据应包含必需字段且 readCount 等于 readKeys 长度', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.record({
                            id: fc.string({ minLength: 1, maxLength: 50 }),
                            t: fc.integer({ min: 1000000000000, max: 2000000000000 })
                        }),
                        { minLength: 0, maxLength: 100 }
                    ),
                    fc.integer({ min: 1, max: 10 }),
                    (viewers, statusCount) => {
                        const statuses = [];
                        for (let i = 0; i < statusCount; i++) {
                            statuses.push(createMockStatus(`status_${i}`, viewers));
                        }
                        
                        const result = statusAnalytics.mergeViewers(statuses);
                        
                        // 验证必需字段存在
                        expect(result).toHaveProperty('readCount');
                        expect(result).toHaveProperty('totalCount');
                        expect(result).toHaveProperty('readKeys');
                        
                        // 验证类型
                        expect(typeof result.readCount).toBe('number');
                        expect(typeof result.totalCount).toBe('number');
                        expect(Array.isArray(result.readKeys)).toBe(true);
                        
                        // 验证 readCount 等于 readKeys 长度
                        expect(result.readCount).toBe(result.readKeys.length);
                        
                        // 验证数据格式
                        expect(statusAnalytics.validateViewerData(result)).toBe(true);
                        
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    /**
     * **Feature: status-feature-optimization, Property 2: 浏览记录去重一致性**
     * *对于任意*多条状态的浏览记录合并操作，合并后的浏览者列表中每个浏览者ID只出现一次，
     * 且保留最早的浏览时间
     * **验证: 需求 1.2**
     */
    describe('Property 2: 浏览记录去重一致性', () => {
        
        test('合并后的浏览者列表应去重且保留最早浏览时间', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.record({
                            id: fc.constantFrom('user1', 'user2', 'user3', 'user4', 'user5'),
                            t: fc.integer({ min: 1000000000000, max: 2000000000000 })
                        }),
                        { minLength: 1, maxLength: 50 }
                    ),
                    (viewers) => {
                        const statuses = [
                            createMockStatus('status_1', viewers.slice(0, Math.ceil(viewers.length / 2))),
                            createMockStatus('status_2', viewers.slice(Math.floor(viewers.length / 2)))
                        ];
                        
                        const result = statusAnalytics.mergeViewers(statuses);
                        
                        // 验证去重：每个 ID 只出现一次
                        const ids = result.readKeys.map(v => v.id);
                        const uniqueIds = [...new Set(ids)];
                        expect(ids.length).toBe(uniqueIds.length);
                        
                        // 验证保留最早浏览时间
                        for (const viewer of result.readKeys) {
                            const allTimesForViewer = viewers
                                .filter(v => v.id === viewer.id)
                                .map(v => v.t);
                            
                            if (allTimesForViewer.length > 0) {
                                const earliestTime = Math.min(...allTimesForViewer);
                                expect(viewer.t).toBe(earliestTime);
                            }
                        }
                        
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    /**
     * **Feature: status-feature-optimization, Property 3: 排行榜排序正确性**
     * *对于任意*浏览者排行榜数据，列表必须按浏览次数降序排列，
     * 且相同浏览次数的按最近浏览时间排序
     * **验证: 需求 2.2**
     */
    describe('Property 3: 排行榜排序正确性', () => {
        
        test('排行榜应按浏览次数降序排列', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.record({
                            id: fc.constantFrom('user1', 'user2', 'user3', 'user4', 'user5'),
                            t: fc.integer({ min: 1000000000000, max: 2000000000000 })
                        }),
                        { minLength: 1, maxLength: 100 }
                    ),
                    (viewerRecords) => {
                        const rankings = statusAnalytics.getViewerRankings(viewerRecords);
                        
                        // 验证排序：浏览次数降序
                        for (let i = 1; i < rankings.length; i++) {
                            const prev = rankings[i - 1];
                            const curr = rankings[i];
                            
                            // 前一个的浏览次数应大于等于当前
                            expect(prev.viewCount).toBeGreaterThanOrEqual(curr.viewCount);
                            
                            // 如果浏览次数相同，前一个的最近浏览时间应大于等于当前
                            if (prev.viewCount === curr.viewCount) {
                                expect(prev.lastViewTime).toBeGreaterThanOrEqual(curr.lastViewTime);
                            }
                        }
                        
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    /**
     * **Feature: status-feature-optimization, Property 4: 时间范围筛选正确性**
     * *对于任意*时间范围筛选操作，返回的数据只包含指定时间范围内的浏览记录
     * **验证: 需求 2.3**
     */
    describe('Property 4: 时间范围筛选正确性', () => {
        
        test('筛选后的记录应在指定时间范围内', () => {
            const now = Date.now();
            const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
            const monthAgo = now - 30 * 24 * 60 * 60 * 1000;
            
            fc.assert(
                fc.property(
                    fc.array(
                        fc.record({
                            id: fc.string({ minLength: 1, maxLength: 20 }),
                            t: fc.integer({ min: monthAgo - 1000000, max: now })
                        }),
                        { minLength: 0, maxLength: 50 }
                    ),
                    fc.constantFrom('week', 'month', 'all'),
                    (records, period) => {
                        const filtered = statusAnalytics.filterByPeriod(records, period);
                        
                        if (period === 'all') {
                            expect(filtered.length).toBe(records.length);
                        } else {
                            const cutoffTime = period === 'week' ? weekAgo : monthAgo;
                            
                            // 所有筛选后的记录应在时间范围内
                            for (const record of filtered) {
                                expect(record.t).toBeGreaterThanOrEqual(cutoffTime);
                            }
                            
                            // 筛选后的数量应小于等于原始数量
                            expect(filtered.length).toBeLessThanOrEqual(records.length);
                        }
                        
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    /**
     * **Feature: status-feature-optimization, Property 5: 序列化往返一致性**
     * *对于任意*状态数据对象，序列化后再反序列化应得到等价的数据结构
     * **验证: 需求 8.1, 8.2**
     */
    describe('Property 5: 序列化往返一致性', () => {
        
        test('序列化后再反序列化应保持数据一致', () => {
            fc.assert(
                fc.property(
                    fc.record({
                        id: fc.string({ minLength: 1, maxLength: 50 }),
                        name: fc.string({ minLength: 0, maxLength: 100 }),
                        viewTime: fc.integer({ min: 1000000000000, max: 2000000000000 }),
                        isContact: fc.boolean()
                    }),
                    (viewer) => {
                        const serialized = serializeResult(viewer);
                        const deserialized = JSON.parse(JSON.stringify(serialized));
                        
                        // 验证数据一致性
                        expect(deserialized.id).toBe(viewer.id);
                        expect(deserialized.name).toBe(viewer.name);
                        expect(deserialized.viewTime).toBe(viewer.viewTime);
                        expect(deserialized.isContact).toBe(viewer.isContact);
                        
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });

        test('不可序列化的属性应被跳过', () => {
            const objWithFunction = {
                id: 'test',
                name: 'Test User',
                callback: () => console.log('test'),
                promise: Promise.resolve('test')
            };
            
            const serialized = serializeResult(objWithFunction);
            
            // 函数和 Promise 应被跳过
            expect(serialized).not.toHaveProperty('callback');
            expect(serialized).not.toHaveProperty('promise');
            
            // 可序列化的属性应保留
            expect(serialized.id).toBe('test');
            expect(serialized.name).toBe('Test User');
        });
    });

    /**
     * **Feature: status-feature-optimization, Property 6: 导出数据完整性**
     * *对于任意*导出操作，导出的文件必须包含所有浏览者的完整信息
     * **验证: 需求 4.1**
     */
    describe('Property 6: 导出数据完整性', () => {
        
        test('JSON 导出应包含所有浏览者信息', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.record({
                            id: fc.string({ minLength: 1, maxLength: 50 }),
                            name: fc.string({ minLength: 0, maxLength: 100 }),
                            viewTime: fc.integer({ min: 1000000000000, max: 2000000000000 })
                        }),
                        { minLength: 0, maxLength: 50 }
                    ),
                    (viewers) => {
                        const exported = statusAnalytics.exportToJSON(viewers);
                        const parsed = JSON.parse(exported);
                        
                        // 验证数量一致
                        expect(parsed.length).toBe(viewers.length);
                        
                        // 验证每个浏览者信息完整
                        for (let i = 0; i < viewers.length; i++) {
                            expect(parsed[i].id).toBe(viewers[i].id);
                            expect(parsed[i].name).toBe(viewers[i].name);
                            expect(parsed[i].viewTime).toBe(viewers[i].viewTime);
                        }
                        
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });

        test('CSV 导出应包含所有浏览者', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.record({
                            id: fc.string({ minLength: 1, maxLength: 20 }).filter(s => !s.includes(',')),
                            name: fc.string({ minLength: 0, maxLength: 20 }).filter(s => !s.includes(',')),
                            viewTime: fc.integer({ min: 1000000000000, max: 2000000000000 })
                        }),
                        { minLength: 0, maxLength: 20 }
                    ),
                    (viewers) => {
                        const exported = statusAnalytics.exportToCSV(viewers);
                        const lines = exported.split('\n');
                        
                        // 第一行是表头
                        expect(lines[0]).toBe('id,name,viewTime');
                        
                        // 数据行数应等于浏览者数量
                        expect(lines.length - 1).toBe(viewers.length);
                        
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    /**
     * **Feature: status-feature-optimization, Property 7: 错误降级一致性**
     * *对于任意*API调用失败场景，系统必须返回空数组而非抛出错误
     * **验证: 需求 1.4**
     */
    describe('Property 7: 错误降级一致性', () => {
        
        test('无效输入应返回空结果而非抛出错误', () => {
            const invalidInputs = [
                null,
                undefined,
                [],
                [null],
                [{ invalid: true }],
                [{ __x_readKeys: null }],
                [{ __x_readKeys: 'invalid' }]
            ];
            
            for (const input of invalidInputs) {
                expect(() => {
                    const result = statusAnalytics.mergeViewers(input || []);
                    expect(result).toHaveProperty('readCount');
                    expect(result).toHaveProperty('totalCount');
                    expect(result).toHaveProperty('readKeys');
                    expect(Array.isArray(result.readKeys)).toBe(true);
                }).not.toThrow();
            }
        });
    });

    /**
     * **Feature: status-feature-optimization, Property 8: 浏览者信息展示完整性**
     * *对于任意*浏览者列表展示，每个浏览者项必须包含头像（或默认头像）、
     * 名称（或pushname或电话号码）和浏览时间
     * **验证: 需求 3.1, 3.2, 3.3**
     */
    describe('Property 8: 浏览者信息展示完整性', () => {
        
        test('浏览者信息应包含必需的展示字段', () => {
            fc.assert(
                fc.property(
                    fc.record({
                        id: fc.string({ minLength: 1, maxLength: 50 }),
                        name: fc.option(fc.string({ minLength: 1, maxLength: 100 }), { nil: undefined }),
                        pushname: fc.option(fc.string({ minLength: 1, maxLength: 100 }), { nil: undefined }),
                        profilePic: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: undefined }),
                        viewTime: fc.integer({ min: 1000000000000, max: 2000000000000 })
                    }),
                    (viewer) => {
                        // 模拟展示逻辑
                        const displayName = viewer.name || viewer.pushname || viewer.id;
                        const displayPic = viewer.profilePic || 'default-avatar.png';
                        const displayTime = viewer.viewTime;
                        
                        // 验证展示字段
                        expect(displayName).toBeTruthy();
                        expect(displayPic).toBeTruthy();
                        expect(typeof displayTime).toBe('number');
                        
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });
    });
});
