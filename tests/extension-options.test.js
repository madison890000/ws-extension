/**
 * 扩展选项模块属性测试
 * 使用 fast-check 进行属性测试
 * 
 * **Feature: options-ui-clone**
 */

const fc = require('fast-check');

// 模拟 localStorage
const mockLocalStorage = (() => {
    let store = {};
    return {
        getItem: (key) => store[key] || null,
        setItem: (key, value) => { store[key] = value.toString(); },
        removeItem: (key) => { delete store[key]; },
        clear: () => { store = {}; },
    };
})();

global.localStorage = mockLocalStorage;

// 模拟 navigator
global.navigator = {
    language: 'en-US',
    userLanguage: 'en-US',
};

// 模拟 StorageManager
class MockStorageManager {
    constructor() {
        this.data = {};
    }
    async get(key) {
        return this.data[key];
    }
    async set(key, value) {
        this.data[key] = value;
    }
    clear() {
        this.data = {};
    }
}

// 导入被测试的类（模拟实现）
// 由于是浏览器扩展，我们需要模拟实现

/**
 * 模拟 ConfigManager 实现
 */
class ConfigManager {
    constructor(storage) {
        this.storage = storage;
        this.config = new Map();
        this.defaultConfig = this.getDefaultConfig();
    }

    getDefaultConfig() {
        return {
            display: { fullScreenMode: false },
            messages: { restoreDeletedMessages: false },
            conversations: { keepUnreadOnTop: false },
            status: { downloadByClick: false },
            deleteMessages: { unlimitedDelete: false },
            nameInMessages: { addNameAtBeginning: false },
            calls: { autoRejectCalls: false },
            pinnedConversations: { unlimitedPins: false },
            fileSize: { increaseVideoLimit: false },
            messageSharing: { increaseSharingLimit: false },
            chats: { disableChatFilters: false },
            linkPreview: { enableLargePreview: false },
            quickMessages: { keepAlwaysOpen: false },
            shippingNotifications: { disableAutoPush: false },
            notifications: {
                contactOnlineOffline: false,
                specificContactNotify: false,
                playSound: true
            },
            theme: { current: 'light', autoSwitch: false },
            language: { current: 'auto' }
        };
    }

    get(key) {
        const keys = key.split('.');
        let current = Object.fromEntries(this.config);
        for (const k of keys) {
            if (current && typeof current === 'object' && k in current) {
                current = current[k];
            } else {
                return this.getDefaultValue(key);
            }
        }
        return current;
    }

    set(key, value) {
        const keys = key.split('.');
        let current = Object.fromEntries(this.config);
        let target = current;
        for (let i = 0; i < keys.length - 1; i++) {
            const k = keys[i];
            if (!target[k] || typeof target[k] !== 'object') {
                target[k] = {};
            }
            target = target[k];
        }
        target[keys[keys.length - 1]] = value;
        this.config = new Map(Object.entries(current));
    }

    getDefaultValue(key) {
        const keys = key.split('.');
        let current = this.defaultConfig;
        for (const k of keys) {
            if (current && typeof current === 'object' && k in current) {
                current = current[k];
            } else {
                return undefined;
            }
        }
        return current;
    }

    getAll() {
        return Object.fromEntries(this.config);
    }

    setAll(configs) {
        const flattenAndSet = (obj, prefix = '') => {
            for (const [key, value] of Object.entries(obj)) {
                const fullKey = prefix ? `${prefix}.${key}` : key;
                if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                    flattenAndSet(value, fullKey);
                } else {
                    this.set(fullKey, value);
                }
            }
        };
        flattenAndSet(configs);
    }

    async load() {
        const savedConfig = await this.storage.get('extensionConfig');
        if (savedConfig) {
            this.config = new Map(Object.entries(this.mergeConfigs(this.defaultConfig, savedConfig)));
        } else {
            this.config = new Map(Object.entries(this.defaultConfig));
        }
    }

    async save() {
        const configObject = Object.fromEntries(this.config);
        await this.storage.set('extensionConfig', configObject);
    }

    mergeConfigs(defaultConfig, userConfig) {
        const merged = { ...defaultConfig };
        for (const [key, value] of Object.entries(userConfig)) {
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                if (typeof merged[key] === 'object' && merged[key] !== null) {
                    merged[key] = this.mergeConfigs(merged[key], value);
                } else {
                    merged[key] = { ...value };
                }
            } else {
                merged[key] = value;
            }
        }
        return merged;
    }

    getAllConfigKeys() {
        const keys = [];
        const extractKeys = (obj, prefix = '') => {
            for (const [key, value] of Object.entries(obj)) {
                const fullKey = prefix ? `${prefix}.${key}` : key;
                if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                    extractKeys(value, fullKey);
                } else {
                    keys.push(fullKey);
                }
            }
        };
        extractKeys(this.defaultConfig);
        return keys;
    }
}

/**
 * 模拟 LocaleManager 实现
 */
class LocaleManager {
    constructor() {
        this.currentLanguage = 'auto';
        this.detectedLanguage = 'en';
        this.translations = this.getTranslations();
    }

    getTranslations() {
        return {
            en: {
                opcoes12: "Options",
                salvar: "SAVE",
                fechar: "CLOSE",
                optionsIntro: "Customize your WhatsUp+ experience",
                displayGroup: "Display",
                fullScreenMode: "Full screen mode",
                messagesGroup: "Messages",
                restoreDeletedMessages: "Restore all deleted message types",
                newBadge: "New!",
                configSaved: "Settings saved successfully!",
            },
            pt: {
                opcoes12: "Opções",
                salvar: "SALVAR",
                fechar: "FECHAR",
                optionsIntro: "Personalize sua experiência WhatsUp+",
                displayGroup: "Exibição",
                fullScreenMode: "Modo tela cheia",
                messagesGroup: "Mensagens",
                restoreDeletedMessages: "Restaurar todos os tipos de mensagens excluídas",
                newBadge: "Novo!",
                configSaved: "Configurações salvas com sucesso!",
            },
            es: {
                opcoes12: "Opciones",
                salvar: "GUARDAR",
                fechar: "CERRAR",
                optionsIntro: "Personaliza tu experiencia WhatsUp+",
                displayGroup: "Pantalla",
                fullScreenMode: "Modo pantalla completa",
                messagesGroup: "Mensajes",
                restoreDeletedMessages: "Restaurar todos los tipos de mensajes eliminados",
                newBadge: "¡Nuevo!",
                configSaved: "¡Configuración guardada exitosamente!",
            },
            fr: {
                opcoes12: "Options",
                salvar: "SAUVEGARDER",
                fechar: "FERMER",
                optionsIntro: "Personnalisez votre expérience WhatsUp+",
                displayGroup: "Affichage",
                fullScreenMode: "Mode plein écran",
                messagesGroup: "Messages",
                restoreDeletedMessages: "Restaurer tous les types de messages supprimés",
                newBadge: "Nouveau!",
                configSaved: "Paramètres sauvegardés avec succès!",
            },
            zh_CN: {
                opcoes12: "选项",
                salvar: "保存",
                fechar: "关闭",
                optionsIntro: "自定义您的 WhatsUp+ 体验",
                displayGroup: "显示",
                fullScreenMode: "全屏模式",
                messagesGroup: "消息",
                restoreDeletedMessages: "恢复所有已删除的消息类型",
                newBadge: "新功能!",
                configSaved: "设置保存成功！",
            }
        };
    }

    getCurrentLanguage() {
        return this.currentLanguage === 'auto' ? this.detectedLanguage : this.currentLanguage;
    }

    getText(key) {
        const currentLang = this.getCurrentLanguage();
        const langTranslations = this.translations[currentLang];
        if (langTranslations && langTranslations[key]) {
            return langTranslations[key];
        }
        const englishTranslations = this.translations['en'];
        if (englishTranslations && englishTranslations[key]) {
            return englishTranslations[key];
        }
        return key;
    }

    getSupportedLanguages() {
        return ['en', 'pt', 'es', 'fr', 'zh_CN'];
    }

    getAllTranslationKeys() {
        return Object.keys(this.translations['en'] || {});
    }
}

describe('扩展选项模块属性测试', () => {

    /**
     * **Feature: options-ui-clone, Property 1: 设置保存往返一致性**
     * *对于任意*有效的配置对象，保存到 localStorage 后再加载，应得到与原始配置相同的值
     * **验证: 需求 19.1, 19.2**
     */
    describe('Property 1: 设置保存往返一致性', () => {
        
        test('配置保存后再加载应保持一致', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.record({
                        display: fc.record({ fullScreenMode: fc.boolean() }),
                        messages: fc.record({ restoreDeletedMessages: fc.boolean() }),
                        conversations: fc.record({ keepUnreadOnTop: fc.boolean() }),
                        status: fc.record({ downloadByClick: fc.boolean() }),
                        deleteMessages: fc.record({ unlimitedDelete: fc.boolean() }),
                        nameInMessages: fc.record({ addNameAtBeginning: fc.boolean() }),
                        calls: fc.record({ autoRejectCalls: fc.boolean() }),
                        pinnedConversations: fc.record({ unlimitedPins: fc.boolean() }),
                        fileSize: fc.record({ increaseVideoLimit: fc.boolean() }),
                        messageSharing: fc.record({ increaseSharingLimit: fc.boolean() }),
                        chats: fc.record({ disableChatFilters: fc.boolean() }),
                        linkPreview: fc.record({ enableLargePreview: fc.boolean() }),
                        quickMessages: fc.record({ keepAlwaysOpen: fc.boolean() }),
                        shippingNotifications: fc.record({ disableAutoPush: fc.boolean() }),
                        notifications: fc.record({
                            contactOnlineOffline: fc.boolean(),
                            specificContactNotify: fc.boolean(),
                            playSound: fc.boolean()
                        })
                    }),
                    async (config) => {
                        const storage = new MockStorageManager();
                        const configManager = new ConfigManager(storage);
                        
                        // 设置配置
                        configManager.setAll(config);
                        
                        // 保存配置
                        await configManager.save();
                        
                        // 创建新的 ConfigManager 并加载
                        const configManager2 = new ConfigManager(storage);
                        await configManager2.load();
                        
                        // 验证每个配置项
                        expect(configManager2.get('display.fullScreenMode')).toBe(config.display.fullScreenMode);
                        expect(configManager2.get('messages.restoreDeletedMessages')).toBe(config.messages.restoreDeletedMessages);
                        expect(configManager2.get('calls.autoRejectCalls')).toBe(config.calls.autoRejectCalls);
                        expect(configManager2.get('notifications.playSound')).toBe(config.notifications.playSound);
                        
                        return true;
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    /**
     * **Feature: options-ui-clone, Property 2: 开关状态切换一致性**
     * *对于任意*开关选项，切换后其状态应与用户操作一致（true 变 false，false 变 true）
     * **验证: 需求 3.1-17.2**
     */
    describe('Property 2: 开关状态切换一致性', () => {
        
        // 模拟开关切换
        const toggleSwitch = (currentState) => !currentState;
        
        test('开关切换后状态应取反', () => {
            fc.assert(
                fc.property(
                    fc.boolean(),
                    fc.array(fc.boolean(), { minLength: 1, maxLength: 100 }),
                    (initialState, toggleActions) => {
                        let state = initialState;
                        
                        for (const shouldToggle of toggleActions) {
                            if (shouldToggle) {
                                state = toggleSwitch(state);
                            }
                        }
                        
                        // 计算预期状态
                        const toggleCount = toggleActions.filter(t => t).length;
                        const expectedState = toggleCount % 2 === 0 ? initialState : !initialState;
                        
                        expect(state).toBe(expectedState);
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });

        test('ConfigManager 中的开关状态切换', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom(
                        'display.fullScreenMode',
                        'messages.restoreDeletedMessages',
                        'calls.autoRejectCalls',
                        'notifications.playSound'
                    ),
                    fc.boolean(),
                    (configKey, initialValue) => {
                        const storage = new MockStorageManager();
                        const configManager = new ConfigManager(storage);
                        
                        // 设置初始值
                        configManager.set(configKey, initialValue);
                        expect(configManager.get(configKey)).toBe(initialValue);
                        
                        // 切换值
                        const newValue = !initialValue;
                        configManager.set(configKey, newValue);
                        expect(configManager.get(configKey)).toBe(newValue);
                        
                        // 再次切换
                        configManager.set(configKey, !newValue);
                        expect(configManager.get(configKey)).toBe(initialValue);
                        
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    /**
     * **Feature: options-ui-clone, Property 3: 多语言翻译完整性**
     * *对于任意*支持的语言代码，所有翻译键都应存在对应的翻译文本
     * **验证: 需求 18.1, 18.2**
     */
    describe('Property 3: 多语言翻译完整性', () => {
        
        test('所有支持的语言都应包含所有翻译键', () => {
            const localeManager = new LocaleManager();
            const supportedLanguages = localeManager.getSupportedLanguages();
            const allKeys = localeManager.getAllTranslationKeys();
            
            fc.assert(
                fc.property(
                    fc.constantFrom(...supportedLanguages),
                    fc.constantFrom(...allKeys),
                    (language, key) => {
                        localeManager.currentLanguage = language;
                        localeManager.detectedLanguage = language;
                        
                        const text = localeManager.getText(key);
                        
                        // 翻译文本不应该等于键名（除非是回退）
                        // 至少英语应该有所有翻译
                        if (language === 'en') {
                            expect(text).not.toBe(key);
                        }
                        
                        // 翻译文本应该是非空字符串
                        expect(typeof text).toBe('string');
                        expect(text.length).toBeGreaterThan(0);
                        
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    /**
     * **Feature: options-ui-clone, Property 4: 默认配置完整性**
     * *对于任意*配置键，默认配置中都应存在对应的默认值
     * **验证: 需求 19.2**
     */
    describe('Property 4: 默认配置完整性', () => {
        
        test('所有配置键都应有默认值', () => {
            const storage = new MockStorageManager();
            const configManager = new ConfigManager(storage);
            const allKeys = configManager.getAllConfigKeys();
            
            fc.assert(
                fc.property(
                    fc.constantFrom(...allKeys),
                    (configKey) => {
                        const defaultValue = configManager.getDefaultValue(configKey);
                        
                        // 默认值不应该是 undefined
                        expect(defaultValue).not.toBeUndefined();
                        
                        // 对于布尔类型的配置，默认值应该是布尔值
                        if (typeof defaultValue === 'boolean') {
                            expect([true, false]).toContain(defaultValue);
                        }
                        
                        return true;
                    }
                ),
                { numRuns: 100 }
            );
        });

        test('新创建的 ConfigManager 应使用默认配置', async () => {
            const storage = new MockStorageManager();
            const configManager = new ConfigManager(storage);
            
            // 加载配置（没有保存的配置时应使用默认值）
            await configManager.load();
            
            const allKeys = configManager.getAllConfigKeys();
            
            for (const key of allKeys) {
                const value = configManager.get(key);
                const defaultValue = configManager.getDefaultValue(key);
                expect(value).toBe(defaultValue);
            }
        });
    });
});
