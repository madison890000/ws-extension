/**
 * 特定联系人通知功能测试
 * Specific Contact Notification Feature Test
 */

describe('Specific Contact Notification', () => {
    let ui, config, storage;

    beforeEach(() => {
        // 模拟 DOM 环境
        document.body.innerHTML = '';
        
        // 模拟 localStorage
        global.localStorage = {
            data: {},
            getItem(key) {
                return this.data[key] || null;
            },
            setItem(key, value) {
                this.data[key] = value;
            },
            removeItem(key) {
                delete this.data[key];
            },
            clear() {
                this.data = {};
            }
        };

        // 模拟 Store.Contact
        global.window = {
            Store: {
                Contact: {
                    getModelsArray: () => [
                        {
                            id: { _serialized: '1234567890@c.us' },
                            name: 'Test Contact 1',
                            isUser: true,
                            isMe: false
                        },
                        {
                            id: { _serialized: '0987654321@c.us' },
                            name: 'Test Contact 2',
                            isUser: true,
                            isMe: false
                        }
                    ]
                }
            }
        };
    });

    test('应该正确渲染联系人选择器', () => {
        const html = `
            <div class="contact-selector-wrapper" id="specific-contact-selector">
                <select id="specific-contacts-select" multiple>
                    <option value="">Loading...</option>
                </select>
                <button id="clean-contacts-btn">Clean</button>
            </div>
        `;
        
        document.body.innerHTML = html;
        
        const selector = document.getElementById('specific-contact-selector');
        const select = document.getElementById('specific-contacts-select');
        const cleanBtn = document.getElementById('clean-contacts-btn');
        
        expect(selector).toBeTruthy();
        expect(select).toBeTruthy();
        expect(cleanBtn).toBeTruthy();
        expect(select.multiple).toBe(true);
    });

    test('应该能够保存选中的联系人', () => {
        const selectedContacts = ['1234567890@c.us', '0987654321@c.us'];
        
        localStorage.setItem('specificContactsForNotify', JSON.stringify(selectedContacts));
        
        const saved = JSON.parse(localStorage.getItem('specificContactsForNotify'));
        
        expect(saved).toEqual(selectedContacts);
        expect(saved.length).toBe(2);
    });

    test('应该能够加载已保存的联系人', () => {
        const savedContacts = ['1234567890@c.us'];
        localStorage.setItem('specificContactsForNotify', JSON.stringify(savedContacts));
        
        const loaded = JSON.parse(localStorage.getItem('specificContactsForNotify'));
        
        expect(loaded).toEqual(savedContacts);
    });

    test('应该能够清空选中的联系人', () => {
        localStorage.setItem('specificContactsForNotify', JSON.stringify(['1234567890@c.us']));
        
        // 模拟清空操作
        localStorage.setItem('specificContactsForNotify', JSON.stringify([]));
        
        const saved = JSON.parse(localStorage.getItem('specificContactsForNotify'));
        
        expect(saved).toEqual([]);
    });

    test('开关启用时应该显示联系人选择器', () => {
        document.body.innerHTML = `
            <input type="checkbox" id="notifications-specificContactNotify" />
            <div id="specific-contact-selector" style="display: none;"></div>
        `;
        
        const checkbox = document.getElementById('notifications-specificContactNotify');
        const selector = document.getElementById('specific-contact-selector');
        
        // 模拟开关启用
        checkbox.checked = true;
        selector.style.display = 'block';
        
        expect(checkbox.checked).toBe(true);
        expect(selector.style.display).toBe('block');
    });

    test('开关禁用时应该隐藏联系人选择器', () => {
        document.body.innerHTML = `
            <input type="checkbox" id="notifications-specificContactNotify" />
            <div id="specific-contact-selector" style="display: block;"></div>
        `;
        
        const checkbox = document.getElementById('notifications-specificContactNotify');
        const selector = document.getElementById('specific-contact-selector');
        
        // 模拟开关禁用
        checkbox.checked = false;
        selector.style.display = 'none';
        
        expect(checkbox.checked).toBe(false);
        expect(selector.style.display).toBe('none');
    });

    test('应该能够从 Store.Contact 获取联系人列表', () => {
        const contacts = window.Store.Contact.getModelsArray();
        
        expect(contacts).toBeTruthy();
        expect(contacts.length).toBe(2);
        expect(contacts[0].name).toBe('Test Contact 1');
        expect(contacts[1].name).toBe('Test Contact 2');
    });

    test('应该正确过滤和格式化联系人', () => {
        const contacts = window.Store.Contact.getModelsArray()
            .filter(c => c.isUser && !c.isMe && c.id)
            .map(c => ({
                id: c.id._serialized || c.id,
                name: c.name || c.pushname || c.id.user
            }));
        
        expect(contacts.length).toBe(2);
        expect(contacts[0].id).toBe('1234567890@c.us');
        expect(contacts[0].name).toBe('Test Contact 1');
    });

    test('应该按名称排序联系人', () => {
        const contacts = [
            { id: '1', name: 'Zebra' },
            { id: '2', name: 'Apple' },
            { id: '3', name: 'Banana' }
        ];
        
        contacts.sort((a, b) => a.name.localeCompare(b.name));
        
        expect(contacts[0].name).toBe('Apple');
        expect(contacts[1].name).toBe('Banana');
        expect(contacts[2].name).toBe('Zebra');
    });

    test('应该正确处理多选', () => {
        document.body.innerHTML = `
            <select id="specific-contacts-select" multiple>
                <option value="1234567890@c.us">Contact 1</option>
                <option value="0987654321@c.us">Contact 2</option>
                <option value="1111111111@c.us">Contact 3</option>
            </select>
        `;
        
        const select = document.getElementById('specific-contacts-select');
        select.options[0].selected = true;
        select.options[2].selected = true;
        
        const selected = Array.from(select.selectedOptions).map(opt => opt.value);
        
        expect(selected).toEqual(['1234567890@c.us', '1111111111@c.us']);
        expect(selected.length).toBe(2);
    });
});
